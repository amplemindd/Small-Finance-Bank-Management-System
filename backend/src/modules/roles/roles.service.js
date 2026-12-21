const { prisma } = require("../../config/database");
const { logAudit } = require("../../services/audit.service");

const roleModel = prisma.roles || prisma.role;
const permissionModel = prisma.permissions || prisma.permission;
const rolePermissionModel = prisma.role_permissions || prisma.rolePermission;

const getAllRoles = async () => {
  return roleModel.findMany({
    include: {
      role_permissions: {
        include: {
          permissions: {
            select: {
              id: true,
              permission_code: true,
              module_name: true,
              description: true,
            },
          },
        },
      },
    },
    orderBy: { role_code: "asc" },
  });
};

const createRole = async (data, actorUserId, ipAddress) => {
  const roleCode = data.role_code.trim().toUpperCase();
  const existing = await roleModel.findUnique({
    where: { role_code: roleCode },
  });

  if (existing) {
    const err = new Error("Role code already exists");
    err.statusCode = 409;
    throw err;
  }

  const role = await roleModel.create({
    data: {
      role_code: roleCode,
      role_name: data.role_name.trim(),
      description: data.description || null,
      is_system_role: false,
      status: "ACTIVE",
    },
  });

  await logAudit({
    actorUserId,
    action: "ROLE_CREATED",
    entityType: "ROLE",
    entityId: role.id,
    newValues: {
      role_code: role.role_code,
      role_name: role.role_name,
      status: role.status,
    },
    ipAddress,
  });

  return role;
};

const updateRole = async (roleId, data, actorUserId, ipAddress) => {
  const role = await roleModel.findUnique({ where: { id: roleId } });
  if (!role) {
    const err = new Error("Role not found");
    err.statusCode = 404;
    throw err;
  }

  if (role.is_system_role && data.status && data.status !== "ACTIVE") {
    const err = new Error("System role cannot be deactivated");
    err.statusCode = 400;
    throw err;
  }

  const updated = await roleModel.update({
    where: { id: roleId },
    data: {
      ...(data.role_name && { role_name: data.role_name.trim() }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.status && { status: data.status }),
    },
  });

  await logAudit({
    actorUserId,
    action: "ROLE_UPDATED",
    entityType: "ROLE",
    entityId: roleId,
    oldValues: {
      role_name: role.role_name,
      description: role.description,
      status: role.status,
    },
    newValues: {
      role_name: updated.role_name,
      description: updated.description,
      status: updated.status,
    },
    ipAddress,
  });

  return updated;
};

const assignPermissionsToRole = async (
  roleId,
  permissionIds,
  actorUserId,
  ipAddress
) => {
  const uniquePermIds = [...new Set(permissionIds)];

  const role = await roleModel.findUnique({
    where: { id: roleId },
    include: {
      role_permissions: {
        include: { permissions: { select: { permission_code: true } } },
      },
    },
  });

  if (!role) {
    const err = new Error("Role not found");
    err.statusCode = 404;
    throw err;
  }

  if (uniquePermIds.length > 0) {
    const foundPerms = await permissionModel.findMany({
      where: { id: { in: uniquePermIds } },
      select: { id: true, permission_code: true },
    });

    if (foundPerms.length !== uniquePermIds.length) {
      const err = new Error("One or more permission IDs are invalid");
      err.statusCode = 400;
      throw err;
    }

    await prisma.$transaction([
      rolePermissionModel.deleteMany({ where: { role_id: roleId } }),
      rolePermissionModel.createMany({
        data: uniquePermIds.map((permId) => ({
          role_id: roleId,
          permission_id: permId,
        })),
      }),
    ]);

    await logAudit({
      actorUserId,
      action: "ROLE_PERMISSIONS_UPDATED",
      entityType: "ROLE",
      entityId: roleId,
      oldValues: {
        permissions: role.role_permissions.map(
          (rp) => rp.permissions.permission_code
        ),
      },
      newValues: { permissions: foundPerms.map((p) => p.permission_code) },
      ipAddress,
    });
  } else {
    await rolePermissionModel.deleteMany({ where: { role_id: roleId } });

    await logAudit({
      actorUserId,
      action: "ROLE_PERMISSIONS_CLEARED",
      entityType: "ROLE",
      entityId: roleId,
      oldValues: {
        permissions: role.role_permissions.map(
          (rp) => rp.permissions.permission_code
        ),
      },
      newValues: { permissions: [] },
      ipAddress,
    });
  }

  return roleModel.findUnique({
    where: { id: roleId },
    include: {
      role_permissions: {
        include: { permissions: true },
      },
    },
  });
};

module.exports = {
  getAllRoles,
  createRole,
  updateRole,
  assignPermissionsToRole,
};