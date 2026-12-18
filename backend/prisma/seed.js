const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/password');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding SFBMS Phase 1 Roles & Permissions...');

  // 1. Granular Permissions (Document Section 7 ke APIs ke mutabik)
  const permissionsData = [
    // Users & Roles
    { permission_code: 'USER_VIEW', permission_name: 'View Users', module_name: 'users' },
    { permission_code: 'USER_CREATE', permission_name: 'Create User', module_name: 'users' },
    { permission_code: 'USER_UPDATE', permission_name: 'Update User / Status', module_name: 'users' },
    { permission_code: 'ROLE_MANAGE', permission_name: 'Manage Roles & Permissions', module_name: 'roles' },
    // Branches & Outlets
    { permission_code: 'BRANCH_VIEW', permission_name: 'View Branches', module_name: 'branches' },
    { permission_code: 'BRANCH_MANAGE', permission_name: 'Create/Update Branches', module_name: 'branches' },
    { permission_code: 'OUTLET_MANAGE', permission_name: 'Manage Banking Outlets', module_name: 'outlets' },
    // Employees & Departments
    { permission_code: 'EMPLOYEE_VIEW', permission_name: 'View Employees', module_name: 'employees' },
    { permission_code: 'EMPLOYEE_MANAGE', permission_name: 'Create/Update Employees', module_name: 'employees' },
    { permission_code: 'DEPARTMENT_MANAGE', permission_name: 'Manage Departments', module_name: 'departments' },
    // Audit, Approvals & System Config
    { permission_code: 'AUDIT_VIEW', permission_name: 'View Audit Logs', module_name: 'audit' },
    { permission_code: 'APPROVAL_VIEW', permission_name: 'View Approvals', module_name: 'approvals' },
    { permission_code: 'APPROVAL_DECIDE', permission_name: 'Approve/Reject Requests', module_name: 'approvals' },
    { permission_code: 'SYSTEM_CONFIG_MANAGE', permission_name: 'Manage System Parameters', module_name: 'system-config' },
  ];

  for (const p of permissionsData) {
    await prisma.permissions.upsert({
      where: { permission_code: p.permission_code },
      update: {},
      create: p,
    });
  }

  // 2. Document ke Exact 6 Initial Roles
  const rolesData = [
    { role_code: 'SUPER_ADMIN', role_name: 'Super Admin', description: 'Overall system administration', is_system_role: true },
    { role_code: 'OPERATIONS_ADMIN', role_name: 'Operations Admin', description: 'Branch and employee administration', is_system_role: true },
    { role_code: 'BRANCH_MANAGER', role_name: 'Branch Manager', description: 'Management of assigned branch', is_system_role: true },
    { role_code: 'HR_ADMIN', role_name: 'HR Admin', description: 'Employee and department management', is_system_role: true },
    { role_code: 'IT_ADMIN', role_name: 'IT Admin', description: 'Technical system administration', is_system_role: true },
    { role_code: 'INTERNAL_AUDITOR', role_name: 'Internal Auditor', description: 'Read-only access to audit records', is_system_role: true },
  ];

  for (const r of rolesData) {
    await prisma.roles.upsert({
      where: { role_code: r.role_code },
      update: {},
      create: r,
    });
  }

  // 3. Role -> Permission Mapping
  const allPerms = await prisma.permissions.findMany();
  const permMap = Object.fromEntries(allPerms.map((p) => [p.permission_code, p.id]));
  const allRoles = await prisma.roles.findMany();
  const roleMap = Object.fromEntries(allRoles.map((r) => [r.role_code, r.id]));

  const rolePermMapping = {
    SUPER_ADMIN: permissionsData.map((p) => p.permission_code), // Sab kuch
    OPERATIONS_ADMIN: ['BRANCH_VIEW', 'BRANCH_MANAGE', 'OUTLET_MANAGE', 'EMPLOYEE_VIEW', 'EMPLOYEE_MANAGE', 'APPROVAL_VIEW'],
    BRANCH_MANAGER: ['BRANCH_VIEW', 'OUTLET_MANAGE', 'EMPLOYEE_VIEW', 'APPROVAL_VIEW', 'APPROVAL_DECIDE'],
    HR_ADMIN: ['EMPLOYEE_VIEW', 'EMPLOYEE_MANAGE', 'DEPARTMENT_MANAGE', 'BRANCH_VIEW'],
    IT_ADMIN: ['USER_VIEW', 'USER_CREATE', 'USER_UPDATE', 'ROLE_MANAGE', 'SYSTEM_CONFIG_MANAGE'],
    INTERNAL_AUDITOR: ['AUDIT_VIEW', 'BRANCH_VIEW', 'EMPLOYEE_VIEW', 'APPROVAL_VIEW'], // Read-only
  };

  for (const [roleCode, permCodes] of Object.entries(rolePermMapping)) {
    for (const permCode of permCodes) {
      await prisma.role_permissions.upsert({
        where: {
          role_id_permission_id: {
            role_id: roleMap[roleCode],
            permission_id: permMap[permCode],
          },
        },
        update: {},
        create: {
          role_id: roleMap[roleCode],
          permission_id: permMap[permCode],
        },
      });
    }
  }

  // 4. Default SUPER_ADMIN User
// 4. Default SUPER_ADMIN User
  const adminPasswordHash = await hashPassword('Admin@123');
  const adminUser = await prisma.users.upsert({
    where: { username: 'superadmin' },
    update: {
      email: 'admin@sfbms.in',
      password_hash: adminPasswordHash,
      status: 'ACTIVE',
    },
    create: {
      username: 'superadmin',
      email: 'admin@sfbms.in',
      phone: '9999999999',
      password_hash: adminPasswordHash,
      status: 'ACTIVE',
    },
  });

  await prisma.user_roles.upsert({
    where: { user_id_role_id: { user_id: adminUser.id, role_id: roleMap['SUPER_ADMIN'] } },
    update: {},
    create: { user_id: adminUser.id, role_id: roleMap['SUPER_ADMIN'] },
  });

  console.log('✅ SFBMS Phase 1 Seed complete! Login: admin@sfbms.in / Admin@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });