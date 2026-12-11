// The site's single entry point for data. Everything comes from the compiled
// JSON produced by scripts/build-data.mjs. If the data moves to a database or
// CMS later, only that script (or this file) needs to change.
import raw from "../generated/data.json";

export type Text = Record<string, string>; // { _: "same in all languages" } or { en, es, ... }
export interface Phone { number: string; tel: string; ext?: string; sms?: boolean; label?: Text }
export interface Geo { lat: number; lng: number; precision?: "address" | "street" | "city" | "manual" }
export interface Location { name?: Text; address: string; city?: string; zip?: string; phone?: Phone; hours?: Text; note?: Text; geo?: Geo }
export interface Resource {
  id: string; county: string; name: Text; categories: string[]; summary?: Text; eligibility?: Text;
  phones: Phone[]; emails: string[]; websites: string[]; links: { url: string; label?: Text }[];
  locations: Location[]; mailing_address?: string; hours?: Text;
  service_area?: { zips?: string[]; note?: Text }; languages: string[]; tags: string[];
  source?: { id: string; pages?: number[] }; updated?: string;
}
export interface Category { id: string; parent?: string; color: string; icon?: string; name: Text; description?: Text }
export interface Notice { id: string; level?: "info" | "warning"; title?: Text; text: Text }
export interface County {
  id: string; name: Text; state: string; languages: string[]; bbox?: number[]; center?: number[]; zoom?: number;
  maintainers?: { name: string; github?: string }[]; intro?: Text; disclaimer?: Text;
  emergency?: { title?: Text; note?: Text; lines: Phone[] }; notices: Notice[];
  quick_reference: { category: string; numbers: Phone[] }[];
  sources: { id: string; file?: string; title?: string; authors?: string[]; received?: string; permission?: string }[];
  resourceCount: number;
}
export interface Locale { code: string; name: string; dir: "ltr" | "rtl" }

const data = raw as unknown as {
  generated: string;
  locales: { default: string; fallback: string; locales: Locale[] };
  taxonomy: { categories: Category[]; tags: Record<string, Text> };
  counties: County[];
  resources: Resource[];
};

export const generated = data.generated;
export const locales = data.locales.locales;
export const defaultLocale = data.locales.default;
export const fallbackLocale = data.locales.fallback;
export const categories = data.taxonomy.categories;
export const tags = data.taxonomy.tags;
export const counties = data.counties;
export const resources = data.resources;

export const getCounty = (id: string) => counties.find((c) => c.id === id)!;
export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const resourcesIn = (county: string) => resources.filter((r) => r.county === county);

/** Resources in a category, including its sub-categories. Primary-category matches first. */
export function resourcesFor(county: string, category: string): Resource[] {
  const ids = new Set([category, ...categories.filter((c) => c.parent === category).map((c) => c.id)]);
  return resourcesIn(county)
    .filter((r) => r.categories.some((c) => ids.has(c)))
    .sort((a, b) => Number(!ids.has(a.categories[0])) - Number(!ids.has(b.categories[0])) || sortName(a, b));
}
const sortName = (a: Resource, b: Resource) => tx(a.name, "en").text.localeCompare(tx(b.name, "en").text);

/** Categories that actually have resources in a county, top-level first. */
export function categoriesIn(county: string): Category[] {
  const used = new Set(resourcesIn(county).flatMap((r) => r.categories));
  return categories.filter((c) => used.has(c.id));
}

/** Pick a translation. `fallback` is true when the requested language was missing. */
export function tx(text: Text | undefined, lang: string): { text: string; lang: string; fallback: boolean } {
  if (!text) return { text: "", lang, fallback: false };
  if (text._ != null) return { text: text._, lang, fallback: false };
  if (text[lang]) return { text: text[lang], lang, fallback: false };
  const base = lang.split("-")[0];
  if (text[base]) return { text: text[base], lang: base, fallback: false };
  if (text[fallbackLocale]) return { text: text[fallbackLocale], lang: fallbackLocale, fallback: true };
  const [k, v] = Object.entries(text)[0];
  return { text: v, lang: k, fallback: true };
}
export const t1 = (text: Text | undefined, lang: string) => tx(text, lang).text;

export function languageName(code: string, inLang: string): string {
  try {
    return new Intl.DisplayNames([inLang], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Map link that opens the user's own maps app (no embed, no tracking). */
export const directionsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
