const { z } = require('zod');

const listAuditLogsSchema = z.object({
  query: z.object({
    actor_user_id: z.string().uuid().optional(),
    entity_type: z.string().min(1).optional(),
    entity_id: z.string().min(1).optional(),
    action: z.string().min(1).optional(),
    from_date: z.string().optional(),
    to_date: z.string().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});

const auditIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid audit log ID'),
  }),
});

module.exports = {
  listAuditLogsSchema,
  auditIdSchema,
};