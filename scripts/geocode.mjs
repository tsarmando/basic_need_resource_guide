// Adds `geo: { lat, lng, precision }` under each location `address:` that lacks one.
// Uses OpenStreetMap Nominatim (1 request/second, per their usage policy).
// Only organization addresses from the data files are sent — never user data.
//
//   node scripts/geocode.mjs [county-id]            fill in missing positions
//   node scripts/geocode.mjs [county-id] --verify   also flag stored pins far from their city
//
// Results are written back into the YAML files so builds never need the network.
// Always spot-check pins on the map page; fix by hand and set precision: manual.
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";

const ROOT = path.resolve(import.meta.dirname, "..");
const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
const UA = "basic-need-resource-guide-geocoder/1.0 (+https://github.com/)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = new Map();

function clean(addr) {
  return addr
    .replace(/,?\s*\b(Suite|Ste|Building|Bldg|Unit)\b\.?\s*[\w-]+/gi, "")
    .replace(/,?\s*#\s*[\w-]+/g, "")
    .replace(/\s+,/g, ",")
    .trim();
}
async function query(q) {
  if (cache.has(q)) return cache.get(q);
  await sleep(1100);
  // "city:<name>, <state>" uses Nominatim's structured search so "Santa Clara" means the city, not the county.
  const m = q.match(/^city:(.+?),\s*(\w+)$/);
  const params = m ? `city=${encodeURIComponent(m[1])}&state=${encodeURIComponent(m[2])}` : `q=${encodeURIComponent(q)}`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&${params}`;
  let res;
  for (let attempt = 0; attempt < 5; attempt++) {
    res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" } });
    if (res.status !== 503 && res.status !== 429) break;
    await sleep(5000 * (attempt + 1));
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const j = await res.json();
  const hit = j[0] ? { lat: +(+j[0].lat).toFixed(6), lng: +(+j[0].lon).toFixed(6) } : null;
  cache.set(q, hit);
  return hit;
}
const ABBR = { St: "Street", Rd: "Road", Ave: "Avenue", Blvd: "Boulevard", Dr: "Drive", Ln: "Lane", Ct: "Court", Cir: "Circle", Hwy: "Highway", N: "North", S: "South", E: "East", W: "West" };
const expand = (a) => a.replace(/\b(St|Rd|Ave|Blvd|Dr|Ln|Ct|Cir|Hwy|N|S|E|W)\b\.?/g, (m, k) => ABBR[k]).replace(/,\s*CA\b/, ", California");
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180));

const cityKey = (a) => "city:" + a.split(",").slice(-2).join(",").trim().replace(/\s+\d{5}$/, "");

async function geocode(addr) {
  const a = clean(addr);
  const center = await query(cityKey(a));
  // Reject hits that land far from the named city (catches same-name streets elsewhere).
  const near = (h) => h && (!center || km(h, center) < 20);
  if (/^\d/.test(a)) {
    for (const q of [a, expand(a)]) {
      const h = await query(q);
      if (near(h)) return { ...h, precision: "address" };
    }
    const noNum = expand(a).replace(/^\d+[A-Z]?\s+/, "");
    const h = await query(noNum);
    if (near(h)) return { ...h, precision: "street" };
  }
  return center ? { ...center, precision: "city" } : null;
}

const VERIFY = process.argv.includes("--verify");
const countiesDir = path.join(ROOT, "data", "counties");
let added = 0, failed = 0;
for (const cid of fs.readdirSync(countiesDir)) {
  if (only && cid !== only) continue;
  const rdir = path.join(countiesDir, cid, "resources");
  if (!fs.existsSync(rdir)) continue;
  for (const f of fs.readdirSync(rdir).filter((x) => x.endsWith(".yaml")).sort()) {
    const file = path.join(rdir, f);
    let text = fs.readFileSync(file, "utf8");
    const doc = yaml.load(text, { schema: yaml.JSON_SCHEMA });
    let changed = false;
    for (const loc of doc.locations ?? []) {
      if (typeof loc === "string") { console.log(`skip ${f}: convert "${loc}" to { address: ... } to geocode`); continue; }
      if (loc.geo) {
        if (VERIFY && loc.geo.precision !== "manual" && loc.geo.precision !== "city") {
          const c = await query(cityKey(clean(loc.address)));
          const d = c ? km(loc.geo, c) : 0;
          if (d > 20) console.log(`FAR   ${f}: ${loc.address} is ${d.toFixed(1)} km from city center — check it`);
        }
        continue;
      }
      const g = await geocode(loc.address).catch((e) => (console.log(`error ${f}: ${e.message}`), null));
      if (!g) { failed++; console.log(`miss  ${f}: ${loc.address}`); continue; }
      // Insert a geo line right after the matching address line, same indent.
      const lines = text.split("\n");
      const i = lines.findIndex((l) => /^\s*(- )?address:/.test(l) && l.includes(loc.address.replace(/^"|"$/g, "")) && !(lines[lines.indexOf(l) + 1] ?? "").includes("geo:"));
      if (i < 0) { failed++; console.log(`nofit ${f}: ${loc.address}`); continue; }
      const indent = lines[i].match(/^\s*/)[0] + (lines[i].trimStart().startsWith("- ") ? "  " : "");
      lines.splice(i + 1, 0, `${indent}geo: { lat: ${g.lat}, lng: ${g.lng}, precision: ${g.precision} }`);
      text = lines.join("\n");
      changed = true; added++;
      console.log(`ok    ${f}: ${loc.address} -> ${g.lat},${g.lng} (${g.precision})`);
    }
    if (changed) fs.writeFileSync(file, text);
  }
}
console.log(`\nadded ${added}, failed ${failed}`);
