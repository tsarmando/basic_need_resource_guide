// Validates everything under data/ and compiles it into src/generated/data.json.
//
// This is the ONLY place the site learns where data comes from. If the project
// later moves to a database or CMS, replace the loading half of this file and
// keep the output shape the same — the site does not need to change.
//
//   node scripts/build-data.mjs           validate + write JSON
//   node scripts/build-data.mjs --check   validate only (CI)
//   node scripts/build-data.mjs --strict  also fail on warnings
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(ROOT, "src", "generated", "data.json");
const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has("--check");
const STRICT = args.has("--strict");
const STALE_DAYS = 365;
const GH = !!process.env.GITHUB_ACTIONS;

const errors = [];
const warnings = [];
const rel = (f) => path.relative(ROOT, f);
const err = (file, msg) => errors.push({ file: rel(file), msg });
const warn = (file, msg) => warnings.push({ file: rel(file), msg });

function readYaml(file) {
  try {
    return yaml.load(fs.readFileSync(file, "utf8"), { schema: yaml.JSON_SCHEMA });
  } catch (e) {
    err(file, `YAML syntax error: ${e.message.split("\n")[0]}`);
    return null;
  }
}

// ---- load shared config -------------------------------------------------
const locales = readYaml(path.join(DATA, "locales.yaml"));
const taxonomy = readYaml(path.join(DATA, "taxonomy.yaml"));
const localeCodes = locales.locales.map((l) => l.code);
const categoryIds = new Set(taxonomy.categories.map((c) => c.id));
const tagIds = new Set(Object.keys(taxonomy.tags ?? {}));

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const resourceSchema = JSON.parse(fs.readFileSync(path.join(DATA, "schema/resource.schema.json"), "utf8"));
const countySchema = JSON.parse(fs.readFileSync(path.join(DATA, "schema/county.schema.json"), "utf8"));
ajv.addSchema(resourceSchema);
const validateResource = ajv.getSchema("resource.schema.json");
const validateCounty = ajv.compile(countySchema);
const fmtAjv = (errs) => errs.map((e) => `${e.instancePath || "(root)"} ${e.message}`).join("; ");

for (const c of taxonomy.categories) {
  if (c.parent && !categoryIds.has(c.parent)) err(path.join(DATA, "taxonomy.yaml"), `category ${c.id}: unknown parent ${c.parent}`);
}

// ---- normalizers -------------------------------------------------------
const asText = (t) => (t == null ? undefined : typeof t === "string" ? { _: t } : t);

function telHref(number) {
  const digits = number.replace(/[^0-9+]/g, "");
  if (/^\d{10}$/.test(digits)) return `+1${digits}`;
  if (/^1\d{10}$/.test(digits)) return `+${digits}`;
  return digits;
}
function normPhone(p) {
  const o = typeof p === "string" ? { number: p } : { ...p };
  o.tel = telHref(o.number);
  o.label = asText(o.label);
  return o;
}
function normLocation(l) {
  const o = typeof l === "string" ? { address: l } : { ...l };
  o.name = asText(o.name);
  o.hours = asText(o.hours);
  o.note = asText(o.note);
  if (o.phone) o.phone = normPhone(o.phone);
  const zip = o.address.match(/\b(\d{5})(-\d{4})?\s*$/);
  if (zip) o.zip = zip[1];
  const city = o.address.match(/,\s*([^,]+),\s*[A-Z]{2}\b/);
  if (city) o.city = city[1].trim();
  return o;
}
const daysSince = (d) => (Date.now() - new Date(d + "T00:00:00Z").getTime()) / 864e5;

// ---- counties ----------------------------------------------------------
const counties = [];
const resources = [];
const countiesDir = path.join(DATA, "counties");

