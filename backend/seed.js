require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedHubs = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat West Hub',
    city: 'Surat',
    pincode: '395007',
    isOperational: true,
  },
  {
    name: 'Vadodara Express Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

async function runSeed() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in .env');
    }
    if (process.env.MONGO_URI.includes('<db_password>')) {
      throw new Error('Replace <db_password> in backend/.env with your MongoDB Atlas password.');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    for (const hubData of seedHubs) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        hubData,
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Seeded ${seedHubs.length} hubs (including 1 non-operational hub).`);

    // Create default delivery agent directly in MongoDB (role cannot be set via /register)
    const agentEmail = 'agent@swiftparcel.in';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash('Agent@123', 10);
      await Customer.create({
        name: 'SwiftParcel Delivery Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      });
      console.log(`Seeded delivery agent account: ${agentEmail} / Agent@123`);
    } else {
      console.log(`Delivery agent account already exists: ${agentEmail}`);
    }

    await mongoose.disconnect();
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

runSeed();
