import { z } from "zod";

const positionSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().min(1),
  h: z.number().int().min(1),
});

const textElementSchema = z.object({
  id: z.string(),
  type: z.literal("text"),
  content: z.string(),
  style: z.object({
    fontSize: z.number().optional(),
    fontWeight: z.string().optional(),
    align: z.enum(["left", "center", "right"]).optional(),
    background: z.string().optional(),
  }).optional(),
  position: positionSchema,
});

const verticalTableSchema = z.object({
  id: z.string(),
  type: z.literal("table_vertical"),
  dataSource: z.string(),
  maxRows: z.number().int().optional(),
  rowHeight: z.number().optional(),
  columns: z.array(z.object({
    field: z.string(),
    label: z.string(),
    width: z.number(),
    align: z.enum(["left", "center", "right"]).optional(),
  })),
  position: positionSchema,
});

const horizontalTableSchema = z.object({
  id: z.string(),
  type: z.literal("table_horizontal"),
  dataSource: z.string(),
  maxColumns: z.number().int().optional(),
  labelColumn: z.object({
    width: z.number(),
    align: z.enum(["left", "center", "right"]).optional(),
  }).optional(),
  dataColumnWidth: z.number().optional(),
  rows: z.array(z.object({
    label: z.string(),
    field: z.string(),
    height: z.number().optional(),
  })),
  position: positionSchema,
});

const elementSchema = z.discriminatedUnion("type", [
  textElementSchema,
  verticalTableSchema,
  horizontalTableSchema,
]);

export const layoutSchema = z.object({
  page: z.object({
    size: z.string().default("A4"),
    orientation: z.enum(["portrait", "landscape"]).default("portrait"),
    margin: z.number().default(10),
  }),
  grid: z.object({
    columns: z.number().int().default(24),
    rowHeight: z.number().default(30),
  }),
  elements: z.array(elementSchema),
});

const parameterDefSchema = z.object({
  type: z.enum(["string", "number", "date", "boolean"]),
  required: z.boolean().default(false),
  default: z.unknown().optional(),
});

export const parametersSchema = z.record(z.string(), parameterDefSchema);

export const createReportSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  layout: layoutSchema,
  parameters: parametersSchema,
});

export const updateReportSchema = createReportSchema.partial();

export const runReportSchema = z.object({
  parameters: z.record(z.string(), z.unknown()).default({}),
  format: z.enum(["html", "pdf", "excel"]).default("html"),
});

export type LayoutJSON = z.infer<typeof layoutSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportInput = z.infer<typeof updateReportSchema>;
export type RunReportInput = z.infer<typeof runReportSchema>;
