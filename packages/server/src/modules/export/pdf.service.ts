import type { Browser } from "playwright";

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser) {
    // Dynamic import so Playwright is only loaded when needed
    const { chromium } = await import("playwright");
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

const PAGE_SIZES: Record<string, { width: string; height: string }> = {
  A4: { width: "210mm", height: "297mm" },
  A3: { width: "297mm", height: "420mm" },
  Letter: { width: "8.5in", height: "11in" },
};

export async function renderPdf(
  html: string,
  layout: Record<string, unknown>
): Promise<Buffer> {
  const page_config = layout.page as { size?: string; orientation?: string; margin?: number } | undefined;
  const size = page_config?.size || "A4";
  const orientation = page_config?.orientation || "portrait";
  const marginPx = page_config?.margin || 10;

  const browserInstance = await getBrowser();
  const page = await browserInstance.newPage();

  try {
    await page.setContent(html, { waitUntil: "networkidle" });

    const dims = PAGE_SIZES[size] || PAGE_SIZES.A4;
    const isLandscape = orientation === "landscape";
    const marginStr = `${marginPx}px`;

    const pdfBuffer = await page.pdf({
      width: isLandscape ? dims.height : dims.width,
      height: isLandscape ? dims.width : dims.height,
      margin: { top: marginStr, right: marginStr, bottom: marginStr, left: marginStr },
      printBackground: true,
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await page.close();
  }
}

// Cleanup on process exit
process.on("beforeExit", async () => {
  if (browser) {
    await browser.close();
    browser = null;
  }
});
