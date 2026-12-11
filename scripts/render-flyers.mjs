// Renders /print/<county>/ to dist/flyers/<county>.pdf with headless Chromium.
// CI: `npx playwright install --with-deps chromium` first.
// Local: set CHROMIUM_PATH if Playwright's browser isn't installed.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { serve } from "./serve-dist.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const counties = fs.readdirSync(path.join(ROOT, "data", "counties")).filter((c) => fs.existsSync(path.join(ROOT, "data", "counties", c, "county.yaml")));
const server = await serve(4323);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
fs.mkdirSync(path.join(ROOT, "dist", "flyers"), { recursive: true });
for (const c of counties) {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:4323${BASE}print/${c}/`, { waitUntil: "networkidle" });
  const out = path.join(ROOT, "dist", "flyers", `${c}.pdf`);
  await page.pdf({ path: out, format: "Letter", printBackground: true, displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="font-size:7pt;width:100%;text-align:center;color:#666"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
    margin: { top: "0.45in", bottom: "0.5in", left: "0.4in", right: "0.4in" } });
  console.log(`flyer: ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}
await browser.close();
server.close();
