const { z } = require('zod');

// 1. POST /api/v1/branches — Nayi branch banate waqt validation
const createBranchSchema = z.object({
  body: z.object({
    branch_code: z.string().trim().min(2).max(30),
    branch_name: z.string().trim().min(2).max(150),
    ifsc: z
      .string()
      .trim()
      .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format (e.g. BANK0000001)')
      .optional()
      .nullable(),
    address: z.string().trim().min(5),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits'),
    phone: z.string().trim().min(7).max(20).optional().nullable(),
    email: z.string().trim().email('Invalid email address').optional().nullable(),
  }),
});

// 2. PATCH /api/v1/branches/:id — Branch update karte waqt validation
const updateBranchSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid branch ID'),
  }),
  body: z.object({
    branch_name: z.string().trim().min(2).max(150).optional(),
    ifsc: z
      .string()
      .trim()
      .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format (e.g. BANK0000001)')
      .optional()
      .nullable(),
    address: z.string().trim().min(5).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits').optional(),
    phone: z.string().trim().min(7).max(20).optional().nullable(),
    email: z.string().trim().email('Invalid email address').optional().nullable(),
  }),
});

// 3. PATCH /api/v1/branches/:id/status — ACTIVE / INACTIVE toggle
const updateBranchStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid branch ID'),
  }),
  body: z.object({
    status: z.enum(['ACTIVE', 'INACTIVE']),
  }),
});

module.exports = {
  createBranchSchema,
  updateBranchSchema,
  updateBranchStatusSchema,
};