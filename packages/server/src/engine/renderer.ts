import Handlebars from "handlebars";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { validateParameters, executeQueries } from "./executor.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatesDir = join(__dirname, "templates");

// Load and compile templates
const reportTemplate = Handlebars.compile(
  readFileSync(join(templatesDir, "report.hbs"), "utf-8")
);
const textTemplate = Handlebars.compile(
  readFileSync(join(templatesDir, "text.hbs"), "utf-8")
);
const verticalTableTemplate = Handlebars.compile(
  readFileSync(join(templatesDir, "table-vertical.hbs"), "utf-8")
);
const horizontalTableTemplate = Handlebars.compile(
  readFileSync(join(templatesDir, "table-horizontal.hbs"), "utf-8")
);

// Register Handlebars helpers
Handlebars.registerHelper("lookup", (obj: Record<string, unknown>, key: string) => {
  if (obj == null || key == null) return "";
  return obj[key] ?? "";
});

// Page size to pixel width mapping (at 96 DPI)
const PAGE_WIDTHS: Record<string, { portrait: number; landscape: number }> = {
  A4: { portrait: 794, landscape: 1123 },
  A3: { portrait: 1123, landscape: 1587 },
  Letter: { portrait: 816, landscape: 1056 },
};

function getPageWidthPx(size: string, orientation: string): number {
  const dims = PAGE_WIDTHS[size] || PAGE_WIDTHS.A4;
  return orientation === "landscape" ? dims.landscape : dims.portrait;
}

function cssGridPosition(pos: { x: number; y: number; w: number; h: number }) {
  return {
    gridColumn: `${pos.x + 1} / span ${pos.w}`,
    gridRow: `${pos.y + 1} / span ${pos.h}`,
  };
}

function alignToJustify(align?: string): string {
  switch (align) {
    case "center": return "center";
    case "right": return "flex-end";
    default: return "flex-start";
  }
}

interface ReportWithQueries {
  id: string;
  layout: unknown;
  parameters: unknown;
  queries: Array<{
    name: string;
    sql: string;
    parameters: unknown;
    dataSource: {
      id: string;
      type: string;
      connection: unknown;
    };
  }>;
}

/**
 * Main entry point: execute a report and return rendered HTML.
 */
export async function executeReport(
  report: ReportWithQueries,
  runtimeParams: Record<string, unknown>
): Promise<string> {
  const layout = report.layout as {
    page: { size: string; orientation: string; margin: number };
    grid: { columns: number; rowHeight: number };
    elements: Array<Record<string, unknown>>;
  };
  const parameterDefs = report.parameters as Record<string, { type: string; required: boolean; default?: unknown }>;

  // 1. Validate parameters
  const validatedParams = validateParameters(parameterDefs, runtimeParams);

  // 2. Execute queries
  const queryDefs = report.queries.map((q) => ({
    name: q.name,
    sql: q.sql,
    parameters: q.parameters as Record<string, unknown>,
    dataSource: {
      id: q.dataSource.id,
      type: q.dataSource.type,
      connection: q.dataSource.connection,
    },
  }));
  const datasets = await executeQueries(queryDefs, validatedParams);

  // 3. Render each element
  const elementsHtml = layout.elements
    .map((el) => renderElement(el, datasets, layout.grid.rowHeight))
    .join("\n");

  // 4. Render full page
  const pageWidthPx = getPageWidthPx(layout.page.size, layout.page.orientation);
  const html = reportTemplate({
    page: layout.page,
    grid: layout.grid,
    pageWidthPx,
    elementsHtml,
  });

  return html;
}

function renderElement(
  el: Record<string, unknown>,
  datasets: Record<string, Record<string, unknown>[]>,
  defaultRowHeight: number
): string {
  const position = el.position as { x: number; y: number; w: number; h: number };
  const gridPos = cssGridPosition(position);

  switch (el.type) {
    case "text": {
      const style = (el.style || {}) as Record<string, unknown>;
      return textTemplate({
        ...gridPos,
        content: el.content,
        style: {
          fontSize: style.fontSize || 14,
          fontWeight: style.fontWeight || "normal",
          background: style.background || "transparent",
        },
        justifyContent: alignToJustify(style.align as string),
      });
    }

    case "table_vertical": {
      const dataSourceName = el.dataSource as string;
      const allRows = datasets[dataSourceName] || [];
      const maxRows = (el.maxRows as number) || allRows.length;
      const rows = allRows.slice(0, maxRows);
      const columns = el.columns as Array<{ field: string; label: string; width: number; align?: string }>;
      const rowHeight = (el.rowHeight as number) || defaultRowHeight;

      return verticalTableTemplate({
        ...gridPos,
        columns,
        rows,
        rowHeight,
      });
    }

    case "table_horizontal": {
      const dataSourceName = el.dataSource as string;
      const allData = datasets[dataSourceName] || [];
      const maxColumns = (el.maxColumns as number) || allData.length;
      const dataColumns = allData.slice(0, maxColumns);
      const rowDefs = el.rows as Array<{ label: string; field: string; height?: number }>;
      const labelColumn = (el.labelColumn || { width: 140, align: "left" }) as { width: number; align?: string };
      const dataColumnWidth = (el.dataColumnWidth as number) || 110;

      // For each row definition, add a default height if not set
      const rowDefsWithHeight = rowDefs.map((r) => ({
        ...r,
        height: r.height || defaultRowHeight,
      }));

      return horizontalTableTemplate({
        ...gridPos,
        labelColumn,
        dataColumnWidth,
        dataColumns,
        rowDefs: rowDefsWithHeight,
      });
    }

    default:
      return `<!-- Unknown element type: ${el.type} -->`;
  }
}
