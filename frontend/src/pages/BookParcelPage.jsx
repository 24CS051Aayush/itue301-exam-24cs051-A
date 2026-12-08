import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchHubs() {
      try {
        const response = await fetch(`${API_URL}/hubs`);
        const data = await response.json();
        if (active && response.ok && Array.isArray(data.hubs)) {
          setHubs(data.hubs);
          const firstOperational = data.hubs.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          } else if (data.hubs[0]) {
            setOriginHubId(data.hubs[0]._id);
          }
        }
      } catch {
        if (active) setError('Unable to load origin hubs.');
      } finally {
        if (active) setLoadingHubs(false);
      }
    }

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derive estimated charge during render rather than storing in separate state
  const numericWeight = Number(weightKg);
  const hasValidWeight = weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const baseCharge = hasValidWeight ? 50 + 20 * numericWeight : 0;
  const estimatedCharge = hasValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Failed to book parcel.');
        return;
      }

      setBookedTrackingId(data.parcel.trackingId);
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch {
      setError('Network error while booking parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="subtitle">
          Select an origin hub, enter destination details, and confirm your shipment.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {bookedTrackingId && (
          <div className="alert alert-success">
            Parcel booked successfully! Your Tracking ID is{' '}
            <strong>{bookedTrackingId}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="form-field">
            <span>Origin Hub</span>
            <select
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={loadingHubs}
              required
            >
              {hubs.length === 0 && <option value="">No hubs available</option>}
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {!hub.isOperational ? ' [Not Operational]' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Destination City</span>
            <input
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </label>

          <label className="form-field">
            <span>Weight (kg)</span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="0.1 to 30"
              required
            />
          </label>

          <label className="form-field">
            <span>Service Type</span>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard (₹50 + ₹20/kg)</option>
              <option value="express">Express (1.5× Standard)</option>
            </select>
          </label>

          <div className="estimate-banner">
            Estimated charge: <strong>₹{hasValidWeight ? estimatedCharge : '__'}</strong>
          </div>

          <button type="submit" className="btn-primary" disabled={submitting || loadingHubs}>
            {submitting ? 'Booking...' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
