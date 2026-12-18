const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const authenticate = require('../../middleware/authenticate');
const { authorizeRoles, authorizePermissions } = require('../../middleware/authorize');

// ── Public Authentication APIs ──
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// ── Admin-Only User Onboarding (No public self-signup) ──
router.post(
  '/register',    
  authenticate,
  authorizePermissions('USER_CREATE'),
  authController.register
);

// ── Authenticated User APIs ──
router.get('/me', authenticate, authController.me);
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.post('/change-password', authenticate, authController.changePassword);

// ── RBAC Test Routes (Demo / QA) ──
router.get(
  '/super-admin-only',
  authenticate,
  authorizeRoles('SUPER_ADMIN'),
  (req, res) => res.json({ success: true, message: 'Access granted: SUPER_ADMIN' })
);

router.get(
  '/branch-management',
  authenticate,
  authorizePermissions('BRANCH_MANAGE'),
  (req, res) => res.json({ success: true, message: 'Access granted: BRANCH_MANAGE permission' })
);

router.get(
  '/audit-logs-access',
  authenticate,
  authorizePermissions('AUDIT_VIEW'),
  (req, res) => res.json({ success: true, message: 'Access granted: Read-only Audit Logs' })
);

module.exports = router;