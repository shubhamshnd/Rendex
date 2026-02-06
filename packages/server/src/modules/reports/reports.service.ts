import { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { CreateReportInput, UpdateReportInput } from "./reports.schema.js";

export async function listReports() {
  return prisma.report.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      version: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getReport(id: string) {
  return prisma.report.findUnique({
    where: { id },
    include: { queries: { include: { dataSource: true } } },
  });
}

export async function createReport(input: CreateReportInput) {
  return prisma.report.create({
    data: {
      name: input.name,
      description: input.description,
      layout: input.layout as unknown as Prisma.InputJsonValue,
      parameters: input.parameters as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function updateReport(id: string, input: UpdateReportInput) {
  const data: Prisma.ReportUpdateInput = { version: { increment: 1 } };
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.layout !== undefined) data.layout = input.layout as unknown as Prisma.InputJsonValue;
  if (input.parameters !== undefined) data.parameters = input.parameters as unknown as Prisma.InputJsonValue;
  return prisma.report.update({ where: { id }, data });
}

export async function deleteReport(id: string) {
  return prisma.report.delete({ where: { id } });
}
