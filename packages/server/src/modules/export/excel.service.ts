import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import ExcelJS from "exceljs";

export async function renderExcel(html: string): Promise<Buffer> {
  const $ = cheerio.load(html);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report");

  let currentRow = 1;

  // Process each element in the report grid
  $(".report-grid > div").each((_i, el) => {
    const $el = $(el);
    const $table = $el.find("table");

    if ($table.length > 0) {
      currentRow = processTable($, $table, sheet, currentRow);
    } else {
      // Text element
      const text = $el.text().trim();
      if (text) {
        const row = sheet.getRow(currentRow);
        const cell = row.getCell(1);
        cell.value = text;

        // Parse style
        const style = $el.attr("style") || "";
        const fontSize = parseFloat(extractStyle(style, "font-size")) || 12;
        const fontWeight = extractStyle(style, "font-weight");
        const bgColor = extractStyle(style, "background");

        cell.font = {
          size: fontSize,
          bold: fontWeight === "bold",
        };

        if (bgColor && bgColor !== "transparent") {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: cssColorToArgb(bgColor) },
          };
        }

        currentRow++;
      }
    }

    // Add a blank row between elements
    currentRow++;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function processTable(
  $: cheerio.CheerioAPI,
  $table: cheerio.Cheerio<AnyNode>,
  sheet: ExcelJS.Worksheet,
  startRow: number
): number {
  let currentRow = startRow;

  // Set column widths from <colgroup>
  $table.find("colgroup col").each((colIdx, col) => {
    const widthAttr = $(col).attr("width") || "";
    const widthPx = parseFloat(widthAttr) || 80;
    // Convert px to Excel character width (approx 7px per char)
    const excelCol = sheet.getColumn(colIdx + 1);
    excelCol.width = Math.max(widthPx / 7, 8);
  });

  // Process header rows
  $table.find("thead tr").each((_rowIdx, tr) => {
    const row = sheet.getRow(currentRow);
    $(tr).find("th").each((cellIdx, th) => {
      const cell = row.getCell(cellIdx + 1);
      cell.value = $(th).text().trim();
      cell.font = { bold: true, size: 11 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF0F0F0" },
      };
      cell.border = thinBorder();
      applyAlignment(cell, $(th).attr("style") || "");
    });
    const heightAttr = $(tr).attr("style") || "";
    const heightPx = parseFloat(extractStyle(heightAttr, "height"));
    if (heightPx) row.height = heightPx * 0.75; // px to pt
    currentRow++;
  });

  // Process body rows
  $table.find("tbody tr").each((_rowIdx, tr) => {
    const row = sheet.getRow(currentRow);
    $(tr).find("td").each((cellIdx, td) => {
      const cell = row.getCell(cellIdx + 1);
      const text = $(td).text().trim();
      // Try to parse as number
      const num = Number(text);
      cell.value = !isNaN(num) && text !== "" ? num : text;
      cell.border = thinBorder();
      cell.font = { size: 11 };

      const tdStyle = $(td).attr("style") || "";
      applyAlignment(cell, tdStyle);

      const bgColor = extractStyle(tdStyle, "background");
      if (bgColor && bgColor !== "transparent") {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: cssColorToArgb(bgColor) },
        };
      }
    });
    const heightAttr = $(tr).attr("style") || "";
    const heightPx = parseFloat(extractStyle(heightAttr, "height"));
    if (heightPx) row.height = heightPx * 0.75;
    currentRow++;
  });

  return currentRow;
}

function thinBorder(): Partial<ExcelJS.Borders> {
  const side: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FF333333" } };
  return { top: side, left: side, bottom: side, right: side };
}

function applyAlignment(cell: ExcelJS.Cell, style: string) {
  const align = extractStyle(style, "text-align");
  if (align === "center" || align === "right" || align === "left") {
    cell.alignment = { horizontal: align, vertical: "middle" };
  }
}

function extractStyle(style: string, property: string): string {
  const regex = new RegExp(`${property}\\s*:\\s*([^;]+)`);
  const match = style.match(regex);
  return match ? match[1].trim() : "";
}

function cssColorToArgb(color: string): string {
  // Handle hex colors
  if (color.startsWith("#")) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      return "FF" + hex.split("").map((c) => c + c).join("");
    }
    return "FF" + hex.toUpperCase();
  }
  // Default fallback
  return "FFFFFFFF";
}
