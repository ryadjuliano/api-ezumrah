const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;
const API_VERSION = process.env.API_VERSION || 'v1';

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const userOrderRoutes = require('./routes/userOrders');
const transactionRoutes = require('./routes/transactions');
const paymentRoutes = require('./routes/payment');
const callbackRoutes = require('./routes/callback');
const identityRoutes = require('./routes/identity');
const serviceRoutes = require('./routes/services');
const mutawwifRoutes = require('./routes/mutawwif');
const serviceUploadRoutes = require('./routes/serviceUploads');
const userRoutes = require('./routes/users');

app.use(`/api/${API_VERSION}/auth`, authRoutes);
app.use(`/api/${API_VERSION}/orders`, orderRoutes); // Admin routes
app.use(`/api/${API_VERSION}/user/orders`, userOrderRoutes); // User routes
app.use(`/api/${API_VERSION}/transactions`, transactionRoutes);
app.use(`/api/${API_VERSION}/payment`, paymentRoutes);
app.use(`/api/${API_VERSION}/callback`, callbackRoutes);
app.use(`/api/${API_VERSION}/identity`, identityRoutes);
app.use(`/api/${API_VERSION}/services`, serviceRoutes);
app.use(`/api/${API_VERSION}/mutawwif`, mutawwifRoutes);
app.use(`/api/${API_VERSION}/service-uploads`, serviceUploadRoutes);
app.use(`/api/${API_VERSION}/users`, userRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📡 API endpoint: http://localhost:${PORT}/api/${API_VERSION}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;

