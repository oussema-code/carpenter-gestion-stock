const { getDB } = require('../config/database');

const Transaction = {
  async create(transactionData) {
    const db = getDB();
    const {
      transactionId,
      type,
      category,
      description,
      amount,
      currency = 'TND',
      date,
      paymentMethod,
      reference = '',
      clientId,
      employeeId,
      supplier_name = '',
      supplier_contact = '',
      status = 'completed',
      notes = '',
      createdBy
    } = transactionData;
    
    try {
      const stmt = db.prepare(`
        INSERT INTO transactions (
          transactionId, type, category, description, amount, currency,
          date, paymentMethod, reference, clientId, employeeId,
          supplier_name, supplier_contact, status, notes, createdBy
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        transactionId, type, category, description, amount, currency,
        date, paymentMethod, reference, clientId, employeeId,
        supplier_name, supplier_contact, status, notes, createdBy
      );
      
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Transaction with this ID already exists');
      }
      throw error;
    }
  },
  
  async findAll(options = {}) {
    try {
      const db = getDB();
      
      let query = `
        SELECT t.*, 
               e.firstName as employeeFirstName, 
               e.lastName as employeeLastName, 
               e.employeeId,
               CASE 
                 WHEN c.firstName IS NOT NULL THEN c.firstName || ' ' || c.lastName
                 ELSE NULL 
               END as clientName,
               c.clientId
        FROM transactions t
        LEFT JOIN employees e ON t.employeeId = e.id
        LEFT JOIN clients c ON t.clientId = c.id
        WHERE 1=1
      `;
      const params = [];
      
      // EXCLUDE cancelled transactions
      query += ` AND t.status != 'cancelled'`;
      
      // EXCLUDE ONLY Factures and Devis, but INCLUDE salary and advance transactions
      query += ` AND t.description NOT LIKE '%Facture %'`;
      query += ` AND t.description NOT LIKE '%Devis %'`;
      
      // Add other filters
      if (options.type) {
        query += ` AND t.type = ?`;
        params.push(options.type);
      }
      
      if (options.category) {
        query += ` AND t.category = ?`;
        params.push(options.category);
      }
      
      if (options.status) {
        query += ` AND t.status = ?`;
        params.push(options.status);
      }
      
      // Date range filtering
      if (options.dateFrom && options.dateTo) {
        query += ` AND t.date BETWEEN ? AND ?`;
        params.push(options.dateFrom, options.dateTo);
      }
      
      // Add ordering
      query += ` ORDER BY t.date DESC, t.createdAt DESC`;
      
      // Add pagination
      if (options.limit) {
        query += ` LIMIT ?`;
        params.push(options.limit);
        
        if (options.page && options.page > 1) {
          const offset = (options.page - 1) * options.limit;
          query += ` OFFSET ?`;
          params.push(offset);
        }
      }
      
      console.log('Transaction query:', query);
      console.log('Transaction params:', params);
      
      const stmt = db.prepare(query);
      const transactions = stmt.all(...params);
      
      console.log(`Transaction findAll found ${transactions.length} transactions`);
      
      return transactions;
    } catch (error) {
      console.error('Error in Transaction.findAll:', error);
      throw error;
    }
  },

  async count(options = {}) {
    try {
      const db = getDB();
      
      let query = `SELECT COUNT(*) as count FROM transactions WHERE 1=1`;
      const params = [];
      
      // EXCLUDE cancelled transactions
      query += ` AND status != 'cancelled'`;
      
      // EXCLUDE Factures and Devis transactions from count too
      query += ` AND description NOT LIKE '%Facture %'`;
      query += ` AND description NOT LIKE '%Devis %'`;
      query += ` AND category NOT IN ('Sales', 'Quotes')`;
      
      // Add same filters as findAll
      if (options.type) {
        query += ` AND type = ?`;
        params.push(options.type);
      }
      
      if (options.category) {
        query += ` AND category = ?`;
        params.push(options.category);
      }
      
      if (options.status) {
        query += ` AND status = ?`;
        params.push(options.status);
      }
      
      // Date range filtering for count too
      if (options.dateFrom && options.dateTo) {
        query += ` AND date BETWEEN ? AND ?`;
        params.push(options.dateFrom, options.dateTo);
      }
      
      console.log('Count query:', query);
      console.log('Count params:', params);
      
      const stmt = db.prepare(query);
      const result = stmt.get(...params);
      
      return result.count;
    } catch (error) {
      console.error('Error in Transaction.count:', error);
      throw error;
    }
  },
  
  async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM transactions WHERE id = ?');
    return stmt.get(id);
  },
  
  async update(id, updateData) {
    const db = getDB();
    
    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const query = `UPDATE transactions SET ${setClause}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`;
    
    const stmt = db.prepare(query);
    stmt.run(...values, id);
    
    return this.findById(id);
  },
  
  async findByType(type) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM transactions WHERE type = ? AND status != ? ORDER BY createdAt DESC');
    return stmt.all(type, 'cancelled');
  },
  
  async findByCategory(category) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM transactions WHERE category = ? AND status != ? ORDER BY createdAt DESC');
    return stmt.all(category, 'cancelled');
  },
  
  async delete(id) {
    const db = getDB();
    // REMOVED: updatedAt since column doesn't exist
    const stmt = db.prepare('UPDATE transactions SET status = ? WHERE id = ?');
    stmt.run('cancelled', id);
  }
}

module.exports = Transaction;
