// Minimal static server for dist/ that honors BASE_PATH. Used by render-flyers
// and smoke tests. `node scripts/serve-dist.mjs [port]` to run standalone.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "dist");
const BASE = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".pf_meta": "application/octet-stream" };

export function serve(port = 4322) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!p.startsWith(BASE)) { res.writeHead(404).end(); return; }
    p = path.join(ROOT, p.slice(BASE.length));
    if (!p.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
    if (!fs.existsSync(p)) { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = +(process.argv[2] ?? 4322);
  await serve(port);
  console.log(`serving dist/ at http://127.0.0.1:${port}${BASE}`);
}
