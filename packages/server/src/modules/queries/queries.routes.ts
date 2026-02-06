import { FastifyPluginAsync } from "fastify";
import {
  createQuerySchema,
  updateQuerySchema,
  CreateQueryInput,
  UpdateQueryInput,
} from "./queries.schema.js";
import * as service from "./queries.service.js";

export const queriesRoutes: FastifyPluginAsync = async (app) => {
  // List (optionally filter by reportId)
  app.get<{ Querystring: { reportId?: string } }>("/", async (req) => {
    return service.listQueries(req.query.reportId);
  });

  // Get by ID
  app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
    const query = await service.getQuery(req.params.id);
    if (!query) return reply.status(404).send({ error: "Query not found" });
    return query;
  });

  // Create
  app.post<{ Body: CreateQueryInput }>("/", async (req, reply) => {
    const parsed = createQuerySchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const query = await service.createQuery(parsed.data);
      return reply.status(201).send(query);
    } catch {
      return reply.status(400).send({ error: "Invalid report or data source ID" });
    }
  });

  // Update
  app.put<{ Params: { id: string }; Body: UpdateQueryInput }>("/:id", async (req, reply) => {
    const parsed = updateQuerySchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      return await service.updateQuery(req.params.id, parsed.data);
    } catch {
      return reply.status(404).send({ error: "Query not found" });
    }
  });

  // Delete
  app.delete<{ Params: { id: string } }>("/:id", async (req, reply) => {
    try {
      await service.deleteQuery(req.params.id);
      return reply.status(204).send();
    } catch {
      return reply.status(404).send({ error: "Query not found" });
    }
  });
};
