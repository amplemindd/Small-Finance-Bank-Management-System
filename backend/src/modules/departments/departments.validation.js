const { z } = require('zod');

const createDepartmentSchema = z.object({
  body: z.object({
    department_code: z.string().trim().min(2).max(30),
    department_name: z.string().trim().min(2).max(100),
    description: z.string().trim().optional().nullable(),
  }),
});

module.exports = { createDepartmentSchema };