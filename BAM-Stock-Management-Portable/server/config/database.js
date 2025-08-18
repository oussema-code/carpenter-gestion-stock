const Database = require('better-sqlite3');
const path = require('path');

let db;

const connectDB = () => {
  try {
    // Create database file in server directory
    const dbPath = path.join(__dirname, '../data/carpenter_stock.db');
    
    // Ensure data directory exists
    const fs = require('fs');
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    db = new Database(dbPath);
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    console.log(`SQLite Connected: ${dbPath}`);
    
    // Create tables
    createTables();
    
    return db;
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

const createTables = () => {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'employee' CHECK (role IN ('admin', 'manager', 'employee')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')), -- ADD THIS LINE
      isActive BOOLEAN DEFAULT 1,
      lastLogin DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert system user for automated processes if it doesn't exist
  const checkSystemUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const systemUser = checkSystemUser.get('system@carpenter.local');

  if (!systemUser) {
    const insertSystemUser = db.prepare(`
      INSERT INTO users (username, name, email, password, role, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    insertSystemUser.run(
      'System',
      'System User', // ADD THIS LINE - the missing name field
      'system@carpenter.local',
      '$2b$10$hashedpassword', // You can use a secure random hash
      'admin',
      'active'
    );
    
    console.log('✅ System user created for automated processes');
  }

  // Stock table
  db.exec(`
    CREATE TABLE IF NOT EXISTS stocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('wood', 'mdf', 'others')),
      category TEXT NOT NULL,
      description TEXT,
      quantity REAL DEFAULT 0 CHECK (quantity >= 0),
      unit TEXT NOT NULL CHECK (unit IN ('pieces', 'planks')),
      totalValue REAL DEFAULT 0 CHECK (totalValue >= 0),
      pricePerUnit REAL DEFAULT 0 CHECK (pricePerUnit >= 0),
      minQuantity REAL DEFAULT 0 CHECK (minQuantity >= 0),
      supplier_name TEXT DEFAULT 'N/A',
      supplier_contact TEXT DEFAULT 'N/A',
      location TEXT DEFAULT 'Main Warehouse',
      image TEXT,
      isActive BOOLEAN DEFAULT 1,
      createdBy INTEGER NOT NULL,
      lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (createdBy) REFERENCES users (id),
      UNIQUE(name, type, category)
    )
  `);

  // Employees table
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId TEXT UNIQUE NOT NULL,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      phone TEXT NOT NULL,
      monthlySalary REAL NOT NULL CHECK (monthlySalary >= 0),
      hireDate DATE NOT NULL,
      notes TEXT,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'terminated')),
      createdBy INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (createdBy) REFERENCES users (id)
    )
  `);

  // Employee bonuses table
  db.exec(`
    CREATE TABLE IF NOT EXISTS employee_bonuses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId INTEGER NOT NULL,
      year INTEGER NOT NULL,
      amount REAL NOT NULL CHECK (amount >= 0),
      reason TEXT DEFAULT 'Annual bonus',
      dateGiven DATETIME DEFAULT CURRENT_TIMESTAMP,
      givenBy INTEGER NOT NULL,
      FOREIGN KEY (employeeId) REFERENCES employees (id) ON DELETE CASCADE,
      FOREIGN KEY (givenBy) REFERENCES users (id),
      UNIQUE(employeeId, year)
    )
  `);

  // Employee advances table
  db.exec(`
    CREATE TABLE IF NOT EXISTS employee_advances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId INTEGER NOT NULL,
      amount REAL NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      reason TEXT DEFAULT 'Monthly advance',
      givenBy INTEGER NOT NULL,
      dateGiven DATETIME DEFAULT CURRENT_TIMESTAMP,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (employeeId) REFERENCES employees (id),
      FOREIGN KEY (givenBy) REFERENCES users (id),
      UNIQUE(employeeId, month, year)
    )
  `);

  // Clients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId TEXT UNIQUE NOT NULL,
      type TEXT DEFAULT 'individual' CHECK (type IN ('individual', 'company')),
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      currentBalance REAL DEFAULT 0,
      notes TEXT,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blacklisted')),
      createdBy INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (createdBy) REFERENCES users (id)
    )
  `);

  // Client payments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS client_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId INTEGER NOT NULL,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      amount REAL NOT NULL CHECK (amount > 0),
      method TEXT DEFAULT 'cash' CHECK (method IN ('cash', 'virement-bancaire', 'kembyela', 'check', 'credit-card')),
      transactionId INTEGER,
      notes TEXT,
      recordedBy INTEGER NOT NULL,
      FOREIGN KEY (clientId) REFERENCES clients (id) ON DELETE CASCADE,
      FOREIGN KEY (recordedBy) REFERENCES users (id),
      FOREIGN KEY (transactionId) REFERENCES transactions (id)
    )
  `);

  // Transactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transactionId TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      currency TEXT DEFAULT 'TND' CHECK (currency IN ('TND', 'USD', 'EUR')),
      date DATE NOT NULL,
      paymentMethod TEXT NOT NULL CHECK (paymentMethod IN ('cash', 'virement-bancaire', 'kembyela', 'check', 'credit-card')),
      reference TEXT,
      clientId INTEGER,
      employeeId INTEGER,
      supplier_name TEXT,
      supplier_contact TEXT,
      status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
      notes TEXT,
      createdBy INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP, -- ADD THIS LINE
      FOREIGN KEY (clientId) REFERENCES clients (id),
      FOREIGN KEY (employeeId) REFERENCES employees (id),
      FOREIGN KEY (createdBy) REFERENCES users (id)
    )
  `);

  // Devis table
  db.exec(`
    CREATE TABLE IF NOT EXISTS devis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      devisId TEXT UNIQUE NOT NULL,
      company_name TEXT DEFAULT 'BAM',
      company_address TEXT DEFAULT 'Tunis, Tunisia',
      company_phone TEXT DEFAULT '+216 98920969/56100055',
      company_email TEXT DEFAULT 'ste.menuiserie.bam@gmail.com',
      client_name TEXT NOT NULL,
      client_address TEXT,
      client_phone TEXT,
      client_email TEXT,
      projectTitle TEXT NOT NULL,
      projectDescription TEXT,
      items TEXT NOT NULL, -- JSON string of items array
      totalHT REAL NOT NULL DEFAULT 0,
      fodec REAL DEFAULT 0,               
      droitTimbre REAL DEFAULT 1.0,
      totalTVA REAL NOT NULL DEFAULT 0,
      totalTTC REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired')),
      validUntil DATE,
      notes TEXT,
      createdBy INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (createdBy) REFERENCES users (id)
    )
  `);

  // Factures table
  db.exec(`
    CREATE TABLE IF NOT EXISTS factures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      factureId TEXT UNIQUE NOT NULL,
      company_name TEXT DEFAULT 'BAM',
      company_address TEXT DEFAULT 'Sfax,gremda',
      company_phone TEXT DEFAULT '+216 98920969/56100055',
      company_email TEXT DEFAULT 'ste.menuiserie.bam@gmail.com',
      client_name TEXT NOT NULL,
      client_address TEXT,
      client_phone TEXT,
      client_email TEXT,
      items TEXT NOT NULL,
      totalHT REAL NOT NULL DEFAULT 0,
      fodec REAL DEFAULT 0,              -- ADD THIS LINE
      droitTimbre REAL DEFAULT 1.0,
      totalTVA REAL NOT NULL DEFAULT 0,
      totalTTC REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
      dueDate DATE,
      paidDate DATE,
      paymentTerms TEXT DEFAULT 'Net 30 days',
      notes TEXT,
      createdBy INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (createdBy) REFERENCES users (id)
    )
  `);
  console.log('✅ All tables created successfully');
};

// Add this to your database config after building
const createDefaultAdmin = async () => {
  try {
    const adminExists = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('admin');
    
    if (adminExists.count === 0) {
      console.log('🔧 Creating default admin user...');
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('123456', salt);
      
      const stmt = db.prepare(`
        INSERT INTO users (username, name, email, password, role)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      stmt.run('admin', 'Administrator', 'admin@test.com', hashedPassword, 'admin');
      console.log('✅ Default admin created: admin@test.com / 123456');
    }
  } catch (error) {
    console.error('❌ Error creating admin:', error);
  }
};

const getDB = () => {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
};

const closeDB = () => {
  if (db) {
    db.close();
    console.log('Database connection closed');
  }
};

module.exports = { connectDB, getDB, closeDB };
