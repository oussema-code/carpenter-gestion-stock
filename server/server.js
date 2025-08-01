const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const stockRoutes = require('./routes/stock');
const employeeRoutes = require('./routes/employees');
const clientRoutes = require('./routes/clients');
const financeRoutes = require('./routes/financeRoutes'); // Not './routes/finance'
const statisticsRoutes = require('./routes/statistics');
const devisRoutes = require('./routes/devisRoutes'); // New import
const factureRoutes = require('./routes/factureRoutes'); // New import

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/finance', financeRoutes); // Registered correctly
app.use('/api/statistics', statisticsRoutes);
app.use('/api/devis', devisRoutes); // New route
app.use('/api/factures', factureRoutes); // New route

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

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
