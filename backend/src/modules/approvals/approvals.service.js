const { prisma } = require('../../config/database');
const { createAuditLog } = require('../audit/audit.service');

const approvalInclude = {
  users_approval_requests_requested_byTousers: {
    select: {
      id: true,
      username: true,
      email: true,
    },
  },
  users_approval_requests_approved_byTousers: {
    select: {
      id: true,
      username: true,
      email: true,
    },
  },
};

const createApprovalRequest = async ({
  entity_type,
  entity_id,
  action,
  request_data,
  requested_by,
  ip_address = null,
}) => {
  const approval = await prisma.approval_requests.create({
    data: {
      entity_type,
      entity_id,
      action,
      request_data,
      requested_by,
      status: 'PENDING',
    },
    include: approvalInclude,
  });

  await createAuditLog({
    actor_user_id: requested_by,
    action: 'APPROVAL_REQUESTED',
    entity_type: 'approval_requests',
    entity_id: approval.id,
    new_values: { entity_type, entity_id, action, status: 'PENDING' },
    ip_address,
  });

  return approval;
};

const listApprovals = async ({
  status,
  entity_type,
  requested_by,
  page = 1,
  limit = 20,
}) => {
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (status) where.status = status;
  if (entity_type) where.entity_type = { contains: entity_type, mode: 'insensitive' };
  if (requested_by) where.requested_by = requested_by;

  const [items, total] = await Promise.all([
    prisma.approval_requests.findMany({
      where,
      include: approvalInclude,
      skip,
      take: Number(limit),
      orderBy: { requested_at: 'desc' },
    }),
    prisma.approval_requests.count({ where }),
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

const getApprovalById = async (id) => {
  const approval = await prisma.approval_requests.findUnique({
    where: { id },
    include: approvalInclude,
  });

  if (!approval) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  return approval;
};

const decideApproval = async ({ id, reviewer_id, status, decision_reason, ip_address = null }) => {
  const existing = await prisma.approval_requests.findUnique({
    where: { id },
  });

  if (!existing) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  if (existing.status !== 'PENDING') {
    const err = new Error(`Approval request is already ${existing.status}`);
    err.statusCode = 400;
    throw err;
  }

  // Maker-Checker Rule: requester cannot approve/reject their own request
  if (existing.requested_by === reviewer_id) {
    const err = new Error('Maker-Checker violation: You cannot review your own approval request');
    err.statusCode = 403;
    throw err;
  }

  const updated = await prisma.approval_requests.update({
    where: { id },
    data: {
      status,
      approved_by: reviewer_id,
      decision_reason: decision_reason || null,
      decided_at: new Date(),
    },
    include: approvalInclude,
  });

  await createAuditLog({
    actor_user_id: reviewer_id,
    action: status === 'APPROVED' ? 'APPROVAL_APPROVED' : 'APPROVAL_REJECTED',
    entity_type: 'approval_requests',
    entity_id: id,
    old_values: { status: existing.status },
    new_values: { status, decision_reason: decision_reason || null },
    ip_address,
  });

  return updated;
};

module.exports = {
  createApprovalRequest,
  listApprovals,
  getApprovalById,
  decideApproval,
};