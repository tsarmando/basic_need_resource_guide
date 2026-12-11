---
description: Turn a raw source document into resource YAML files (LLM-assisted ingestion)
argument-hint: <path to file in data/counties/<county>/sources/>
---
Ingest the source document at `$ARGUMENTS` into this repository's data.

1. Read `docs/INGESTING.md`, `docs/prompts/ingest-source.md`, `data/README.md`, and `data/taxonomy.yaml`.
2. Work out the county from the path and make sure the file is registered in that county's `sources/sources.yaml`; if not, add an entry and ask me for authors/permission details you can't infer.
3. Read the document fully. For PDFs with two-column bilingual tables, extract text per column so languages don't interleave.
4. Follow every rule in `docs/prompts/ingest-source.md`. Update existing files rather than creating duplicates.
5. Run `npm run validate` and fix all errors, then `npm run geocode -- <county> --verify`.
6. Report the summary described in the prompt. Do not commit — I will review first.
