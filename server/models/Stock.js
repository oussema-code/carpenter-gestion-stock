const { getDB } = require('../config/database');

class Stock {
  static async create(stockData) {
    const db = getDB();
    
    const {
      name, type, category, description = '', quantity, unit,
      totalValue, pricePerUnit, minQuantity = 0,
      supplier_name = 'N/A', supplier_contact = 'N/A',
      location = 'Main Warehouse', createdBy
    } = stockData;

    const stmt = db.prepare(`
      INSERT INTO stocks (
        name, type, category, description, quantity, unit,
        totalValue, pricePerUnit, minQuantity,
        supplier_name, supplier_contact, location, createdBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      name, type, category, description, quantity, unit,
      totalValue, pricePerUnit, minQuantity,
      supplier_name, supplier_contact, location, createdBy
    );

    return this.findById(result.lastInsertRowid);
  }
  
  static async findAll(options = {}) {
    const db = getDB();
    const { page = 1, limit = 100, type, category, search } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM stocks WHERE isActive = 1';
    let params = [];
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    if (search) {
      query += ' AND (name LIKE ? OR category LIKE ? OR description LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    query += ' ORDER BY lastUpdated DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM stocks WHERE id = ?');
    return stmt.get(id);
  }
  
  static async findOne(conditions) {
    const db = getDB();
    const { name, type, category, isActive = true } = conditions;
    
    let query = 'SELECT * FROM stocks WHERE 1=1';
    let params = [];
    
    if (name) {
      query += ' AND name = ?';
      params.push(name);
    }
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    if (isActive !== undefined) {
      query += ' AND isActive = ?';
      params.push(isActive ? 1 : 0);
    }
    
    const stmt = db.prepare(query);
    return stmt.get(...params);
  }
  
  static async update(id, updateData) {
    const db = getDB();
    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const query = `UPDATE stocks SET ${setClause}, lastUpdated = CURRENT_TIMESTAMP WHERE id = ?`;
    
    const stmt = db.prepare(query);
    stmt.run(...values, id);
    
    return this.findById(id);
  }
  
  static async delete(id) {
    const db = getDB();
    const stmt = db.prepare('UPDATE stocks SET isActive = 0 WHERE id = ?');
    stmt.run(id);
  }
  
  static async getLowStockItems() {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM stocks 
      WHERE quantity <= minQuantity AND isActive = 1 
      ORDER BY quantity ASC
    `);
    return stmt.all();
  }
  
  static async findByCategory(category) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM stocks 
      WHERE category = ? AND isActive = 1 
      ORDER BY name ASC
    `);
    return stmt.all(category);
  }
  
  static async findByType(type) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM stocks 
      WHERE type = ? AND isActive = 1 
      ORDER BY category ASC, name ASC
    `);
    return stmt.all(type);
  }
  
  static async count(options = {}) {
    const db = getDB();
    const { type, category, search } = options;
    
    let query = 'SELECT COUNT(*) as count FROM stocks WHERE isActive = 1';
    let params = [];
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    if (search) {
      query += ' AND (name LIKE ? OR category LIKE ? OR description LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count;
  }
  
  static async save(stockData) {
    if (stockData.id) {
      return this.update(stockData.id, stockData);
    } else {
      return this.create(stockData);
    }
  }
}

module.exports = Stock;
