const { prisma } = require("../../config/database");

const getAllPermissions = async () => {
  const model = prisma.permissions || prisma.permission;

  if (!model) {
    throw new Error(
      `Model not found. Available Prisma models: ${Object.keys(prisma).filter(k => !k.startsWith('$') && !k.startsWith('_')).join(", ")}`
    );
  }

  return model.findMany({
    orderBy: [
      { module_name: "asc" },
      { permission_code: "asc" },
    ],
  });
};

module.exports = { getAllPermissions };