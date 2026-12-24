const { prisma } = require('../../config/database');
const { logAudit } = require('../../services/audit.service');

// Helper: Custom error with HTTP status code
const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// 1. POST /api/v1/branches — Nayi branch create karna
const createBranch = async (data, actorUserId, ipAddress) => {
  // Check 1: branch_code duplicate toh nahi hai?
  const existingCode = await prisma.branches.findUnique({
    where: { branch_code: data.branch_code },
  });
  if (existingCode) {
    throw createError('Branch code already exists', 409);
  }

  // Check 2: agar IFSC bheja hai, toh duplicate toh nahi hai?
  if (data.ifsc) {
    const existingIfsc = await prisma.branches.findUnique({
      where: { ifsc: data.ifsc },
    });
    if (existingIfsc) {
      throw createError('IFSC code already exists', 409);
    }
  }

  // Save in DB
  const branch = await prisma.branches.create({
    data: {
      branch_code: data.branch_code,
      branch_name: data.branch_name,
      ifsc: data.ifsc || null,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      phone: data.phone || null,
      email: data.email || null,
      status: 'ACTIVE',
    },
  });

  // Audit log record karna
  await logAudit({
    actor_user_id: actorUserId,
    action: 'BRANCH_CREATED',
    entity_type: 'branches',
    entity_id: branch.id,
    new_values: branch,
    ip_address: ipAddress,
  });

  return branch;
};

// 2. GET /api/v1/branches — Saari branches ki list (optional filters ke saath)
const getAllBranches = async (query = {}) => {
  const where = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      { branch_code: { contains: query.search, mode: 'insensitive' } },
      { branch_name: { contains: query.search, mode: 'insensitive' } },
      { city: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  return prisma.branches.findMany({
    where,
    orderBy: { created_at: 'desc' },
    include: {
      _count: {
        select: {
          banking_outlets: true,
          employees: true,
        },
      },
    },
  });
};

// 3. GET /api/v1/branches/:id — Ek branch ki full detail
const getBranchById = async (id) => {
  const branch = await prisma.branches.findUnique({
    where: { id },
    include: {
      banking_outlets: true,
      _count: {
        select: { employees: true },
      },
    },
  });

  if (!branch) {
    throw createError('Branch not found', 404);
  }

  return branch;
};

// 4. PATCH /api/v1/branches/:id — Branch details update karna
const updateBranch = async (id, data, actorUserId, ipAddress) => {
  const existing = await prisma.branches.findUnique({ where: { id } });
  if (!existing) {
    throw createError('Branch not found', 404);
  }

  // Agar naya IFSC bheja hai aur purane se alag hai, toh duplicate check karo
  if (data.ifsc && data.ifsc !== existing.ifsc) {
    const duplicateIfsc = await prisma.branches.findUnique({
      where: { ifsc: data.ifsc },
    });
    if (duplicateIfsc) {
      throw createError('IFSC code already exists', 409);
    }
  }

  const updated = await prisma.branches.update({
    where: { id },
    data,
  });

  await logAudit({
    actor_user_id: actorUserId,
    action: 'BRANCH_UPDATED',
    entity_type: 'branches',
    entity_id: id,
    old_values: existing,
    new_values: updated,
    ip_address: ipAddress,
  });

  return updated;
};

// 5. PATCH /api/v1/branches/:id/status — ACTIVE / INACTIVE toggle (No hard delete!)
const updateBranchStatus = async (id, status, actorUserId, ipAddress) => {
  const existing = await prisma.branches.findUnique({ where: { id } });
  if (!existing) {
    throw createError('Branch not found', 404);
  }

  const updated = await prisma.branches.update({
    where: { id },
    data: { status },
  });

  await logAudit({
    actor_user_id: actorUserId,
    action: 'BRANCH_STATUS_CHANGED',
    entity_type: 'branches',
    entity_id: id,
    old_values: { status: existing.status },
    new_values: { status: updated.status },
    ip_address: ipAddress,
  });

  return updated;
};

module.exports = {
  createBranch,
  getAllBranches,
  getBranchById,
  updateBranch,
  updateBranchStatus,
};