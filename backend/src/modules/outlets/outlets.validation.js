const { z } = require('zod');

// 1. POST /api/v1/outlets — Naya outlet create karte waqt validation
const createOutletSchema = z.object({
  body: z.object({
    branch_id: z.string().uuid('Invalid parent branch ID'),
    outlet_code: z.string().trim().min(2).max(30),
    outlet_name: z.string().trim().min(2).max(150),
    outlet_type: z.string().trim().min(2).max(50), // Prisma enum ke exact values se match karega
    address: z.string().trim().min(5),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits'),
    rural_class: z.string().trim().max(30).optional().nullable(),
  }),
});

// 2. PATCH /api/v1/outlets/:id — Outlet update karte waqt validation
const updateOutletSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid outlet ID'),
  }),
  body: z.object({
    branch_id: z.string().uuid('Invalid parent branch ID').optional(),
    outlet_name: z.string().trim().min(2).max(150).optional(),
    outlet_type: z.string().trim().min(2).max(50).optional(),
    address: z.string().trim().min(5).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits').optional(),
    rural_class: z.string().trim().max(30).optional().nullable(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  }),
});

module.exports = {
  createOutletSchema,
  updateOutletSchema,
};