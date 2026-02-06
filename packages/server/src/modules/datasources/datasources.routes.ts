import { FastifyPluginAsync } from "fastify";
import {
  createDataSourceSchema,
  updateDataSourceSchema,
  CreateDataSourceInput,
  UpdateDataSourceInput,
} from "./datasources.schema.js";
import * as service from "./datasources.service.js";

export const datasourcesRoutes: FastifyPluginAsync = async (app) => {
  // List all
  app.get("/", async () => {
    return service.listDataSources();
  });

  // Get by ID
  app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
    const ds = await service.getDataSource(req.params.id);
    if (!ds) return reply.status(404).send({ error: "Data source not found" });
    return ds;
  });

  // Create
  app.post<{ Body: CreateDataSourceInput }>("/", async (req, reply) => {
    const parsed = createDataSourceSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    const ds = await service.createDataSource(parsed.data);
    return reply.status(201).send(ds);
  });

  // Update
  app.put<{ Params: { id: string }; Body: UpdateDataSourceInput }>("/:id", async (req, reply) => {
    const parsed = updateDataSourceSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      return await service.updateDataSource(req.params.id, parsed.data);
    } catch {
      return reply.status(404).send({ error: "Data source not found" });
    }
  });

  // Delete
  app.delete<{ Params: { id: string } }>("/:id", async (req, reply) => {
    try {
      await service.deleteDataSource(req.params.id);
      return reply.status(204).send();
    } catch {
      return reply.status(404).send({ error: "Data source not found" });
    }
  });

  // Test connection
  app.post<{ Params: { id: string } }>("/:id/test", async (req, reply) => {
    try {
      const result = await service.testConnection(req.params.id);
      return result;
    } catch {
      return reply.status(404).send({ error: "Data source not found" });
    }
  });
};
