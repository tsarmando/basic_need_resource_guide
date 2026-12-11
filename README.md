# Basic Needs Resource Guide

A free, bilingual, mobile-friendly directory of community resources — food, shelter, health care, mental health, legal and immigration help, transportation, and more — for people with no or limited health insurance and anyone who needs help.

It starts with **Santa Clara County, CA** (from the bilingual community resource guide by **Lisa Marcella** and **Darling Nunez Lazo**) and is designed so people in other counties can add theirs.

**Features:** English/Spanish (more languages ready to add) · emergency numbers pinned on every page · browse by category · on-device search · ZIP-code lookup for the Emergency Assistance Network · "near me" sorting · map · printable bilingual flyer generated from the data · works offline and installs like an app · no cookies, analytics, or tracking.

## Contributing data

You don't need to be technical. See **[CONTRIBUTING.md](CONTRIBUTING.md)**, or use the [submission form](../../issues/new?template=submit-resource.yml) to send a PDF, flyer photo, or typed list.

## How it works

```
data/counties/<county>/sources/    raw files exactly as received (PDF, DOCX, photos…)
            │   parsed by a maintainer, usually with an LLM agent (docs/INGESTING.md)
            ▼
data/counties/<county>/resources/  one small YAML file per listing   ← the source of truth
            │   npm run validate  (schema + cross-checks; CI runs this on every PR)
            ▼
src/generated/data.json            compiled by scripts/build-data.mjs
            │   astro build + pagefind
            ▼
dist/                              static site → GitHub Pages / cloud bucket / mobile app
```

- **[data/README.md](data/README.md)**: the data format
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**: design decisions, the database question, the mobile apps
- **[docs/INGESTING.md](docs/INGESTING.md)**: turning a new document into data with an LLM/agent
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**: CI/CD, GitHub Pages, the private cloud-deploy repo
- **[docs/MOBILE.md](docs/MOBILE.md)**: Android/iOS apps
- **[docs/MAP.md](docs/MAP.md)**: map tiles and geocoding

## Development

Requires Node.js (current LTS).

```sh
npm install
npm run dev          # http://localhost:4321  (compiles data first)
npm run validate     # check data only
npm run build        # full static build into dist/ (+ search index + service worker)
npm run flyers       # render printable PDFs into dist/flyers/ (needs Chromium)
npm test             # smoke test the built site (needs Chromium)
npm run geocode -- santa-clara --verify   # add/verify map positions for addresses
npm run stale        # list listings due for re-verification
```

## License

[MIT](LICENSE). Resource information is compiled from public sources and community guides; credit for each source is listed on the site's About page and in `data/counties/<county>/sources/sources.yaml`.
