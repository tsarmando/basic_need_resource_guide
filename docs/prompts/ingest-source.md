# Prompt: ingest a resource source

You are helping maintain a community resource directory. Convert the attached source document into resource files for this repository.

## Inputs
- Source file: `{{SOURCE_PATH}}` (registered in `data/counties/{{COUNTY}}/sources/sources.yaml` as id `{{SOURCE_ID}}`)
- Data format: `data/README.md` and `data/schema/resource.schema.json`
- Categories and tags: `data/taxonomy.yaml` (use only these ids)
- Existing listings: `data/counties/{{COUNTY}}/resources/*.yaml`
- County languages: see `data/counties/{{COUNTY}}/county.yaml` → `languages`

## Rules
1. **Accuracy over completeness.** Copy phone numbers, addresses, hours, emails, and URLs exactly. Never guess or "fix" a number. If something looks wrong or is ambiguous, keep the source's version and add a `review_note` explaining the concern.
2. **One file per listing**, named `<id>.yaml` where `id` is lowercase-with-dashes. Before creating a file, check whether the listing already exists (same organization + same phone/address). If it does, **update** that file instead and add this source's page numbers.
3. Merge duplicates within the source (same listing in two sections → one file, two `categories`). Multi-site programs → one file with several `locations`, each with its own `hours`.
4. Put contact details in their fields (`phones`, `websites`, `emails`, `locations`), not in `summary`. `summary` says what they offer in 1–3 plain sentences.
5. **Languages:** if the source is bilingual, use both versions verbatim (lightly cleaned). If it has only one language, fill only that language — do **not** machine-translate unless the maintainer asks, and then add `review_note: "es machine-translated, needs review"`.
6. Text that's the same in every language (most proper names) can be a plain string.
7. Set `source: { id: {{SOURCE_ID}}, pages: [...] }` and `updated: "<today>"`.
8. Add `tags` only when the source clearly supports them (e.g. "24/7", "free", "walk-in", "ages 12–25" → `youth`).
9. Notices, disclaimers, emergency numbers, and quick-reference tables belong in `county.yaml`, not in resource files.
10. Quote phone numbers and dates in YAML.

## Output
- The new/updated YAML files.
- Then run `npm run validate` and fix all errors.
- Finally, a short report: how many listings were created/updated/merged, every `review_note` you added, and anything you skipped and why.
