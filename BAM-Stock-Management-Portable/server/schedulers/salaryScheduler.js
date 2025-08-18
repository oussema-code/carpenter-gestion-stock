const cron = require('node-cron');
const Employee = require('../models/Employee');
const Transaction = require('../models/Transaction');
const { getDB } = require('../config/database');

// Helper function to generate transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// Function to process monthly salaries automatically
const processAutomatedSalaries = async () => {
  try {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;
    
    console.log(`🕐 Starting automated salary processing for ${currentMonth}/${currentYear}...`);
    
    // Get all ACTIVE employees only
    const activeEmployees = await Employee.findAll({ status: 'active', limit: 1000 });
    
    if (activeEmployees.length === 0) {
      console.log('No active employees found for salary processing.');
      return;
    }
    
    console.log(`Found ${activeEmployees.length} active employees for salary processing.`);
    
    const db = getDB();
    const processedSalaries = [];
    const errors = [];
    
    for (const employee of activeEmployees) {
      try {
        // Check if salary already processed for this month
        const existingSalaryStmt = db.prepare(`
          SELECT id FROM transactions 
          WHERE employeeId = ? 
          AND category = 'Salaries & Benefits'
          AND strftime('%Y', date) = ?
          AND strftime('%m', date) = ?
          AND status = 'completed'
        `);
        
        const existingSalary = existingSalaryStmt.get(
          employee.id, 
          currentYear.toString(), 
          currentMonth.toString().padStart(2, '0')
        );
        
        if (existingSalary) {
          console.log(`⏭️  Salary already processed for ${employee.firstName} ${employee.lastName}`);
          continue;
        }
        
        // Vérifier s'il y a une avance pour ce mois
        const advanceStmt = db.prepare(`
          SELECT amount FROM employee_advances 
          WHERE employeeId = ? 
          AND month = ? 
          AND year = ?
        `);
        
        const advance = advanceStmt.get(employee.id, currentMonth, currentYear);
        const advanceAmount = advance ? advance.amount : 0;
        const netSalaryAmount = parseFloat(employee.monthlySalary) - advanceAmount;

        // Ne créer une transaction que si le salaire net est positif
        if (netSalaryAmount > 0) {
          // Créer la transaction de salaire
          const transactionData = {
            transactionId: generateTransactionId(),
            type: 'expense',
            category: 'Salaries & Benefits',
            description: `Monthly salary - ${employee.firstName} ${employee.lastName} (${currentMonth}/${currentYear})${advanceAmount > 0 ? ` - Advance deducted: ${advanceAmount} TND` : ''}`,
            amount: netSalaryAmount,
            currency: 'TND',
            date: `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`,
            paymentMethod: 'virement-bancaire',
            employeeId: employee.id,
            status: 'completed',
            createdBy: 1, // System user ID (you may need to create one)
            notes: `Automated monthly salary payment for ${currentMonth}/${currentYear}${advanceAmount > 0 ? `. Advance of ${advanceAmount} TND deducted.` : ''}`
          };
          
          const transaction = await Transaction.create(transactionData);
          
          processedSalaries.push({
            employeeId: employee.id,
            employeeName: `${employee.firstName} ${employee.lastName}`,
            amount: netSalaryAmount,
            originalSalary: employee.monthlySalary,
            advanceDeducted: advanceAmount,
            transactionId: transaction.id
          });
          
          console.log(`✅ Processed salary for ${employee.firstName} ${employee.lastName}: ${netSalaryAmount} TND (Original: ${employee.monthlySalary} TND, Advance: ${advanceAmount} TND)`);
        } else {
          console.log(`⏭️ No salary payment needed for ${employee.firstName} ${employee.lastName} - advance (${advanceAmount} TND) covers full salary (${employee.monthlySalary} TND)`);
        }

        
      } catch (error) {
        console.error(`❌ Error processing salary for employee ${employee.id}:`, error);
        errors.push({
          employeeId: employee.id,
          employeeName: `${employee.firstName} ${employee.lastName}`,
          error: error.message
        });
      }
    }
    
    // Log summary
    const totalAmount = processedSalaries.reduce((sum, s) => sum + s.amount, 0);
    
    console.log(`🎉 Automated Salary Processing Complete!`);
    console.log(`📊 Summary for ${currentMonth}/${currentYear}:`);
    console.log(`   • Total Employees: ${activeEmployees.length}`);
    console.log(`   • Successful Payments: ${processedSalaries.length}`);
    console.log(`   • Failed Payments: ${errors.length}`);
    console.log(`   • Total Amount: ${totalAmount.toFixed(2)} TND`);
    
    if (errors.length > 0) {
      console.log(`⚠️  Errors encountered:`);
      errors.forEach(error => {
        console.log(`   - ${error.employeeName}: ${error.error}`);
      });
    }
    
    return {
      success: true,
      month: currentMonth,
      year: currentYear,
      processed: processedSalaries,
      errors: errors,
      summary: {
        totalEmployees: activeEmployees.length,
        successfulPayments: processedSalaries.length,
        failedPayments: errors.length,
        totalAmount: totalAmount
      }
    };
    
  } catch (error) {
    console.error('❌ Critical error in automated salary processing:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Function to start the salary scheduler
const startSalaryScheduler = () => {
  console.log('🚀 Starting automated salary scheduler...');
  
  // Schedule to run on the 1st day of every month at 9:00 AM
  // Cron format: "0 9 1 * *" = At 09:00 on day-of-month 1
  cron.schedule('0 9 1 * *', async () => {
    console.log('⏰ Automated salary processing triggered by schedule...');
    await processAutomatedSalaries();
  }, {
    scheduled: true,
    timezone: "Africa/Tunis" // Adjust to your timezone
  });
  
  console.log('✅ Salary scheduler started! Will run on the 1st of every month at 9:00 AM.');
  
  // Optional: Run immediately for testing (remove in production)
  // console.log('🧪 Running test salary processing...');
  // processAutomatedSalaries();
};

// Function to stop the scheduler
const stopSalaryScheduler = () => {
  cron.destroyAll();
  console.log('🛑 Salary scheduler stopped.');
};

module.exports = {
  startSalaryScheduler,
  stopSalaryScheduler,
  processAutomatedSalaries
};