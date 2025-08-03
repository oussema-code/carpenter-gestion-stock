const { connectDB } = require('../config/database');
const User = require('../models/User');

const createAdminUser = async () => {
  try {
    connectDB();
    console.log('Connected to SQLite database');
    
    const user = await User.create({
      username: 'admin',
      name: 'Admin User',
      email: 'admin@test.com',
      password: '123456',
      role: 'admin'
    });
    
    console.log('✅ Admin user created successfully');
    console.log('Email: admin@test.com');
    console.log('Password: 123456');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
};

createAdminUser();