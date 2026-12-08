const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const SEED_HUBS = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi North Hub',
    city: 'Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Bengaluru Tech Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true,
  },
  {
    name: 'Pune Maintenance Hub',
    city: 'Pune',
    pincode: '411001',
    isOperational: false,
  },
];

const SEED_USERS = [
  {
    name: 'Ravi Agent',
    email: 'agent@swiftparcel.com',
    password: 'Agent@123',
    phone: '9876543210',
    role: 'agent',
  },
  {
    name: 'Priya Admin',
    email: 'admin@swiftparcel.com',
    password: 'Admin@123',
    phone: '9876543211',
    role: 'admin',
  },
  {
    name: 'Aarav Customer',
    email: 'customer@swiftparcel.com',
    password: 'Customer@123',
    phone: '9876543212',
    role: 'customer',
  },
];

const seed = async () => {
  try {
    await connectDB();

    await Parcel.deleteMany({});
    await Hub.deleteMany({});
    await Customer.deleteMany({});

    const createdHubs = await Hub.insertMany(SEED_HUBS);
    for (const user of SEED_USERS) {
      await Customer.create(user);
    }

    console.log('\n=== SwiftParcel Seed Complete ===');
    console.log(`Seeded ${createdHubs.length} hubs:`);
    createdHubs.forEach((h) => {
      console.log(`  - ${h.name} (${h.city}, ${h.pincode}) | operational=${h.isOperational} | id=${h._id}`);
    });

    console.log('\nSeeded Accounts (password hashed with bcrypt):');
    SEED_USERS.forEach((u) => {
      console.log(`  - [${u.role}] ${u.email} / ${u.password}`);
    });
    console.log('=================================\n');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
