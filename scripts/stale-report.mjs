// Lists resources whose `updated` date is older than N days (default 365),
// plus any with maintainer review notes. Markdown to stdout.
//   node scripts/stale-report.mjs [days]
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";

const days = +(process.argv[2] ?? 365);
const ROOT = path.resolve(import.meta.dirname, "..");
const dir = path.join(ROOT, "data", "counties");
const stale = [], notes = [];
for (const c of fs.readdirSync(dir)) {
  const rdir = path.join(dir, c, "resources");
  if (!fs.existsSync(rdir)) continue;
  for (const f of fs.readdirSync(rdir).filter((x) => x.endsWith(".yaml")).sort()) {
    const r = yaml.load(fs.readFileSync(path.join(rdir, f), "utf8"), { schema: yaml.JSON_SCHEMA });
    const rel = `data/counties/${c}/resources/${f}`;
    const age = r.updated ? (Date.now() - Date.parse(r.updated)) / 864e5 : Infinity;
    if (age > days) stale.push(`- [ ] \`${rel}\` — last updated ${r.updated ?? "never"}`);
    if (r.review_note) notes.push(`- [ ] \`${rel}\` — ${r.review_note}`);
  }
}
console.log(`# Listings to re-verify\n\nGenerated ${new Date().toISOString().slice(0, 10)}. Call or check the website, fix the file, and set \`updated:\` to today.\n`);
console.log(`## Not updated in over ${days} days (${stale.length})\n`);
console.log(stale.join("\n") || "_None_");
console.log(`\n## Open review notes (${notes.length})\n`);
console.log(notes.join("\n") || "_None_");
