# Data format

```
data/
  locales.yaml                 languages the site supports
  taxonomy.yaml                shared categories (+ colors) and tags, used by every county
  schema/                      JSON Schemas (editors like VS Code use them for autocomplete)
  counties/<county-id>/
    county.yaml                name, languages, map center, emergency numbers, notices, quick reference
    sources/                   raw files exactly as received + sources.yaml (credits & permission)
    resources/<id>.yaml        one file per listing
```

**Rules of thumb**

- One file per listing. If the same program appears in two sections of a flyer, make **one** file with two `categories`.
- If one program has several sites with different hours, use one file with several `locations`.
- Different programs at the same organization can be separate files (e.g. a clinic and a food pantry).
- Text fields can be a plain string (same in every language) or a map of language codes. Proper names usually stay plain strings.
- Quote phone numbers and dates: `"408-555-0100"`, `"2026-12-11"`.
- Don't invent information. If the source is ambiguous, keep what it says and add a `review_note`.

## Resource fields

| Field | Required | Notes |
|---|---|---|
| `id` | ✓ | lowercase-with-dashes; must equal the file name |
| `name` | ✓ | text |
| `categories` | ✓ | list of ids from `taxonomy.yaml`; the first is the main one (used for the flyer and map color) |
| `summary` | | what they offer, 1–3 sentences |
| `eligibility` | | who can use it (age, residency, documents needed…) |
| `phones` | | `"408-555-0100"` or `{ number, ext, sms: true, label }` |
| `emails`, `websites` | | lists |
| `links` | | `{ url, label }` for labeled links (e.g. English/Spanish versions) |
| `locations` | | `{ name, address, phone, hours, note, geo }` — `geo` is added by `npm run geocode` |
| `mailing_address` | | P.O. boxes etc. (not mapped) |
| `hours` | | text; use `locations[].hours` when sites differ |
| `service_area` | | `{ zips: [...], note }` — powers the ZIP-code finder |
| `languages` | | language codes spoken besides English, e.g. `[es, vi, yue, cmn, tl]` |
| `tags` | | see `taxonomy.yaml` (`24-7`, `free`, `walk-in`, `youth`, `seniors`, `lgbtq`, `unhoused`…) |
| `source` | | `{ id, pages }` — id from `sources/sources.yaml` |
| `updated` | | date the info was last checked (YYYY-MM-DD). Listings older than a year get flagged. |
| `review_note` | | notes for maintainers; never shown on the site |
| `hidden` | | `true` keeps the file but hides it (e.g. temporarily closed) |

The authoritative definition is [`schema/resource.schema.json`](schema/resource.schema.json). Run `npm run validate` to check your changes.