for (const cid of fs.readdirSync(countiesDir).sort()) {
  const cdir = path.join(countiesDir, cid);
  if (!fs.statSync(cdir).isDirectory()) continue;
  const cfile = path.join(cdir, "county.yaml");
  if (!fs.existsSync(cfile)) { err(cdir, "missing county.yaml"); continue; }
  const county = readYaml(cfile);
  if (!county) continue;
  if (!validateCounty(county)) { err(cfile, fmtAjv(validateCounty.errors)); continue; }
  if (county.id !== cid) err(cfile, `id "${county.id}" must match folder name "${cid}"`);
  for (const l of county.languages) if (!localeCodes.includes(l)) warn(cfile, `language "${l}" is not in data/locales.yaml yet (UI won't offer it)`);
  for (const q of county.quick_reference ?? []) if (!categoryIds.has(q.category)) err(cfile, `quick_reference: unknown category "${q.category}"`);

  // sources manifest
  const sfile = path.join(cdir, "sources", "sources.yaml");
  const sources = fs.existsSync(sfile) ? readYaml(sfile) ?? [] : [];
  const sourceIds = new Set(sources.map((s) => s.id));
  for (const s of sources) {
    if (s.file && !fs.existsSync(path.join(cdir, "sources", s.file))) warn(sfile, `source "${s.id}": file ${s.file} not found`);
  }

  const rdir = path.join(cdir, "resources");
  const files = fs.existsSync(rdir) ? fs.readdirSync(rdir).filter((f) => /\.ya?ml$/.test(f)).sort() : [];
  const ids = new Set();
  for (const f of files) {
    const file = path.join(rdir, f);
    const r = readYaml(file);
    if (!r) continue;
    if (!validateResource(r)) { err(file, fmtAjv(validateResource.errors)); continue; }
    const base = f.replace(/\.ya?ml$/, "");
    if (r.id !== base) err(file, `id "${r.id}" must match file name "${base}"`);
    if (ids.has(r.id)) err(file, `duplicate id "${r.id}"`);
    ids.add(r.id);
    for (const c of r.categories) if (!categoryIds.has(c)) err(file, `unknown category "${c}" (see data/taxonomy.yaml)`);
    for (const t of r.tags ?? []) if (!tagIds.has(t)) warn(file, `tag "${t}" is not in data/taxonomy.yaml (it will show as plain text)`);
    if (r.source && !sourceIds.has(r.source.id)) err(file, `source "${r.source.id}" not listed in sources/sources.yaml`);
    if (!r.phones?.length && !r.websites?.length && !r.emails?.length && !r.locations?.length && !r.links?.length)
      warn(file, "no way to contact this resource (no phone, website, email, link, or location)");
    for (const field of ["name", "summary"]) {
      const v = r[field];
      if (v && typeof v === "object") for (const l of county.languages) if (!v[l]) warn(file, `${field}: missing "${l}" translation`);
    }
    if (r.updated && daysSince(r.updated) > STALE_DAYS) warn(file, `not updated in over ${STALE_DAYS} days — please re-verify`);
    for (const l of r.locations ?? []) {
      const loc = typeof l === "string" ? { address: l } : l;
      if (/^\d/.test(loc.address) && !loc.geo) warn(file, `no map position for "${loc.address}" — run npm run geocode`);
    }
    if (r.hidden) continue;
    resources.push({
      ...r,
      county: cid,
      name: asText(r.name),
      summary: asText(r.summary),
      eligibility: asText(r.eligibility),
      hours: asText(r.hours),
      phones: (r.phones ?? []).map(normPhone),
      emails: r.emails ?? [],
      websites: r.websites ?? [],
      links: (r.links ?? []).map((k) => ({ ...k, label: asText(k.label) })),
      locations: (r.locations ?? []).map(normLocation),
      service_area: r.service_area ? { ...r.service_area, note: asText(r.service_area.note) } : undefined,
      languages: r.languages ?? [],
      tags: r.tags ?? [],
      review_note: undefined,
    });
  }

  counties.push({
    ...county,
    name: asText(county.name),
    intro: asText(county.intro),
    disclaimer: asText(county.disclaimer),
    emergency: county.emergency && {
      title: asText(county.emergency.title),
      note: asText(county.emergency.note),
      lines: (county.emergency.lines ?? []).map(normPhone),
    },
    notices: (county.notices ?? []).map((n) => ({ ...n, title: asText(n.title), text: asText(n.text) })),
    quick_reference: (county.quick_reference ?? []).map((q) => ({ ...q, numbers: q.numbers.map(normPhone) })),
    sources,
    resourceCount: resources.filter((r) => r.county === cid).length,
  });
}

// ---- report --------------------------------------------------------------
for (const w of warnings) console.log(GH ? `::warning file=${w.file}::${w.msg}` : `warn  ${w.file}: ${w.msg}`);
for (const e of errors) console.log(GH ? `::error file=${e.file}::${e.msg}` : `ERROR ${e.file}: ${e.msg}`);
console.log(`\n${counties.length} county(ies), ${resources.length} resources, ${errors.length} error(s), ${warnings.length} warning(s)`);
if (errors.length || (STRICT && warnings.length)) process.exit(1);

if (!CHECK_ONLY) {
  const out = {
    generated: new Date().toISOString(),
    locales,
    taxonomy: {
      categories: taxonomy.categories.map((c) => ({ ...c, name: asText(c.name), description: asText(c.description) })),
      tags: Object.fromEntries(Object.entries(taxonomy.tags ?? {}).map(([k, v]) => [k, asText(v)])),
    },
    counties,
    resources,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`wrote ${rel(OUT)}`);
}
