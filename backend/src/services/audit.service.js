const { prisma } = require('../config/database');

async function logAudit({
  actor_user_id = null,
  action,
  entity_type,
  entity_id = null,
  old_values = null,
  new_values = null,
  ip_address = null,
}) {
  try {
    await prisma.audit_logs.create({
      data: {
        actor_user_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values,
        ip_address,
      },
    });
  } catch (error) {
    // Audit logging fail hone se main API crash nahi honi chahiye
    console.error('⚠️ Audit log failed:', error.message);
  }
}

module.exports = { logAudit };