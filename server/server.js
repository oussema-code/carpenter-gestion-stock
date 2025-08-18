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
dotenv.config({ path: path.join(__dirname, '.env') });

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
  origin: ['http://localhost:5173', 'http://localhost:5000', 'http://127.0.0.1:5000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (the built React app)
const clientPath = path.join(__dirname, '../client/dist');
if (require('fs').existsSync(clientPath)) {
  app.use(express.static(clientPath));
  console.log('✅ Serving static files from:', clientPath);
}

// API Routes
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
  res.json({ 
    message: 'BAM Stock Management Server is running successfully', 
    timestamp: new Date(),
    version: '1.0.0'
  });
});

// Serve React app for all non-API routes (SPA routing)
app.get('*', (req, res) => {
  if (require('fs').existsSync(path.join(clientPath, 'index.html'))) {
    res.sendFile(path.join(clientPath, 'index.html'));
  } else {
    res.status(404).send('Application not found. Please ensure the client is built.');
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Start server
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log('🚀 ========================================');
  console.log('   BAM Stock Management Server Started');
  console.log('🚀 ========================================');
  console.log('');
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('');
  console.log('📱 Open your browser and go to:');
  console.log(`   http://localhost:${PORT}`);
  console.log('');
  console.log('⏹️  Press Ctrl+C to stop the server');
  console.log('');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n⏹️  Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    closeDB();
    console.log('✅ Database connection closed');
    console.log('👋 Goodbye!');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n⏹️  Received SIGTERM, shutting down gracefully...');
  server.close(() => {
    closeDB();
    process.exit(0);
  });
});
