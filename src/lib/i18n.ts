import { locales, defaultLocale } from "./data";

// UI strings. Add src/i18n/<code>.json when adding a language to data/locales.yaml.
const modules = import.meta.glob<Record<string, string>>("../i18n/*.json", { eager: true, import: "default" });
const ui: Record<string, Record<string, string>> = {};
for (const [p, m] of Object.entries(modules)) ui[p.match(/([\w-]+)\.json$/)![1]] = m;

export const uiLocales = locales.filter((l) => ui[l.code]);

/** Translate a UI string. Supports {name} placeholders. Falls back to English, then the key. */
export function useT(lang: string) {
  return (key: string, vars: Record<string, string | number> = {}) => {
    const s = ui[lang]?.[key] ?? ui[defaultLocale]?.[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
  };
}

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");
/** Build a site URL that respects the deploy base path (e.g. GitHub Pages /repo/). */
export const url = (p = "") => BASE + p.replace(/^\//, "");
export const langUrl = (lang: string, p = "") => url(`${lang}/${p.replace(/^\//, "")}`);

/** Swap the language segment of the current path. */
export function switchLangUrl(pathname: string, to: string) {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, "");
  const parts = rest.split("/");
  if (uiLocales.some((l) => l.code === parts[0])) parts[0] = to;
  else parts.unshift(to);
  return BASE + parts.join("/");
}
