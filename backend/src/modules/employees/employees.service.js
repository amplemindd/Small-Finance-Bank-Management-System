const { prisma } = require('../../config/database');


const employeeInclude = {
  users: {
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
    },
  },
  branches: {
    select: {
      id: true,
      branch_code: true,
      branch_name: true,
      city: true,
    },
  },
  departments: {
    select: {
      id: true,
      department_code: true,
      department_name: true,
    },
  },
};

const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const createEmployee = async (data, assignedBy) => {
  // Check duplicates
  const existingCode = await prisma.employees.findUnique({
    where: { employee_code: data.employee_code },
  });
  if (existingCode) throw createError(409, 'Employee code already exists');

  const existingUserLink = await prisma.employees.findUnique({
    where: { user_id: data.user_id },
  });
  if (existingUserLink) throw createError(409, 'This user is already linked to an employee');

  // Verify foreign keys
  const [user, branch, department] = await Promise.all([
    prisma.users.findUnique({ where: { id: data.user_id } }),
    prisma.branches.findUnique({ where: { id: data.branch_id } }),
    prisma.departments.findUnique({ where: { id: data.department_id } }),
  ]);

  if (!user) throw createError(404, 'User not found');
  if (!branch) throw createError(404, 'Branch not found');
  if (!department) throw createError(404, 'Department not found');

  if (data.reporting_manager_id) {
    const manager = await prisma.employees.findUnique({
      where: { id: data.reporting_manager_id },
    });
    if (!manager) throw createError(404, 'Reporting manager not found');
  }

  // Create employee + primary branch access atomically
  return prisma.$transaction(async (tx) => {
    const employee = await tx.employees.create({
      data: {
        user_id: data.user_id,
        branch_id: data.branch_id,
        department_id: data.department_id,
        employee_code: data.employee_code,
        first_name: data.first_name,
        last_name: data.last_name,
        designation: data.designation,
        joining_date: new Date(data.joining_date),
        reporting_manager_id: data.reporting_manager_id || null,
        status: data.status || 'ACTIVE',
      },
      include: employeeInclude,
    });

    await tx.user_branch_access.upsert({
      where: {
        user_id_branch_id: {
          user_id: data.user_id,
          branch_id: data.branch_id,
        },
      },
      update: {},
      create: {
        user_id: data.user_id,
        branch_id: data.branch_id,
        assigned_by: assignedBy || null,
      },
    });

    return employee;
  });
};

const listEmployees = async ({ branch_id, department_id, status, search, page = 1, limit = 20 }) => {
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (branch_id) where.branch_id = branch_id;
  if (department_id) where.department_id = department_id;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { employee_code: { contains: search, mode: 'insensitive' } },
      { first_name: { contains: search, mode: 'insensitive' } },
      { last_name: { contains: search, mode: 'insensitive' } },
      { designation: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.employees.findMany({
      where,
      include: employeeInclude,
      skip,
      take: Number(limit),
      orderBy: { created_at: 'desc' },
    }),
    prisma.employees.count({ where }),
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

const getEmployeeById = async (id) => {
  const employee = await prisma.employees.findUnique({
    where: { id },
    include: employeeInclude,
  });
  if (!employee) throw createError(404, 'Employee not found');
  return employee;
};

const updateEmployee = async (id, data) => {
  await getEmployeeById(id);

  if (data.branch_id) {
    const branch = await prisma.branches.findUnique({ where: { id: data.branch_id } });
    if (!branch) throw createError(404, 'Branch not found');
  }
  if (data.department_id) {
    const department = await prisma.departments.findUnique({ where: { id: data.department_id } });
    if (!department) throw createError(404, 'Department not found');
  }
  if (data.reporting_manager_id) {
    if (data.reporting_manager_id === id) {
      throw createError(400, 'Employee cannot be their own reporting manager');
    }
    const manager = await prisma.employees.findUnique({ where: { id: data.reporting_manager_id } });
    if (!manager) throw createError(404, 'Reporting manager not found');
  }

  return prisma.employees.update({
    where: { id },
    data,
    include: employeeInclude,
  });
};

const updateEmployeeStatus = async (id, status) => {
  const employee = await getEmployeeById(id);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.employees.update({
      where: { id },
      data: { status },
      include: employeeInclude,
    });

    // If terminated/inactive, revoke active sessions & deactivate user login
    if (status === 'TERMINATED' || status === 'INACTIVE') {
      await tx.users.update({
        where: { id: employee.user_id },
        data: { status: 'INACTIVE' },
      });
      await tx.auth_sessions.updateMany({
        where: { user_id: employee.user_id, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }

    return updated;
  });
};

const assignBranchAccess = async (id, branch_id, assignedBy) => {
  const employee = await getEmployeeById(id);
  const branch = await prisma.branches.findUnique({ where: { id: branch_id } });
  if (!branch) throw createError(404, 'Branch not found');

  return prisma.user_branch_access.upsert({
    where: {
      user_id_branch_id: {
        user_id: employee.user_id,
        branch_id,
      },
    },
    update: { assigned_by: assignedBy || null },
    create: {
      user_id: employee.user_id,
      branch_id,
      assigned_by: assignedBy || null,
    },
  });
};

module.exports = {
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  assignBranchAccess,
};