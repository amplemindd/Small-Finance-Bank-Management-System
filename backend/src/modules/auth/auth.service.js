const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { prisma } = require('../../config/database');
const { hashPassword, comparePassword } = require('../../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../config/jwt');
const { logAudit } = require('../../services/audit.service');

const RESET_SECRET = process.env.JWT_RESET_SECRET || process.env.JWT_ACCESS_SECRET;

// Helper: SHA-256 hash for storing/matching refresh tokens securely
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Helper: Load user along with roles, permissions, and assigned branches
async function getUserWithAccess(whereClause) {
  return prisma.users.findFirst({
    where: whereClause,
    include: {
      user_roles: {
        include: {
          roles: {
            include: {
              role_permissions: {
                include: { permissions: true },
              },
            },
          },
        },
      },
      user_branch_access: true,
    },
  });
}

// Helper: Flatten nested Prisma relations into clean arrays for JWT & response
function extractAccessData(user) {
  const roles = [...new Set(user.user_roles.map((ur) => ur.roles.role_code))];
  const permissions = [
    ...new Set(
      user.user_roles.flatMap((ur) =>
        ur.roles.role_permissions.map((rp) => rp.permissions.permission_code)
      )
    ),
  ];
  const branchIds = user.user_branch_access.map((b) => b.branch_id);
  return { roles, permissions, branchIds };
}

// 1. Register (Internal Admin Only - requires USER_MANAGE permission)
async function register({ username, email, phone, password, actorUserId, ip_address }) {
  if (!username || !email || !password) {
    const err = new Error('username, email, and password are required');
    err.statusCode = 400;
    throw err;
  }

  const existing = await prisma.users.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existing) {
    const err = new Error('Username or email already exists');
    err.statusCode = 400;
    throw err;
  }

  const password_hash = await hashPassword(password);

  const user = await prisma.users.create({
    data: {
      username,
      email,
      phone: phone || null,
      password_hash,
      status: 'ACTIVE',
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
    actor_user_id: actorUserId || user.id,
    action: 'USER_REGISTERED',
    entity_type: 'users',
    entity_id: user.id,
    new_values: { username, email },
    ip_address,
  });

  return user;
}

