const { getDB } = require('../config/database');

class Facture {
  static async create(factureData) {
    const db = getDB();
    const {
      factureId,
      company_name = 'BAM',
      company_address = 'Sfax,gremda',
      company_phone = '+216 98920969/56100055',
      company_email = 'ste.menuiserie.bam@gmail.com',
      client_name,
      client_address = '',
      client_phone = '',
      client_email = '',
      items, // JSON string
      totalHT,
      fodec = 0,
      droitTimbre = 0.6,
      totalTVA,
      totalTTC,
      status = 'draft',
      dueDate,
      paidDate = null,
      paymentTerms = 'Net 30 days',
      notes = '',
      createdBy
    } = factureData;
    
    try {
      // Debug log before stringifying items
      if (items) {
        items.forEach((item, idx) => {
          console.log(`[PORTABLE SERVER] Facture Create - Item ${idx} TVA Rate before save: type=${typeof item.tvaRate}, value=${item.tvaRate}`);
        });
      }
      const stmt = db.prepare(`
        INSERT INTO factures (
          factureId, company_name, company_address, company_phone, company_email,
          client_name, client_address, client_phone, client_email,
          items, totalHT, fodec, droitTimbre, totalTVA, totalTTC,
          status, dueDate, paidDate, paymentTerms, notes, createdBy
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        factureId, company_name, company_address, company_phone, company_email,
        client_name, client_address, client_phone, client_email,
        JSON.stringify(items), totalHT, fodec, droitTimbre, totalTVA, totalTTC,
        status, dueDate, paidDate, paymentTerms, notes, createdBy
      );
      
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Facture with this ID already exists');
      }
      throw error;
    }
  }
  
  static async findAll(options = {}) {
    const db = getDB();
    const { page = 1, limit = 10, status, search } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM factures WHERE 1=1';
    let params = [];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (search) {
      query += ' AND (factureId LIKE ? OR client_name LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }
    
    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const stmt = db.prepare(query);
    const results = stmt.all(...params);
    
    // Parse items JSON for each result
    return results.map(facture => {
      const parsedItems = JSON.parse(facture.items || '[]');
      parsedItems.forEach((item, idx) => {
        console.log(`[PORTABLE SERVER] Facture ${facture.factureId} - Item ${idx} TVA Rate (findAll): type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
      });
      return {
        ...facture,
        items: parsedItems
      };
    });
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM factures WHERE id = ?');
    const result = stmt.get(id);
    
    if (result) {
      const parsedItems = JSON.parse(result.items || '[]');
      parsedItems.forEach((item, idx) => {
        console.log(`[PORTABLE SERVER] Facture ${result.factureId} - Item ${idx} TVA Rate (findById): type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
      });
      result.items = parsedItems;
    }
    
    return result;
  }
  
  static async findOne(conditions) {
    const db = getDB();
    const { factureId } = conditions;
    
    if (factureId) {
      const stmt = db.prepare('SELECT * FROM factures WHERE factureId = ?');
      const result = stmt.get(factureId);
      
      if (result) {
        result.items = JSON.parse(result.items || '[]');
      }
      
      return result;
    }
    
    return null;
  }
  
  static async update(id, updateData) {
    const db = getDB();
    
    // Handle items serialization
    if (updateData.items) {
      // Debug log before stringifying items
      updateData.items.forEach((item, idx) => {
        console.log(`[PORTABLE SERVER] Facture Update - Item ${idx} TVA Rate before save: type=${typeof item.tvaRate}, value=${item.tvaRate}`);
      });
      updateData.items = JSON.stringify(updateData.items);
    }
    
    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const query = `UPDATE factures SET ${setClause}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`;
    
    const stmt = db.prepare(query);
    stmt.run(...values, id);
    
    return this.findById(id);
  }
  
  static async findByIdAndUpdate(id, updateData, options = {}) {
    return this.update(id, updateData);
  }
  
  static async findByIdAndDelete(id) {
    const db = getDB();
    const stmt = db.prepare('DELETE FROM factures WHERE id = ?');
    stmt.run(id);
  }
  
  static async delete(id) {
    return this.findByIdAndDelete(id);
  }
  
  static async count(options = {}) {
    const db = getDB();
    const { status, search } = options;
    
    let query = 'SELECT COUNT(*) as count FROM factures WHERE 1=1';
    let params = [];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (search) {
      query += ' AND (factureId LIKE ? OR client_name LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }
    
    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count;
  }
}

module.exports = Facture;