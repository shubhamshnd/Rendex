import { z } from "zod";
import { getKnexForDataSource } from "../modules/datasources/datasources.service.js";

interface QueryDef {
  name: string;
  sql: string;
  parameters: Record<string, unknown>;
  dataSource: {
    id: string;
    type: string;
    connection: unknown;
  };
}

interface ParameterDef {
  type: string;
  required: boolean;
  default?: unknown;
}

/**
 * Dynamically build a Zod schema from the report's parameter definitions
 * and validate the provided runtime parameters against it.
 */
export function validateParameters(
  parameterDefs: Record<string, ParameterDef>,
  runtimeParams: Record<string, unknown>
): Record<string, unknown> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const [key, def] of Object.entries(parameterDefs)) {
    let fieldSchema: z.ZodTypeAny;
    switch (def.type) {
      case "date":
        fieldSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/,
          `Parameter "${key}" must be a date in YYYY-MM-DD format`);
        break;
      case "number":
        fieldSchema = z.coerce.number();
        break;
      case "boolean":
        fieldSchema = z.coerce.boolean();
        break;
      default:
        fieldSchema = z.string();
    }

    if (!def.required) {
      fieldSchema = fieldSchema.optional();
      if (def.default !== undefined) {
        fieldSchema = fieldSchema.default(def.default);
      }
    }

    shape[key] = fieldSchema;
  }

  const schema = z.object(shape);
  const result = schema.parse(runtimeParams);
  return result as Record<string, unknown>;
}

/**
 * Execute all queries for a report, binding validated parameters safely.
 * Returns a map of { queryName: rows[] }.
 */
export async function executeQueries(
  queries: QueryDef[],
  validatedParams: Record<string, unknown>
): Promise<Record<string, Record<string, unknown>[]>> {
  const results = await Promise.all(
    queries.map(async (query) => {
      const connection = query.dataSource.connection as Record<string, unknown>;
      const knexInstance = getKnexForDataSource(
        query.dataSource.id,
        query.dataSource.type,
        connection
      );

      // Replace :paramName with Knex bindings
      // Convert named params (:ParamName) to ? placeholders
      const bindings: unknown[] = [];
      const processedSql = query.sql.replace(/:(\w+)/g, (_match, paramName: string) => {
        bindings.push(validatedParams[paramName] ?? null);
        return "?";
      });

      const result = await knexInstance.raw(processedSql, bindings);

      // Normalize result format across different DB drivers
      let rows: Record<string, unknown>[];
      if (Array.isArray(result)) {
        // SQLite / MySQL returns array directly
        rows = result;
      } else if (result.rows) {
        // PostgreSQL returns { rows: [...] }
        rows = result.rows;
      } else {
        rows = [];
      }

      return { name: query.name, rows };
    })
  );

  const dataMap: Record<string, Record<string, unknown>[]> = {};
  for (const r of results) {
    dataMap[r.name] = r.rows;
  }
  return dataMap;
}
