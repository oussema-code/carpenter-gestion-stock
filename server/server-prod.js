// Production server configuration
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { connectDB, closeDB } = require('./config/database');
const { startSalaryScheduler } = require('./schedulers/salaryScheduler');

// Import routes
const authRoutes = require('./routes/auth');
const stockRoutes = require('./routes/stock');
const employeeRoutes = require('./routes/employees');
const clientRoutes = require('./routes/clients');
const financeRoutes = require('./routes/financeRoutes');
const statisticsRoutes = require('./routes/statistics');
const devisRoutes = require('./routes/devisRoutes');
const factureRoutes = require('./routes/factureRoutes');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
try {
  connectDB();
  console.log('✅ Database connected successfully');
  startSalaryScheduler();
} catch (err) {
  console.error('❌ Database connection failed:', err);
  process.exit(1);
}

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'file://'], // Allow file protocol for Electron
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/devis', devisRoutes);
app.use('/api/factures', factureRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running successfully', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  closeDB();
  process.exit(0);
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`✅ Production server running on port ${PORT}`);
});

module.exports = app;