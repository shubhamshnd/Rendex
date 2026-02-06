import { z } from "zod";

export const connectionSchema = z.object({
  host: z.string().optional(),
  port: z.number().optional(),
  database: z.string(),
  user: z.string().optional(),
  password: z.string().optional(),
  filename: z.string().optional(), // for SQLite
});

export const createDataSourceSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["postgres", "mysql", "sqlite"]),
  connection: connectionSchema,
});

export const updateDataSourceSchema = createDataSourceSchema.partial();

export type CreateDataSourceInput = z.infer<typeof createDataSourceSchema>;
export type UpdateDataSourceInput = z.infer<typeof updateDataSourceSchema>;
