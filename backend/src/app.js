const express = require('express');
const cors = require('cors');
const ApiResponse = require('./utils/apiResponse');

const authRoutes = require('./modules/auth/auth.routes');
const permissionsRoutes = require('./modules/permissions/permissions.routes');
const rolesRoutes = require('./modules/roles/roles.routes');
const usersRoutes = require('./modules/users/users.routes');
const branchRoutes = require('./modules/branches/branches.routes');
const outletRoutes = require('./modules/outlets/outlets.routes');
const employeeRoutes = require('./modules/employees/employees.routes');
const departmentRoutes = require('./modules/departments/departments.routes');
const auditRoutes = require('./modules/audit/audit.routes');
const approvalsRoutes = require('./modules/approvals/approvals.routes');
const systemConfigRoutes = require('./modules/system-config/systemConfig.routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root API Route
app.get('/', (req, res) => {
  return ApiResponse.success(
    res,
    { status: 'OK' },
    'Small Finance Bank API is running'
  );
});
// Health check
app.get('/health', (req, res) => {
  return ApiResponse.success(res, { status: 'OK' }, 'SFBMS API is running');
});

// Mount API Routes (404 Handler se HAMESHA upar)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/permissions', permissionsRoutes);
app.use('/api/v1/roles', rolesRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/branches', branchRoutes);
app.use('/api/v1/outlets', outletRoutes);
app.use('/api/v1/employees', employeeRoutes);  
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1/audit-logs', auditRoutes);
app.use('/api/v1/approvals', approvalsRoutes);
app.use('/api/v1/system-parameters', systemConfigRoutes);

// 404 Handler


app.use((req, res) => {
  return ApiResponse.error(res, `Route not found: ${req.originalUrl}`, 404);
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('âŒ Error:', err.message);
  const statusCode = err.statusCode || 500;
  return ApiResponse.error(res, err.message || 'Internal Server Error', statusCode);
});

module.exports = app;
