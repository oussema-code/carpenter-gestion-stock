const { getDB } = require('../config/database');

class Employee {
  static async create(employeeData) {
    const db = getDB();
    const {
      employeeId,
      firstName,
      lastName,
      phone,
      monthlySalary,
      hireDate,
      notes = '',
      createdBy
    } = employeeData;
    
    try {
      const stmt = db.prepare(`
        INSERT INTO employees (employeeId, firstName, lastName, phone, monthlySalary, hireDate, notes, createdBy)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(employeeId, firstName, lastName, phone, monthlySalary, hireDate, notes, createdBy);
      
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Employee with this ID already exists');
      }
      throw error;
    }
  }
  
  static async findAll(options = {}) {
    const db = getDB();
    const { page = 1, limit = 10, status } = options;
    const offset = (page - 1) * limit;
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    let query = `
      SELECT e.*, 
             COALESCE(SUM(eb.amount), 0) as totalBonuses,
             COUNT(eb.id) as bonusCount,
             COALESCE(ea.amount, 0) as currentMonthAdvance
      FROM employees e
      LEFT JOIN employee_bonuses eb ON e.id = eb.employeeId
      LEFT JOIN employee_advances ea ON e.id = ea.employeeId AND ea.month = ? AND ea.year = ?
    `;
    
    let params = [currentMonth, currentYear];
    
    if (status) {
      query += ` WHERE e.status = ?`;
      params.push(status);
    }
    
    query += `
      GROUP BY e.id
      ORDER BY e.createdAt DESC 
      LIMIT ? OFFSET ?
    `;
    
    params.push(limit, offset);
    
    const stmt = db.prepare(query);
    const employees = stmt.all(...params);
    
    // Pour chaque employé, obtenir ses bonus et avances
    for (let employee of employees) {
      const bonusStmt = db.prepare(`
        SELECT * FROM employee_bonuses 
        WHERE employeeId = ? 
        ORDER BY year DESC
      `);
      employee.bonuses = bonusStmt.all(employee.id);
      
      const advanceStmt = db.prepare(`
        SELECT * FROM employee_advances 
        WHERE employeeId = ? 
        ORDER BY year DESC, month DESC
      `);
      employee.advances = advanceStmt.all(employee.id);
    }
    
    return employees;
  }
  
  static async findById(id) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM employees WHERE id = ?');
    const employee = stmt.get(id);
    
    if (employee) {
      // Get bonus information
      const bonusStmt = db.prepare(`
        SELECT * FROM employee_bonuses 
        WHERE employeeId = ? 
        ORDER BY year DESC
      `);
      employee.bonuses = bonusStmt.all(id);
      employee.totalBonuses = employee.bonuses.reduce((sum, bonus) => sum + bonus.amount, 0);
    }
    
    return employee;
  }
  
  static async findByEmployeeId(employeeId) {
    const db = getDB();
    const stmt = db.prepare('SELECT * FROM employees WHERE employeeId = ?');
    return stmt.get(employeeId);
  }
  
  static async update(id, updateData) {
    const db = getDB();
    const { firstName, lastName, phone, monthlySalary, hireDate, notes } = updateData;
    
    const stmt = db.prepare(`
      UPDATE employees 
      SET firstName = COALESCE(?, firstName),
          lastName = COALESCE(?, lastName),
          phone = COALESCE(?, phone),
          monthlySalary = COALESCE(?, monthlySalary),
          hireDate = COALESCE(?, hireDate),
          notes = COALESCE(?, notes),
          updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(firstName, lastName, phone, monthlySalary, hireDate, notes, id);
    return this.findById(id);
  }
  
  static async updateStatus(id, status) {
    const db = getDB();
    const stmt = db.prepare('UPDATE employees SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?');
    const result = stmt.run(status, id);
    
    if (result.changes === 0) {
      throw new Error('Employee not found or status not updated');
    }
    
    return this.findById(id);
  }
  
  static async delete(id) {
    const db = getDB();
    // Soft delete - just change status to terminated
    const stmt = db.prepare('UPDATE employees SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?');
    const result = stmt.run('terminated', id);
    
    if (result.changes === 0) {
      throw new Error('Employee not found');
    }
    
    return result;
  }
  
  // Alternative giveBonus method that allows updates:
  static async giveBonus(employeeId, bonusData) {
    const db = getDB();
    const { year, amount, reason = 'Annual bonus', givenBy } = bonusData;
    
    try {
      // Check if bonus already exists for this year
      const existingBonusStmt = db.prepare(`
        SELECT id FROM employee_bonuses 
        WHERE employeeId = ? AND year = ?
      `);
      const existingBonus = existingBonusStmt.get(employeeId, year);
      
      if (existingBonus) {
        // Update existing bonus
        const updateStmt = db.prepare(`
          UPDATE employee_bonuses 
          SET amount = ?, reason = ?, dateGiven = CURRENT_TIMESTAMP, givenBy = ?
          WHERE employeeId = ? AND year = ?
        `);
        updateStmt.run(amount, reason, givenBy, employeeId, year);
        return existingBonus.id;
      } else {
        // Create new bonus
        const insertStmt = db.prepare(`
          INSERT INTO employee_bonuses (employeeId, year, amount, reason, givenBy)
          VALUES (?, ?, ?, ?, ?)
        `);
        const result = insertStmt.run(employeeId, year, amount, reason, givenBy);
        return result.lastInsertRowid;
      }
    } catch (error) {
      console.error('Error in giveBonus:', error);
      throw error;
    }
  }
  
  static async getBonusHistory(employeeId) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM employee_bonuses 
      WHERE employeeId = ? 
      ORDER BY year DESC
    `);
    return stmt.all(employeeId);
  }
  
  static async count(options = {}) {
    const db = getDB();
    const { status } = options; // Remove default status
    
    let query = 'SELECT COUNT(*) as count FROM employees';
    let params = [];
    
    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }
    
    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count;
  }
  
  static async giveAdvance(employeeId, advanceData) {
    const db = getDB();
    const { month, year, amount, reason = 'Monthly advance', givenBy } = advanceData;
    
    try {
      // Check if an advance already exists for this month
      const existingAdvanceStmt = db.prepare(`
        SELECT id, amount FROM employee_advances 
        WHERE employeeId = ? AND month = ? AND year = ?
      `);
      const existingAdvance = existingAdvanceStmt.get(employeeId, month, year);
      
      if (existingAdvance) {
        // ADD to existing advance instead of overwriting
        const newTotalAmount = parseFloat(existingAdvance.amount) + parseFloat(amount);
        const combinedReason = `${reason} (Added to existing: ${existingAdvance.amount} TND)`;
        
        const updateStmt = db.prepare(`
          UPDATE employee_advances 
          SET amount = ?, reason = ?, dateGiven = CURRENT_TIMESTAMP, givenBy = ?
          WHERE employeeId = ? AND month = ? AND year = ?
        `);
        updateStmt.run(newTotalAmount, combinedReason, givenBy, employeeId, month, year);
        
        console.log(`✅ Added ${amount} TND to existing advance. New total: ${newTotalAmount} TND`);
        return existingAdvance.id;
      } else {
        // Create new advance
        const insertStmt = db.prepare(`
          INSERT INTO employee_advances (employeeId, month, year, amount, reason, givenBy)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        const result = insertStmt.run(employeeId, month, year, amount, reason, givenBy);
        
        console.log(`✅ Created new advance: ${amount} TND`);
        return result.lastInsertRowid;
      }
    } catch (error) {
      console.error('Error in giveAdvance:', error);
      throw error;
    }
  }
  
  static async getAdvanceHistory(employeeId) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM employee_advances 
      WHERE employeeId = ? 
      ORDER BY year DESC, month DESC
    `);
    return stmt.all(employeeId);
  }
  
  static async getMonthlyAdvance(employeeId, month, year) {
    const db = getDB();
    const stmt = db.prepare(`
      SELECT * FROM employee_advances 
      WHERE employeeId = ? AND month = ? AND year = ?
    `);
    return stmt.get(employeeId, month, year);
  }
}

module.exports = Employee;
