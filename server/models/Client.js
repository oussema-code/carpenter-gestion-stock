const { getDB } = require('../config/database');

class Client {
  static async create(clientData) {
    const db = getDB();
    const {
      clientId,
      type = 'individual',
      firstName,
      lastName,
      phone,
      city,
      currentBalance = 0,
      notes = '',
      createdBy
    } = clientData;
    
    try {
      const stmt = db.prepare(`
        INSERT INTO clients (clientId, type, firstName, lastName, phone, city, currentBalance, notes, createdBy)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(clientId, type, firstName, lastName, phone, city, currentBalance, notes, createdBy);
      
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Client with this ID already exists');
      }
      throw error;
    }
  }
  
  static async findAll(options = {}) {
    const db = getDB();
    const { page = 1, limit = 10, type, search, status = 'active' } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM clients WHERE status = ?';
    let params = [status];
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (search) {
      query += ' AND (firstName LIKE ? OR lastName LIKE ? OR clientId LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM clients WHERE id = ?');
    return stmt.get(id);
  }
  
  static async findByClientId(clientId) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM clients WHERE clientId = ?');
    return stmt.get(clientId);
  }
  
  static async update(id, updateData) {
    const db = getDB();
    const { firstName, lastName, phone, city, notes, type, currentBalance } = updateData;
    
    console.log('Client model update - received data:', updateData); // Debug log
    
    const stmt = db.prepare(`
      UPDATE clients 
      SET firstName = COALESCE(?, firstName),
          lastName = COALESCE(?, lastName),
          phone = COALESCE(?, phone),
          city = COALESCE(?, city),
          notes = COALESCE(?, notes),
          type = COALESCE(?, type),
          currentBalance = COALESCE(?, currentBalance),
          updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    const result = stmt.run(firstName, lastName, phone, city, notes, type, currentBalance, id);
    console.log('Update query result:', result); // Debug log
    
    return this.findById(id);
  }
  
  static async delete(id) {
    const db = getDB();
    // Fix: Use parameterized query instead of string concatenation
    const stmt = db.prepare('UPDATE clients SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run('inactive', id);
  }
  
  static async updateStatus(id, status) {
    const db = getDB();
    // Fix: Use parameterized query
    const stmt = db.prepare('UPDATE clients SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(status, id);
    return this.findById(id);
  }
  
  static async recordPayment(clientId, paymentData) {
    const db = getDB();
    const { amount, method = 'cash', transactionId, notes = '', recordedBy } = paymentData;
    
    const stmt = db.prepare(`
      INSERT INTO client_payments (clientId, amount, method, transactionId, notes, recordedBy)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(clientId, amount, method, transactionId, notes, recordedBy);
    
    // Update client balance (add payment amount to reduce debt)
    const updateBalanceStmt = db.prepare(`
      UPDATE clients 
      SET currentBalance = currentBalance + ?, updatedAt = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    updateBalanceStmt.run(amount, clientId);
    
    return result.lastInsertRowid;
  }
  
  static async getPaymentHistory(clientId) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM client_payments 
      WHERE clientId = ? 
      ORDER BY date DESC
    `);
    return stmt.all(clientId);
  }
  
  static async count(options = {}) {
    const db = getDB();
    const { type, search, status = 'active' } = options;
    
    let query = 'SELECT COUNT(*) as count FROM clients WHERE status = ?';
    let params = [status];
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (search) {
      query += ' AND (firstName LIKE ? OR lastName LIKE ? OR clientId LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count;
  }
}

module.exports = Client;
