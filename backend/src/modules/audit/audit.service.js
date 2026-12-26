const { prisma } = require('../../config/database');

const auditInclude = {
  users: {
    select: {
      id: true,
      username: true,
      email: true,
    },
  },
};

const createAuditLog = async ({
  actor_user_id = null,
  action,
  entity_type,
  entity_id = null,
  old_values = null,
  new_values = null,
  ip_address = null,
}) => {
  return prisma.audit_logs.create({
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
};

const listAuditLogs = async ({
  actor_user_id,
  entity_type,
  entity_id,
  action,
  from_date,
  to_date,
  page = 1,
  limit = 20,
}) => {
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (actor_user_id) where.actor_user_id = actor_user_id;
  if (entity_type) where.entity_type = { contains: entity_type, mode: 'insensitive' };
  if (entity_id) where.entity_id = entity_id;
  if (action) where.action = { contains: action, mode: 'insensitive' };

  if (from_date || to_date) {
    where.created_at = {};
    if (from_date) where.created_at.gte = new Date(from_date);
    if (to_date) where.created_at.lte = new Date(to_date);
  }

  const [items, total] = await Promise.all([
    prisma.audit_logs.findMany({
      where,
      include: auditInclude,
      skip,
      take: Number(limit),
      orderBy: { created_at: 'desc' },
    }),
    prisma.audit_logs.count({ where }),
  ]);

  return {
    items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
    },
  };
};

const getAuditLogById = async (id) => {
  const log = await prisma.audit_logs.findUnique({
    where: { id },
    include: auditInclude,
  });

  if (!log) {
    const err = new Error('Audit log not found');
    err.statusCode = 404;
    throw err;
  }

  return log;
};

module.exports = {
  createAuditLog,
  listAuditLogs,
  getAuditLogById,
};