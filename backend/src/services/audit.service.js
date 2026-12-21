const { prisma } = require('../config/database');

async function logAudit(params = {}) {
  try {
    const actor_user_id = params.actor_user_id ?? params.actorUserId ?? null;
    const action = params.action;
    const entity_type = params.entity_type ?? params.entityType ?? 'SYSTEM';
    const entity_id = params.entity_id ?? params.entityId ?? null;
    const old_values = params.old_values ?? params.oldValues ?? null;
    const new_values = params.new_values ?? params.newValues ?? null;
    const ip_address = params.ip_address ?? params.ipAddress ?? null;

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
    console.error('⚠️ Audit log failed:', error.message);
  }
}

module.exports = { logAudit };