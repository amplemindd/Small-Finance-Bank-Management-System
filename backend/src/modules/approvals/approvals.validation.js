const { z } = require('zod');

const createApprovalSchema = z.object({
  body: z.object({
    entity_type: z.string().min(1, 'entity_type is required'),
    entity_id: z.string().min(1, 'entity_id is required'),
    action: z.string().min(1, 'action is required'),
    request_data: z.record(z.any()).refine((val) => Object.keys(val).length > 0, {
      message: 'request_data must be a non-empty object',
    }),
  }),
});

const listApprovalsSchema = z.object({
  query: z.object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
    entity_type: z.string().min(1).optional(),
    requested_by: z.string().uuid().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});

const approvalIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid approval request ID'),
  }),
});

const decisionSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid approval request ID'),
  }),
  body: z.object({
    decision_reason: z.string().min(3, 'Decision reason must be at least 3 characters').max(500).optional(),
  }),
});

const rejectSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid approval request ID'),
  }),
  body: z.object({
    decision_reason: z.string().min(3, 'Rejection reason is required (min 3 characters)').max(500),
  }),
});

module.exports = {
  createApprovalSchema,
  listApprovalsSchema,
  approvalIdSchema,
  decisionSchema,
  rejectSchema,
};