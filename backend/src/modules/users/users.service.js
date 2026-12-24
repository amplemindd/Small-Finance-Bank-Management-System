const { prisma } = require("../../config/database");
const { hashPassword } = require("../../utils/password");
const { logAudit } = require("../../services/audit.service");

const userModel = prisma.users || prisma.user;
const roleModel = prisma.roles || prisma.role;
const userRoleModel = prisma.user_roles || prisma.userRole;
const authSessionModel = prisma.auth_sessions || prisma.authSession;

const getAllUsers = async () => {
  return userModel.findMany({
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
      last_login_at: true,
      created_at: true,
      user_roles: {
        include: {
          roles: {
            select: { id: true, role_code: true, role_name: true },
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });
};

const getUserById = async (userId) => {
  const user = await userModel.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
      last_login_at: true,
      created_at: true,
      updated_at: true,
      user_roles: {
        include: {
          roles: {
            select: { id: true, role_code: true, role_name: true },
          },
        },
      },
      user_branch_access: {
        include: {
          branches: {
            select: { id: true, branch_code: true, branch_name: true },
          },
        },
      },
    },
  });

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  return user;
};

const createUser = async (data, actorUserId, ipAddress) => {
  if (!data.username || !data.email || !data.password) {
    const err = new Error("username, email, and password are required");
    err.statusCode = 400;
    throw err;
  }

  const username = data.username.trim();
  const email = data.email.trim().toLowerCase();

  const existing = await userModel.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existing) {
    const err = new Error("Username or email already exists");
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await hashPassword(data.password);

  const user = await userModel.create({
    data: {
      username,
      email,
      phone: data.phone ? data.phone.trim() : null,
      password_hash: passwordHash,
      status: "ACTIVE",
    },
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
      created_at: true,
    },
  });

  await logAudit({
    actorUserId,
    action: "USER_CREATED",
    entityType: "USER",
    entityId: user.id,
    newValues: { username: user.username, email: user.email, status: user.status },
    ipAddress,
  });

  return user;
};

const updateUser = async (userId, data, actorUserId, ipAddress) => {
  const existing = await userModel.findUnique({ where: { id: userId } });
  if (!existing) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  let normalizedEmail;
  if (data.email !== undefined) {
    normalizedEmail = data.email.trim().toLowerCase();
    const emailTaken = await userModel.findFirst({
      where: { email: normalizedEmail, NOT: { id: userId } },
    });
    if (emailTaken) {
      const err = new Error("Email already in use by another user");
      err.statusCode = 409;
      throw err;
    }
  }

  const updated = await userModel.update({
    where: { id: userId },
    data: {
      ...(normalizedEmail && { email: normalizedEmail }),
      ...(data.phone !== undefined && { phone: data.phone ? data.phone.trim() : null }),
    },
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
      updated_at: true,
    },
  });

  await logAudit({
    actorUserId,
    action: "USER_UPDATED",
    entityType: "USER",
    entityId: userId,
    oldValues: { email: existing.email, phone: existing.phone },
    newValues: { email: updated.email, phone: updated.phone },
    ipAddress,
  });

  return updated;
};

const updateUserStatus = async (userId, status, actorUserId, ipAddress) => {
  const existing = await userModel.findUnique({ where: { id: userId } });
  if (!existing) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const updated = await userModel.update({
    where: { id: userId },
    data: { status },
    select: { id: true, username: true, email: true, status: true },
  });

  // Deactivate / suspend / lock hone par saare active refresh sessions revoke
  if (status !== "ACTIVE") {
    await authSessionModel.updateMany({
      where: { user_id: userId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  await logAudit({
    actorUserId,
    action: "USER_STATUS_UPDATED",
    entityType: "USER",
    entityId: userId,
    oldValues: { status: existing.status },
    newValues: { status: updated.status },
    ipAddress,
  });

  return updated;
};

const assignRolesToUser = async (userId, roleIds, actorUserId, ipAddress) => {
  const uniqueRoleIds = [...new Set(roleIds)];

  const user = await userModel.findUnique({
    where: { id: userId },
    include: {
      user_roles: {
        include: {
          roles: { select: { role_code: true } },
        },
      },
    },
  });

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const foundRoles = await roleModel.findMany({
    where: { id: { in: uniqueRoleIds }, status: "ACTIVE" },
    select: { id: true, role_code: true },
  });

  if (foundRoles.length !== uniqueRoleIds.length) {
    const err = new Error("One or more role IDs are invalid or inactive");
    err.statusCode = 400;
    throw err;
  }

  await prisma.$transaction([
    userRoleModel.deleteMany({ where: { user_id: userId } }),
    userRoleModel.createMany({
      data: uniqueRoleIds.map((roleId) => ({
        user_id: userId,
        role_id: roleId,
        assigned_by: actorUserId,
      })),
    }),
  ]);

  await logAudit({
    actorUserId,
    action: "USER_ROLES_ASSIGNED",
    entityType: "USER",
    entityId: userId,
    oldValues: { roles: user.user_roles.map((ur) => ur.roles.role_code) },
    newValues: { roles: foundRoles.map((r) => r.role_code) },
    ipAddress,
  });

  return getUserById(userId);
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  assignRolesToUser,
};