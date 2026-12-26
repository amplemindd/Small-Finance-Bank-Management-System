const { z } = require('zod');

const createEmployeeSchema = z.object({
  body: z.object({
    user_id: z.string().uuid('Valid user_id is required'),
    branch_id: z.string().uuid('Valid branch_id is required'),
    department_id: z.string().uuid('Valid department_id is required'),
    employee_code: z.string().trim().min(2).max(40),
    first_name: z.string().trim().min(1).max(100),
    last_name: z.string().trim().min(1).max(100),
    designation: z.string().trim().min(2).max(100),
    joining_date: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: 'Valid joining_date is required (YYYY-MM-DD)',
    }),
    reporting_manager_id: z.string().uuid().optional().nullable(),
    status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE', 'TERMINATED']).optional(),
  }),
});

const updateEmployeeSchema = z.object({
  params: z.object({
    id: z.string().uuid('Valid employee ID is required'),
  }),
  body: z.object({
    branch_id: z.string().uuid().optional(),
    department_id: z.string().uuid().optional(),
    first_name: z.string().trim().min(1).max(100).optional(),
    last_name: z.string().trim().min(1).max(100).optional(),
    designation: z.string().trim().min(2).max(100).optional(),
    reporting_manager_id: z.string().uuid().optional().nullable(),
  }),
});

const updateEmployeeStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Valid employee ID is required'),
  }),
  body: z.object({
    status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE', 'TERMINATED']),
  }),
});

const assignBranchAccessSchema = z.object({
  params: z.object({
    id: z.string().uuid('Valid employee ID is required'),
  }),
  body: z.object({
    branch_id: z.string().uuid('Valid branch_id is required'),
  }),
});

module.exports = {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  assignBranchAccessSchema,
};