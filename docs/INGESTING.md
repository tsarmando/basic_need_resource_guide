# Ingesting a new source (LLM / agent workflow)

Parsing is **not** done by a fixed program. Every source is different (PDFs, flyers, spreadsheets, photos), so a maintainer runs an LLM or coding agent with the prompt in [`prompts/ingest-source.md`](prompts/ingest-source.md), then reviews the result. The validator and CI catch structural mistakes; **people catch factual ones.**

## Steps

1. **Save the raw file** in `data/counties/<county>/sources/` with a dated, descriptive name, e.g. `2027-03-alameda-211-guide.pdf`.
2. **Register it** in `sources/sources.yaml` (id, file, title, authors, received date, permission).
3. **Run the agent.** Any of these work:
   - **Claude Code** (in this repo): `/ingest-source data/counties/<county>/sources/<file>`
   - Any other agent or chat LLM: give it the file, [`data/README.md`](../data/README.md), `data/taxonomy.yaml`, 2–3 existing resource files as examples, and the prompt in `prompts/ingest-source.md`.
4. **Validate:** `npm run validate` — fix every error. Then `npm run geocode -- <county> --verify`.
5. **Review** (the important part):
   - Compare every phone number and address against the source. LLMs drop digits and swap numbers between neighboring entries.
   - Check translations with a fluent speaker when possible; don't machine-translate silently — mark it in the PR.
   - Look at `review_note` fields the agent added and resolve what you can.
   - Run `npm run dev` and look at the county page, a few categories, the map, and `/print/<county>/`.
6. **Open a PR** using the template. Mention which model/agent was used.

## Updating an existing county from a newer source

Tell the agent to **merge**, not duplicate: match existing files by organization name and phone, update changed fields, set `updated:`, and list closed/removed programs in the PR description instead of deleting them silently (set `hidden: true` once confirmed).

## Notes from the first ingestion (Santa Clara, Dec 2026)

- Text was extracted column-by-column (Spanish left, English right) with pdfplumber, then structured by an agent and reviewed.
- 190 listings. Duplicates across sections were merged (e.g. CityTeam appears under Housing and Recovery).
- Questionable items are recorded in `review_note` fields; `npm run stale` lists them all.
