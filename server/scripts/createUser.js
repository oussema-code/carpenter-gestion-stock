const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const createUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Delete existing user if any
    await User.deleteOne({ email: 'admin@test.com' });
    console.log('Deleted existing user (if any)');
    
    const user = new User({
      username: 'admin',
      name: 'Admin User',
      email: 'admin@test.com',
      password: '123456', // Don't hash manually - let the pre-save hook do it
      role: 'admin'
    });
    
    await user.save();
    console.log('User created successfully');
    console.log('Email: admin@test.com');
    console.log('Password: 123456');
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  }
};

createUser();