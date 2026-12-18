const express = require('express');
const cors = require('cors');
const authRoutes = require('./modules/auth/auth.routes');
const ApiResponse = require('./utils/apiResponse');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  return ApiResponse.success(res, { status: 'OK' }, 'SFBMS API is running');
});

// Mount Auth Routes
app.use('/api/v1/auth', authRoutes);

// 404 Handler
app.use((req, res) => {
  return ApiResponse.error(res, `Route not found: ${req.originalUrl}`, 404);
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  const statusCode = err.statusCode || 500;
  return ApiResponse.error(res, err.message || 'Internal Server Error', statusCode);
});

module.exports = app;