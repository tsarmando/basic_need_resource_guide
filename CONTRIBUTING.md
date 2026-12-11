# Contributing

Thank you for helping people find help. There are three ways to contribute — pick the one that suits you.

## 1. No technical skills: send it to us

Open the **[Submit resources](../../issues/new?template=submit-resource.yml)** form (free GitHub account required) and attach whatever you have:

- a PDF, Word document, or spreadsheet
- a photo of a flyer or bulletin board
- or just type it: name, phone, address, hours, website, who it's for

Any format, any language. A maintainer converts it into site data, credits you, and asks if anything is unclear. To fix one listing, use **"Report a problem with this listing"** at the bottom of its page.

> Only share material you made or have permission to share, and never include anyone's private information.

## 2. Some technical comfort: add the raw file in a pull request

1. Put the file in `data/counties/<county>/sources/` (create the county folder if needed — see below).
2. Add an entry to that folder's `sources.yaml` with the title, authors, date received, and permission note.
3. Open a pull request. A maintainer will run the ingestion step and push the data to your PR.

## 3. Technical: edit the data directly

Each listing is one small YAML file in `data/counties/<county>/resources/`. Copy an existing file, change it, and run `npm run validate`. The full format is in **[data/README.md](data/README.md)**. Only `id`, `name`, and `categories` are required — fill in what you know.

```yaml
id: example-food-pantry            # must match the file name: example-food-pantry.yaml
name: Example Food Pantry
categories: [food]                 # ids from data/taxonomy.yaml; first one is the main category
summary:
  en: Free groceries every week. Bring a bag.
  es: Alimentos gratis cada semana. Traiga una bolsa.
phones: ["408-555-0100"]
websites: ["https://example.org"]
locations:
  - address: 123 Main St, San Jose, CA 95112
    hours: { en: "Tue 10 AM–1 PM", es: "Martes 10 a. m.–1 p. m." }
updated: "2026-12-11"              # the day you checked this info
```

If you use an LLM to extract data, follow **[docs/INGESTING.md](docs/INGESTING.md)** and check every entry yourself before opening the PR.

## Adding a new county

1. Create `data/counties/<county-id>/` (lowercase, dashes: `alameda`, `los-angeles`).
2. Copy `data/counties/santa-clara/county.yaml` and edit it: name, languages, map center, emergency numbers, notices, quick-reference numbers. Remove anything that doesn't apply.
3. Add `sources/` (raw files + `sources.yaml`) and `resources/`.
4. Run `npm run validate`, then `npm run geocode -- <county-id> --verify`.
5. Open a pull request.

Reuse the categories in `data/taxonomy.yaml` so people can browse every county the same way. If you need a new one, add it to the taxonomy in your PR and explain why.

## Adding a language

1. Add it to `data/locales.yaml`.
2. Copy `src/i18n/en.json` to `src/i18n/<code>.json` and translate the values (keep the keys).
3. Add translations to `data/taxonomy.yaml` and county files.
4. Translate resources gradually — anything missing falls back to English and is marked for screen readers.

## Review checklist (maintainers)

- Phone numbers and addresses match the source
- Translations are accurate and natural (ask a fluent speaker if unsure)
- New sources have permission to republish and are credited
- No private information about individuals (staff direct lines are OK only if published by the org)
- `npm run validate` passes; CI is green
