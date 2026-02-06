import { FastifyPluginAsync } from "fastify";
import {
  createReportSchema,
  updateReportSchema,
  runReportSchema,
  CreateReportInput,
  UpdateReportInput,
  RunReportInput,
} from "./reports.schema.js";
import * as service from "./reports.service.js";
import { executeReport } from "../../engine/renderer.js";
import { renderPdf } from "../export/pdf.service.js";
import { renderExcel } from "../export/excel.service.js";

export const reportsRoutes: FastifyPluginAsync = async (app) => {
  // List
  app.get("/", async () => {
    return service.listReports();
  });

  // Get by ID
  app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
    const report = await service.getReport(req.params.id);
    if (!report) return reply.status(404).send({ error: "Report not found" });
    return report;
  });

  // Create
  app.post<{ Body: CreateReportInput }>("/", async (req, reply) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    const report = await service.createReport(parsed.data);
    return reply.status(201).send(report);
  });

  // Update
  app.put<{ Params: { id: string }; Body: UpdateReportInput }>("/:id", async (req, reply) => {
    const parsed = updateReportSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      return await service.updateReport(req.params.id, parsed.data);
    } catch {
      return reply.status(404).send({ error: "Report not found" });
    }
  });

  // Delete
  app.delete<{ Params: { id: string } }>("/:id", async (req, reply) => {
    try {
      await service.deleteReport(req.params.id);
      return reply.status(204).send();
    } catch {
      return reply.status(404).send({ error: "Report not found" });
    }
  });

  // Run report
  app.post<{ Params: { id: string }; Body: RunReportInput }>("/:id/run", async (req, reply) => {
    const parsed = runReportSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const report = await service.getReport(req.params.id);
    if (!report) return reply.status(404).send({ error: "Report not found" });

    try {
      const html = await executeReport(report, parsed.data.parameters);

      if (parsed.data.format === "pdf") {
        const pdfBuffer = await renderPdf(html, report.layout as Record<string, unknown>);
        return reply
          .header("Content-Type", "application/pdf")
          .header("Content-Disposition", `attachment; filename="${report.name}.pdf"`)
          .send(pdfBuffer);
      }

      if (parsed.data.format === "excel") {
        const excelBuffer = await renderExcel(html);
        return reply
          .header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
          .header("Content-Disposition", `attachment; filename="${report.name}.xlsx"`)
          .send(excelBuffer);
      }

      // Default: HTML
      return {
        reportId: report.id,
        generatedAt: new Date().toISOString(),
        html,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Report execution failed";
      return reply.status(500).send({ error: message });
    }
  });
};
