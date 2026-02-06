import { z } from "zod";

export const createQuerySchema = z.object({
  name: z.string().min(1),
  reportId: z.string().uuid(),
  dataSourceId: z.string().uuid(),
  sql: z.string().min(1),
  parameters: z.record(z.string(), z.unknown()).default({}),
});

export const updateQuerySchema = createQuerySchema.partial();

export type CreateQueryInput = z.infer<typeof createQuerySchema>;
export type UpdateQueryInput = z.infer<typeof updateQuerySchema>;
