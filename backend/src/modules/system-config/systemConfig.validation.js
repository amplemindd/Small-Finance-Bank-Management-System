const { z } = require('zod');

const createParameterSchema = z.object({
  body: z.object({
    parameter_key: z.string().min(2, 'parameter_key is required').max(100),
    parameter_value: z.any().refine((val) => val !== undefined && val !== null, {
      message: 'parameter_value is required',
    }),
    description: z.string().max(500).optional(),
    effective_from: z.string().datetime().optional(),
    effective_to: z.string().datetime().nullable().optional(),
    is_active: z.boolean().optional(),
  }),
});

const updateParameterSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid system parameter ID'),
  }),
  body: z
    .object({
      parameter_value: z.any().optional(),
      description: z.string().max(500).optional(),
      effective_from: z.string().datetime().optional(),
      effective_to: z.string().datetime().nullable().optional(),
      is_active: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

const listParametersSchema = z.object({
  query: z.object({
    parameter_key: z.string().min(1).optional(),
    is_active: z.enum(['true', 'false']).optional(),
  }),
});

module.exports = {
  createParameterSchema,
  updateParameterSchema,
  listParametersSchema,
};