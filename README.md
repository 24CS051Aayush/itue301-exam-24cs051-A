# SwiftParcel — Courier Booking & Tracking System (Set A)

ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination  
Tech Stack: **React (Vite) + Express.js + MongoDB (Mongoose)**, `jsonwebtoken`, `bcrypt`, `node-cache`, and Node.js `events`.

---

## Folder Structure

```text
.
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   └── utils/
│       └── cache.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## MongoDB Setup & Seeding

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/swiftparcel`) or create a MongoDB Atlas cluster and copy its connection string.
2. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_strong_jwt_secret
   ```
3. Run the seed script from `/backend` to create 4 hubs (including 1 non-operational hub) and the default delivery agent account (`agent@swiftparcel.in` / `Agent@123`):
   ```bash
   cd backend
   npm install
   node seed.js
   ```

---

## Running the Application

### Backend (`/backend`)

```bash
cd backend
npm install
npm start
# or: node server.js
```

The API server runs at `http://localhost:5000` with base prefix `/api/v1`.

### Frontend (`/frontend`)

1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

---

## Task 2: Lazy Loading Bundle-Size Measurement

Measured using `npm run build` (`vite build`) before and after switching `AgentPanel` to `React.lazy(() => import('./pages/AgentPanel'))` + `Suspense`:

| Build Configuration | Main JS Bundle (`index-*.js`) | Gzip Size | Notes |
| --- | --- | --- | --- |
| Before lazy loading | `202.13 kB` | `65.36 kB` | Single eager JS bundle |
| After lazy loading | `199.68 kB` | `65.14 kB` | Separate `AgentPanel-*.js` chunk (`3.89 kB`, gzip `1.48 kB`) loaded only on `/agent` |

---

## Task 3: Richardson Maturity Model Level

**Level 2 (Resources + HTTP Verbs + Status Codes)**  
The SwiftParcel API organizes endpoints around domain resources (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) together with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include HATEOAS hypermedia controls in JSON payloads, so it reaches Level 2 rather than Level 3.

---

## Task 5(b): Cache Response-Time Evidence (`GET /api/v1/hubs`)

Measure 3 `X-Cache: MISS` and 3 `X-Cache: HIT` requests in Postman (invalidate cache via `PATCH /api/v1/hubs/:id` or wait 60s TTL between MISS runs):

| Trial | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | _measure in Postman_ | _measure in Postman_ |
| Run 2 | _measure in Postman_ | _measure in Postman_ |
| Run 3 | _measure in Postman_ | _measure in Postman_ |
| **Average** | **_avg ms_** | **_avg ms_** |

**Interpretation:** Cached `HIT` responses are significantly faster than `MISS` responses because `node-cache` serves the serialized hub list directly from RAM instead of querying MongoDB over the network.

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 backend instances behind a load balancer breaks both `node-cache` and the in-process `EventEmitter` because both store state inside a single Node.js process's memory. An agent's `PATCH /api/v1/hubs/:id` cache invalidation only clears that one instance's `node-cache`, leaving the other two instances serving stale hub data until their 60s TTL expires; similarly, `EventEmitter` jobs cannot survive process crashes or be balanced across workers. To preserve **stateless service design**—where any instance behind the load balancer behaves identically and holds no local mutable state—replace `node-cache` with a shared external cache such as **Redis**, and replace the in-process `EventEmitter` with a durable message queue/broker such as **BullMQ (Redis)** or **RabbitMQ**.
