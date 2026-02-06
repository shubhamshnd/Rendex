import { FastifyPluginAsync } from "fastify";

// Export routes are handled via the /api/reports/:id/run endpoint
// with format parameter. This plugin is a placeholder for any
// future standalone export endpoints.
export const exportRoutes: FastifyPluginAsync = async (_app) => {
  // Reserved for future use (e.g., re-export a cached report)
};
