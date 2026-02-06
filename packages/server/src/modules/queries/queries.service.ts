import { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { CreateQueryInput, UpdateQueryInput } from "./queries.schema.js";

export async function listQueries(reportId?: string) {
  return prisma.query.findMany({
    where: reportId ? { reportId } : undefined,
    include: { dataSource: true },
  });
}

export async function getQuery(id: string) {
  return prisma.query.findUnique({
    where: { id },
    include: { dataSource: true },
  });
}

export async function createQuery(input: CreateQueryInput) {
  return prisma.query.create({
    data: {
      name: input.name,
      sql: input.sql,
      parameters: input.parameters as unknown as Prisma.InputJsonValue,
      report: { connect: { id: input.reportId } },
      dataSource: { connect: { id: input.dataSourceId } },
    },
  });
}

export async function updateQuery(id: string, input: UpdateQueryInput) {
  const data: Prisma.QueryUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.sql !== undefined) data.sql = input.sql;
  if (input.parameters !== undefined) data.parameters = input.parameters as unknown as Prisma.InputJsonValue;
  if (input.reportId !== undefined) data.report = { connect: { id: input.reportId } };
  if (input.dataSourceId !== undefined) data.dataSource = { connect: { id: input.dataSourceId } };
  return prisma.query.update({ where: { id }, data });
}

export async function deleteQuery(id: string) {
  return prisma.query.delete({ where: { id } });
}
