// Smoke test against the built site (run after `npm run build`).
//   node tests/smoke.mjs                 checks only
//   node tests/smoke.mjs --shots <dir>   also saves screenshots
// Fails on console errors, broken key pages, or broken ZIP finder / search.
import { chromium } from "playwright-core";
import { serve } from "../scripts/serve-dist.mjs";

const PORT = 4324;
const BASE = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const ORIGIN = `http://127.0.0.1:${PORT}`;
const U = (p) => ORIGIN + BASE + p.replace(/^\//, "");
const shotDir = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const server = await serve(PORT);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) failures.push(msg); };

const pages = [
  ["es-county", "es/santa-clara/", 390, 1600, "es-MX"],
  ["en-category", "en/santa-clara/food/", 390, 1400, "en-US"],
  ["en-detail", "en/santa-clara/r/vhhp-mobile-clinics/", 390, 1400, "en-US"],
  ["en-map", "en/santa-clara/map/", 1000, 700, "en-US"],
  ["print", "print/santa-clara/", 900, 1200, "en-US"],
];
for (const [name, p, w, h, locale] of pages) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, locale });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const res = await page.goto(U(p), { waitUntil: "networkidle" });
  check(res.status() === 200 && errs.length === 0, `${p} loads without errors ${errs.length ? JSON.stringify(errs) : ""}`);
  if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` });
  await page.close();
}

// OSM tiles are blocked without a Referer: the map page must send its origin; other pages nothing.
{
  const p = await browser.newPage();
  await p.goto(U("en/santa-clara/map/"));
  check(await p.getAttribute('meta[name="referrer"]', "content") === "strict-origin", "map page sends origin-only referrer (required by OSM tiles)");
  await p.goto(U("en/santa-clara/"));
  check(await p.getAttribute('meta[name="referrer"]', "content") === "no-referrer", "other pages send no referrer");
  await p.close();
}

const page = await browser.newPage({ viewport: { width: 390, height: 900 }, locale: "es-MX" });
await page.goto(U("/"));
await page.waitForURL(/\/es\/$/, { timeout: 5000 }).catch(() => {});
check(page.url().endsWith(`${BASE}es/`), `root redirects a Spanish browser to /es/ (got ${page.url()})`);

await page.goto(U("en/santa-clara/"));
await page.fill("#zip", "95020");
await page.click("#zipform button");
const zipText = await page.textContent("#zipout");
check(/St\. Joseph/.test(zipText), `ZIP 95020 finds its EAN agency`);

for (const [lang, q, expect] of [["en", "dental", /Dental/i], ["es", "comida", /Comida|Alimento|Kitchen/i]]) {
  await page.goto(U(`${lang}/search/?q=${q}`), { waitUntil: "networkidle" });
  const first = page.locator(".pagefind-ui__result-title").first();
  await first.waitFor({ timeout: 8000 }).catch(() => {});
  const titles = await page.locator(".pagefind-ui__result-title").allTextContents();
  check(titles.some((t) => expect.test(t)), `search "${q}" (${lang}) returns results: ${titles.slice(0, 3).join(" | ")}`);
}
await browser.close();
server.close();
if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log("\nall smoke checks passed");
