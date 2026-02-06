const BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Data Sources
export const dataSources = {
  list: () => request<DataSource[]>("/datasources"),
  get: (id: string) => request<DataSource>(`/datasources/${id}`),
  create: (data: CreateDataSource) => request<DataSource>("/datasources", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CreateDataSource>) => request<DataSource>(`/datasources/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/datasources/${id}`, { method: "DELETE" }),
  test: (id: string) => request<{ success: boolean; message: string }>(`/datasources/${id}/test`, { method: "POST" }),
};

// Reports
export const reports = {
  list: () => request<ReportSummary[]>("/reports"),
  get: (id: string) => request<Report>(`/reports/${id}`),
  create: (data: CreateReport) => request<Report>("/reports", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CreateReport>) => request<Report>(`/reports/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/reports/${id}`, { method: "DELETE" }),
  run: (id: string, params: RunReport) => request<RunReportResponse>(`/reports/${id}/run`, { method: "POST", body: JSON.stringify(params) }),
  runRaw: async (id: string, params: RunReport): Promise<Blob> => {
    const res = await fetch(`${BASE}/reports/${id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error("Export failed");
    return res.blob();
  },
};

// Queries
export const queries = {
  list: (reportId?: string) => request<Query[]>(`/queries${reportId ? `?reportId=${reportId}` : ""}`),
  get: (id: string) => request<Query>(`/queries/${id}`),
  create: (data: CreateQuery) => request<Query>("/queries", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CreateQuery>) => request<Query>(`/queries/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/queries/${id}`, { method: "DELETE" }),
};

// Types
export interface DataSource {
  id: string;
  name: string;
  type: "postgres" | "mysql" | "sqlite";
  connection: Record<string, unknown>;
  createdAt: string;
}
export interface CreateDataSource {
  name: string;
  type: "postgres" | "mysql" | "sqlite";
  connection: Record<string, unknown>;
}

export interface ReportSummary {
  id: string;
  name: string;
  description: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface Report extends ReportSummary {
  layout: LayoutJSON;
  parameters: Record<string, ParameterDef>;
  queries: Query[];
}
export interface CreateReport {
  name: string;
  description?: string;
  layout: LayoutJSON;
  parameters: Record<string, ParameterDef>;
}
export interface RunReport {
  parameters: Record<string, unknown>;
  format: "html" | "pdf" | "excel";
}
export interface RunReportResponse {
  reportId: string;
  generatedAt: string;
  html: string;
}

export interface Query {
  id: string;
  name: string;
  reportId: string;
  dataSourceId: string;
  sql: string;
  parameters: Record<string, unknown>;
  dataSource?: DataSource;
}
export interface CreateQuery {
  name: string;
  reportId: string;
  dataSourceId: string;
  sql: string;
  parameters: Record<string, unknown>;
}

export interface ParameterDef {
  type: "string" | "number" | "date" | "boolean";
  required: boolean;
  default?: unknown;
}

// Layout types
export interface Position {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextElement {
  id: string;
  type: "text";
  content: string;
  style?: {
    fontSize?: number;
    fontWeight?: string;
    align?: "left" | "center" | "right";
    background?: string;
  };
  position: Position;
}

export interface VerticalTableElement {
  id: string;
  type: "table_vertical";
  dataSource: string;
  maxRows?: number;
  rowHeight?: number;
  columns: Array<{
    field: string;
    label: string;
    width: number;
    align?: "left" | "center" | "right";
  }>;
  position: Position;
}

export interface HorizontalTableElement {
  id: string;
  type: "table_horizontal";
  dataSource: string;
  maxColumns?: number;
  labelColumn?: { width: number; align?: "left" | "center" | "right" };
  dataColumnWidth?: number;
  rows: Array<{
    label: string;
    field: string;
    height?: number;
  }>;
  position: Position;
}

export type ReportElement = TextElement | VerticalTableElement | HorizontalTableElement;

export interface LayoutJSON {
  page: {
    size: string;
    orientation: "portrait" | "landscape";
    margin: number;
  };
  grid: {
    columns: number;
    rowHeight: number;
  };
  elements: ReportElement[];
}
