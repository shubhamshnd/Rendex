import { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { CreateDataSourceInput, UpdateDataSourceInput } from "./datasources.schema.js";
import knex, { Knex } from "knex";

// Connection pool cache: dataSourceId -> Knex instance
const knexPool = new Map<string, Knex>();

export function getKnexForDataSource(dsId: string, dsType: string, connection: Record<string, unknown>): Knex {
  if (knexPool.has(dsId)) {
    return knexPool.get(dsId)!;
  }

  const clientMap: Record<string, string> = {
    postgres: "pg",
    mysql: "mysql2",
    sqlite: "better-sqlite3",
  };

  const knexConfig: Knex.Config = {
    client: clientMap[dsType],
    connection: dsType === "sqlite"
      ? { filename: connection.filename as string }
      : {
          host: connection.host as string,
          port: connection.port as number,
          database: connection.database as string,
          user: connection.user as string,
          password: connection.password as string,
        },
    pool: { min: 0, max: 5 },
  };

  const instance = knex(knexConfig);
  knexPool.set(dsId, instance);
  return instance;
}

export function clearKnexPool(dsId: string) {
  const instance = knexPool.get(dsId);
  if (instance) {
    instance.destroy();
    knexPool.delete(dsId);
  }
}

export async function listDataSources() {
  return prisma.dataSource.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getDataSource(id: string) {
  return prisma.dataSource.findUnique({ where: { id } });
}

export async function createDataSource(input: CreateDataSourceInput) {
  return prisma.dataSource.create({
    data: {
      name: input.name,
      type: input.type,
      connection: input.connection as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function updateDataSource(id: string, input: UpdateDataSourceInput) {
  clearKnexPool(id);
  const data: Prisma.DataSourceUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.type !== undefined) data.type = input.type;
  if (input.connection !== undefined) data.connection = input.connection as unknown as Prisma.InputJsonValue;
  return prisma.dataSource.update({ where: { id }, data });
}

export async function deleteDataSource(id: string) {
  clearKnexPool(id);
  return prisma.dataSource.delete({ where: { id } });
}

export async function testConnection(id: string) {
  const ds = await prisma.dataSource.findUnique({ where: { id } });
  if (!ds) throw new Error("Data source not found");

  const connection = ds.connection as Record<string, unknown>;
  const instance = getKnexForDataSource(ds.id, ds.type, connection);

  try {
    await instance.raw("SELECT 1");
    return { success: true, message: "Connection successful" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { success: false, message };
  }
}
