const { prisma } = require('../../config/database');

const listDepartments = async () => {
  return prisma.departments.findMany({
    orderBy: { created_at: 'desc' },
  });
};

const createDepartment = async (data) => {
  const existingCode = await prisma.departments.findUnique({
    where: { department_code: data.department_code },
  });
  if (existingCode) {
    const err = new Error('Department code already exists');
    err.statusCode = 409;
    throw err;
  }

  const existingName = await prisma.departments.findUnique({
    where: { department_name: data.department_name },
  });
  if (existingName) {
    const err = new Error('Department name already exists');
    err.statusCode = 409;
    throw err;
  }

  return prisma.departments.create({
    data: {
      department_code: data.department_code,
      department_name: data.department_name,
      description: data.description || null,
    },
  });
};

module.exports = {
  listDepartments,
  createDepartment,
};