// 2. Login
async function login({ identifier, password, ip_address, device_info }) {
  if (!identifier || !password) {
    const err = new Error('identifier (email/username) and password are required');
    err.statusCode = 400;
    throw err;
  }

  const user = await getUserWithAccess({
    OR: [{ email: identifier }, { username: identifier }],
  });

  if (!user) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  if (user.status !== 'ACTIVE') {
    const err = new Error(`Account is ${user.status}. Please contact administrator.`);
    err.statusCode = 403;
    throw err;
  }

  const isMatch = await comparePassword(password, user.password_hash);
  if (!isMatch) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const { roles, permissions, branchIds } = extractAccessData(user);

  const accessToken = generateAccessToken({
    userId: user.id,
    username: user.username,
    roles,
    permissions,
    branchIds,
  });

  const refreshToken = generateRefreshToken({ userId: user.id });

  await prisma.auth_sessions.create({
    data: {
      user_id: user.id,
      refresh_token_hash: hashToken(refreshToken),
      ip_address: ip_address || null,
      device_info: device_info || null,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  await logAudit({
    actor_user_id: user.id,
    action: 'LOGIN_SUCCESS',
    entity_type: 'auth_sessions',
    entity_id: user.id,
    ip_address,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      roles,
      permissions,
      branchIds,
    },
  };
}

// 3. Refresh Access Token
async function refreshAccessToken({ refreshToken }) {
  if (!refreshToken) {
    const err = new Error('refreshToken is required');
    err.statusCode = 400;
    throw err;
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (e) {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const session = await prisma.auth_sessions.findFirst({
    where: {
      user_id: payload.userId,
      refresh_token_hash: hashToken(refreshToken),
      revoked_at: null,
    },
  });

  if (!session) {
    const err = new Error('Session revoked or not found');
    err.statusCode = 401;
    throw err;
  }

  const user = await getUserWithAccess({ id: payload.userId });
  if (!user || user.status !== 'ACTIVE') {
    const err = new Error('User account is inactive or not found');
    err.statusCode = 403;
    throw err;
  }

  const { roles, permissions, branchIds } = extractAccessData(user);

  const accessToken = generateAccessToken({
    userId: user.id,
    username: user.username,
    roles,
    permissions,
    branchIds,
  });

  return { accessToken };
}

// 4. Logout (Current Device)
async function logout({ userId, refreshToken, ip_address }) {
  if (refreshToken) {
    await prisma.auth_sessions.updateMany({
      where: {
        user_id: userId,
        refresh_token_hash: hashToken(refreshToken),
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  await logAudit({
    actor_user_id: userId,
    action: 'LOGOUT',
    entity_type: 'auth_sessions',
    entity_id: userId,
    ip_address,
  });

  return { message: 'Logged out successfully' };
}

// 5. Logout All Devices
async function logoutAll({ userId, ip_address }) {
  await prisma.auth_sessions.updateMany({
    where: {
      user_id: userId,
      revoked_at: null,
    },
    data: {
      revoked_at: new Date(),
    },
  });

  await logAudit({
    actor_user_id: userId,
    action: 'LOGOUT_ALL_DEVICES',
    entity_type: 'auth_sessions',
    entity_id: userId,
    ip_address,
  });

  return { message: 'Logged out from all devices successfully' };
}

// 6. Get Current User Profile (/me)
async function getMe(userId) {
  const user = await getUserWithAccess({ id: userId });
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const { roles, permissions, branchIds } = extractAccessData(user);

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    status: user.status,
    roles,
    permissions,
    branchIds,
  };
}

// 7. Change Password (Logged-in User)
async function changePassword({ userId, oldPassword, newPassword, ip_address }) {
  if (!oldPassword || !newPassword) {
    const err = new Error('oldPassword and newPassword are required');
    err.statusCode = 400;
    throw err;
  }

  const user = await prisma.users.findUnique({ where: { id: userId } });
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const isMatch = await comparePassword(oldPassword, user.password_hash);
  if (!isMatch) {
    const err = new Error('Old password is incorrect');
    err.statusCode = 400;
    throw err;
  }

  const password_hash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.users.update({
      where: { id: userId },
      data: { password_hash },
    }),
    prisma.auth_sessions.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    }),
  ]);

  await logAudit({
    actor_user_id: userId,
    action: 'PASSWORD_CHANGED',
    entity_type: 'users',
    entity_id: userId,
    ip_address,
  });

  return { message: 'Password changed successfully. Please login again.' };
}

// 8. Forgot Password (Generates 15-min reset token)
async function forgotPassword({ email, ip_address }) {
  if (!email) {
    const err = new Error('email is required');
    err.statusCode = 400;
    throw err;
  }

  const user = await prisma.users.findUnique({ where: { email } });
  if (!user) {
    return { message: 'If this email exists, a password reset link has been sent.' };
  }

  const resetToken = jwt.sign(
    { userId: user.id, purpose: 'PASSWORD_RESET' },
    RESET_SECRET,
    { expiresIn: '15m' }
  );

  await logAudit({
    actor_user_id: user.id,
    action: 'FORGOT_PASSWORD_REQUESTED',
    entity_type: 'users',
    entity_id: user.id,
    ip_address,
  });

  return {
    message: 'Password reset token generated successfully',
    resetToken,
  };
}

// 9. Reset Password
async function resetPassword({ resetToken, newPassword, ip_address }) {
  if (!resetToken || !newPassword) {
    const err = new Error('resetToken and newPassword are required');
    err.statusCode = 400;
    throw err;
  }

  let payload;
  try {
    payload = jwt.verify(resetToken, RESET_SECRET);
  } catch (e) {
    const err = new Error('Invalid or expired reset token');
    err.statusCode = 401;
    throw err;
  }

  if (payload.purpose !== 'PASSWORD_RESET') {
    const err = new Error('Invalid token purpose');
    err.statusCode = 400;
    throw err;
  }

  const password_hash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.users.update({
      where: { id: payload.userId },
      data: { password_hash },
    }),
    prisma.auth_sessions.updateMany({
      where: {
        user_id: payload.userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    }),
  ]);

  await logAudit({
    actor_user_id: payload.userId,
    action: 'PASSWORD_RESET_COMPLETED',
    entity_type: 'users',
    entity_id: payload.userId,
    ip_address,
  });

  return { message: 'Password reset successful. Please login with your new password.' };
}

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  logoutAll,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
};