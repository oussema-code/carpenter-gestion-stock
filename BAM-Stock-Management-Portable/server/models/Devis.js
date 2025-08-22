const { getDB } = require('../config/database');

class Devis {
  static async create(devisData) {
    const db = getDB();
    const {
      devisId,
      company_name = 'BAM',
      company_address = 'Tunis, Tunisia',
      company_phone = '+216 98920969/56100055',
      company_email = 'ste.menuiserie.bam@gmail.com',
      client_name,
      client_address = '',
      client_phone = '',
      client_email = '',
      projectTitle,
      projectDescription = '',
      items, // JSON string
      totalHT,
      fodec = 0,                          // ADD THIS LINE
      droitTimbre = 1.0,
      totalTVA,
      totalTTC,
      status = 'draft',
      validUntil,
      notes = '',
      createdBy
    } = devisData;
    
    try {
      // Debug log before stringifying items
      if (items) {
        items.forEach((item, idx) => {
          console.log(`[PORTABLE SERVER] Devis Create - Item ${idx} TVA Rate before save: type=${typeof item.tvaRate}, value=${item.tvaRate}`);
        });
      }
      const stmt = db.prepare(`
        INSERT INTO devis (
          devisId, company_name, company_address, company_phone, company_email,
          client_name, client_address, client_phone, client_email,
          projectTitle, projectDescription, items, totalHT, fodec, droitTimbre,
          totalTVA, totalTTC, status, validUntil, notes, createdBy
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        devisId, company_name, company_address, company_phone, company_email,
        client_name, client_address, client_phone, client_email,
        projectTitle, projectDescription, JSON.stringify(items), totalHT, fodec, droitTimbre,
        totalTVA, totalTTC, status, validUntil, notes, createdBy
      );
      
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Devis with this ID already exists');
      }
      throw error;
    }
  }
  
  static async findAll(options = {}) {
    const db = getDB();
    const { page = 1, limit = 10, status, search } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM devis WHERE 1=1';
    let params = [];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (search) {
      query += ' AND (devisId LIKE ? OR client_name LIKE ? OR projectTitle LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const stmt = db.prepare(query);
    const results = stmt.all(...params);
    
    // Parse items JSON and format data for frontend
    return results.map(devis => {
      const parsedItems = JSON.parse(devis.items || '[]');
      parsedItems.forEach((item, idx) => {
        console.log(`[PORTABLE SERVER] Devis ${devis.devisId} - Item ${idx} TVA Rate (findAll): type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
      });
      return {
        ...devis,
        items: parsedItems,
        // Add nested structure for frontend compatibility
        clientInfo: {
          name: devis.client_name,
          address: devis.client_address,
          phone: devis.client_phone,
          email: devis.client_email
        },
        totals: {
          totalHT: devis.totalHT,
          totalTVA: devis.totalTVA,
          totalTTC: devis.totalTTC,
          droitTimbre: devis.droitTimbre
        },
        dateCreated: devis.createdAt,
        validUntil: devis.validUntil
      };
    });
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM devis WHERE id = ?');
    const result = stmt.get(id);
    
    if (result) {
      const parsedItems = JSON.parse(result.items || '[]');
      parsedItems.forEach((item, idx) => {
        console.log(`[PORTABLE SERVER] Devis ${result.devisId} - Item ${idx} TVA Rate (findById): type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
      });
      return {
        ...result,
        items: parsedItems,
        // Add nested structure for frontend compatibility
        clientInfo: {
          name: result.client_name,
          address: result.client_address,
          phone: result.client_phone,
          email: result.client_email
        },
        totals: {
          totalHT: result.totalHT,
          totalTVA: result.totalTVA,
          totalTTC: result.totalTTC,
          droitTimbre: result.droitTimbre
        }
      };
    }
    
    return result;
  }
  
  static async findOne(conditions) {
    const db = getDB();
    const { devisId } = conditions;
    
    if (devisId) {
      const stmt = db.prepare('SELECT * FROM devis WHERE devisId = ?');
      const result = stmt.get(devisId);
      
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
        console.log(`[PORTABLE SERVER] Devis Update - Item ${idx} TVA Rate before save: type=${typeof item.tvaRate}, value=${item.tvaRate}`);
      });
      updateData.items = JSON.stringify(updateData.items);
    }
    
    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const query = `UPDATE devis SET ${setClause}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`;
    
    const stmt = db.prepare(query);
    stmt.run(...values, id);
    
    return this.findById(id);
  }
  
  static async findByIdAndUpdate(id, updateData, options = {}) {
    return this.update(id, updateData);
  }
  
  static async findByIdAndDelete(id) {
    const db = getDB();
    const stmt = db.prepare('DELETE FROM devis WHERE id = ?');
    stmt.run(id);
  }
  
  static async delete(id) {
    return this.findByIdAndDelete(id);
  }
  
  static async count(options = {}) {
    const db = getDB();
    const { status, search } = options;
    
    let query = 'SELECT COUNT(*) as count FROM devis WHERE 1=1';
    let params = [];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (search) {
      query += ' AND (devisId LIKE ? OR client_name LIKE ? OR projectTitle LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }
    
    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count;
  }
}

module.exports = Devis;