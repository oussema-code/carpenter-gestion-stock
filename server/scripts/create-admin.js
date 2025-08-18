const { connectDB, getDB } = require('../config/database');
const bcrypt = require('bcryptjs');

const createAdmin = async () => {
  try {
    // Connect to database
    connectDB();
    const db = getDB();
    
    console.log('🔧 Creating admin account...');
    
    // Check if admin already exists
    const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@test.com');
    
    if (existingAdmin) {
      console.log('⚠️  Admin account already exists!');
      console.log('📧 Email: admin@test.com');
      console.log('🔑 Use existing password or reset it');
      return;
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('123456', salt);
    
    // Create admin user
    const stmt = db.prepare(`
      INSERT INTO users (username, name, email, password, role)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run('admin', 'Administrator', 'admin@test.com', hashedPassword, 'admin');
    
    console.log('✅ Admin account created successfully!');
    console.log('📧 Email: admin@test.com');
    console.log('🔑 Password: 123456');
    console.log('⚠️  Please change the password after first login');
    
  } catch (error) {
    console.error('❌ Error creating admin account:', error);
  } finally {
    process.exit(0);
  }
};

createAdmin();