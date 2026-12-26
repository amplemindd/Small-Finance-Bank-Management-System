const { prisma } = require('../../config/database');
const { createAuditLog } = require('../audit/audit.service');

const listParameters = async ({ parameter_key, is_active }) => {
  const where = {};

  if (parameter_key) {
    where.parameter_key = { contains: parameter_key, mode: 'insensitive' };
  }
  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  return prisma.system_parameters.findMany({
    where,
    orderBy: [{ parameter_key: 'asc' }, { effective_from: 'desc' }],
  });
};

const createParameter = async ({ data, user_id, ip_address = null }) => {
  const parameter = await prisma.system_parameters.create({
    data: {
      parameter_key: data.parameter_key,
      parameter_value: data.parameter_value,
      description: data.description || null,
      effective_from: data.effective_from ? new Date(data.effective_from) : new Date(),
      effective_to: data.effective_to ? new Date(data.effective_to) : null,
      is_active: data.is_active !== undefined ? data.is_active : true,
      updated_by: user_id,
    },
  });

  await createAuditLog({
    actor_user_id: user_id,
    action: 'SYSTEM_PARAMETER_CREATED',
    entity_type: 'system_parameters',
    entity_id: parameter.id,
    new_values: {
      parameter_key: parameter.parameter_key,
      parameter_value: parameter.parameter_value,
      is_active: parameter.is_active,
    },
    ip_address,
  });

  return parameter;
};

const updateParameter = async ({ id, data, user_id, ip_address = null }) => {
  const existing = await prisma.system_parameters.findUnique({ where: { id } });

  if (!existing) {
    const err = new Error('System parameter not found');
    err.statusCode = 404;
    throw err;
  }

  const updatePayload = { updated_by: user_id };
  if (data.parameter_value !== undefined) updatePayload.parameter_value = data.parameter_value;
  if (data.description !== undefined) updatePayload.description = data.description;
  if (data.effective_from !== undefined) updatePayload.effective_from = new Date(data.effective_from);
  if (data.effective_to !== undefined) {
    updatePayload.effective_to = data.effective_to ? new Date(data.effective_to) : null;
  }
  if (data.is_active !== undefined) updatePayload.is_active = data.is_active;

  const updated = await prisma.system_parameters.update({
    where: { id },
    data: updatePayload,
  });

  await createAuditLog({
    actor_user_id: user_id,
    action: 'SYSTEM_PARAMETER_UPDATED',
    entity_type: 'system_parameters',
    entity_id: id,
    old_values: {
      parameter_value: existing.parameter_value,
      is_active: existing.is_active,
    },
    new_values: {
      parameter_value: updated.parameter_value,
      is_active: updated.is_active,
    },
    ip_address,
  });

  return updated;
};

module.exports = {
  listParameters,
  createParameter,
  updateParameter,
};