import Fastify from "fastify";
import cors from "@fastify/cors";
import { datasourcesRoutes } from "./modules/datasources/datasources.routes.js";
import { reportsRoutes } from "./modules/reports/reports.routes.js";
import { queriesRoutes } from "./modules/queries/queries.routes.js";
import { exportRoutes } from "./modules/export/export.routes.js";

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });

  // Health check
  app.get("/api/health", async () => ({ status: "ok" }));

  // Module routes
  app.register(datasourcesRoutes, { prefix: "/api/datasources" });
  app.register(reportsRoutes, { prefix: "/api/reports" });
  app.register(queriesRoutes, { prefix: "/api/queries" });
  app.register(exportRoutes, { prefix: "/api/export" });

  return app;
}
