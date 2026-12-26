const express = require('express');
const router = express.Router();

const authenticate = require('../../middleware/authenticate');
const validate = require('../../middleware/validate');
const auditController = require('./audit.controller');
const { listAuditLogsSchema, auditIdSchema } = require('./audit.validation');

router.use(authenticate);

router.get('/', validate(listAuditLogsSchema), auditController.listAuditLogs);
router.get('/:id', validate(auditIdSchema), auditController.getAuditLogById);

module.exports = router;