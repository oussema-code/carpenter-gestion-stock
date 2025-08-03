const bcrypt = require('bcryptjs');
const { getDB } = require('../config/database');

class User {
  static async create(userData) {
    const { username, name, email, password, role = 'employee' } = userData;
    
    const db = getDB();
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    try {
      const stmt = db.prepare(`
        INSERT INTO users (username, name, email, password, role)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(username, name, email, hashedPassword, role);
      
      // Return user without password
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('User with this email or username already exists');
      }
      throw error;
    }
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT id, username, name, email, role, isActive, lastLogin, createdAt FROM users WHERE id = ?');
    return stmt.get(id);
  }
  
  static async findByEmail(email) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }
  
  static async findByUsername(username) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username);
  }
  
  static async updateLastLogin(id) {
    const db = getDB();
    const stmt = db.prepare('UPDATE users SET lastLogin = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(id);
  }
  
  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
  
  static async updatePassword(id, newPassword) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    const db = getDB();
    const stmt = db.prepare('UPDATE users SET password = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(hashedPassword, id);
  }
  
  static async update(id, updateData) {
    const db = getDB();
    const { name, email } = updateData;
    
    const stmt = db.prepare(`
      UPDATE users 
      SET name = COALESCE(?, name), 
          email = COALESCE(?, email), 
          updatedAt = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    stmt.run(name, email, id);
    return this.findById(id);
  }
}

module.exports = User;
