const { prisma } = require('../../config/database');
const { logAudit } = require('../../services/audit.service');

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// 1. POST /api/v1/outlets — Naya outlet create karna
const createOutlet = async (data, actorUserId, ipAddress) => {
  // Check 1: Parent branch exist karta hai aur ACTIVE hai?
  const parentBranch = await prisma.branches.findUnique({
    where: { id: data.branch_id },
  });
  if (!parentBranch) {
    throw createError('Parent branch not found', 404);
  }
  if (parentBranch.status !== 'ACTIVE') {
    throw createError('Cannot link outlet to an inactive branch', 400);
  }

  // Check 2: outlet_code duplicate toh nahi hai?
  const existingCode = await prisma.banking_outlets.findUnique({
    where: { outlet_code: data.outlet_code },
  });
  if (existingCode) {
    throw createError('Outlet code already exists', 409);
  }

  const outlet = await prisma.banking_outlets.create({
    data: {
      branch_id: data.branch_id,
      outlet_code: data.outlet_code,
      outlet_name: data.outlet_name,
      outlet_type: data.outlet_type,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      rural_class: data.rural_class || null,
      status: 'ACTIVE',
    },
  });

  await logAudit({
    actor_user_id: actorUserId,
    action: 'OUTLET_CREATED',
    entity_type: 'banking_outlets',
    entity_id: outlet.id,
    new_values: outlet,
    ip_address: ipAddress,
  });

  return outlet;
};

// 2. GET /api/v1/outlets — Saare outlets ki list (filters ke saath)
const getAllOutlets = async (query = {}) => {
  const where = {};

  if (query.branch_id) where.branch_id = query.branch_id;
  if (query.status) where.status = query.status;
  if (query.outlet_type) where.outlet_type = query.outlet_type;

  return prisma.banking_outlets.findMany({
    where,
    include: {
      branches: {
        select: {
          id: true,
          branch_code: true,
          branch_name: true,
          city: true,
        },
      },
    },
  });
};

// 3. GET /api/v1/outlets/:id — Ek outlet ki detail
const getOutletById = async (id) => {
  const outlet = await prisma.banking_outlets.findUnique({
    where: { id },
    include: {
      branches: {
        select: {
          id: true,
          branch_code: true,
          branch_name: true,
          city: true,
          state: true,
        },
      },
    },
  });

  if (!outlet) {
    throw createError('Outlet not found', 404);
  }

  return outlet;
};

// 4. PATCH /api/v1/outlets/:id — Outlet update karna
const updateOutlet = async (id, data, actorUserId, ipAddress) => {
  const existing = await prisma.banking_outlets.findUnique({ where: { id } });
  if (!existing) {
    throw createError('Outlet not found', 404);
  }

  // Agar branch_id change kar rahe hain, toh naya parent branch bhi verify karo
  if (data.branch_id && data.branch_id !== existing.branch_id) {
    const newParent = await prisma.branches.findUnique({
      where: { id: data.branch_id },
    });
    if (!newParent) {
      throw createError('New parent branch not found', 404);
    }
    if (newParent.status !== 'ACTIVE') {
      throw createError('Cannot move outlet to an inactive branch', 400);
    }
  }

  const updated = await prisma.banking_outlets.update({
    where: { id },
    data,
  });

  await logAudit({
    actor_user_id: actorUserId,
    action: 'OUTLET_UPDATED',
    entity_type: 'banking_outlets',
    entity_id: id,
    old_values: existing,
    new_values: updated,
    ip_address: ipAddress,
  });

  return updated;
};

module.exports = {
  createOutlet,
  getAllOutlets,
  getOutletById,
  updateOutlet,
};