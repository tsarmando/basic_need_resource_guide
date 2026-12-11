# Deployment & CI/CD

## Workflows in this (public) repo

| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | every PR + push to `main` | validates data (inline PR annotations) → builds → renders flyers → smoke tests → uploads the `site` artifact (root-path build) |
| `deploy-pages.yml` | push to `main` | builds with the Pages base path and publishes to GitHub Pages |
| `data-health.yml` | weekly + manual | link check (lychee) and stale-listing report → opens/updates issues labeled `data-health` |
| `ci.yml › notify-infra` | push to `main`, **only if configured** | sends a `site-built` event to the private infra repo |

### GitHub Pages setup (one time)
1. Push the repo to GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Push to `main`. The site appears at `https://<owner>.github.io/basic_need_resource_guide/`.

Recommended repo settings: protect `main` (require PR + passing `CI / validate` and `CI / build`), enable Dependabot alerts, and create the `data-health`, `submission`, `correction`, `needs-triage` labels.

## Cloud hosting (later) — kept in a private repo

Cloud credentials, project ids, bucket names, domains, and infrastructure code live in a **separate private repository** (scaffolded as `basic_need_resource_guide-infra`). This public repo never holds cloud secrets.

```
public repo (this one)                     private infra repo
──────────────────────                     ──────────────────
push to main
  └─ CI builds dist/ (BASE_PATH=/)
     └─ uploads artifact "site"
     └─ notify-infra ── repository_dispatch ──▶ deploy.yml
                         {run_id, sha}            ├─ downloads artifact "site" from that run
                                                  ├─ OIDC login to GCP or AWS (no long-lived keys)
                                                  └─ syncs to bucket + CDN invalidation
```

To turn it on:
1. Create the private repo from the scaffold and push it.
2. In the **infra** repo, follow its README to set up GCP Workload Identity Federation or an AWS OIDC role, plus the bucket/CDN (Terraform stubs included).
3. In **this** repo: add variable `INFRA_REPO=<owner>/basic_need_resource_guide-infra` and secret `INFRA_DISPATCH_TOKEN` (fine-grained PAT scoped to the infra repo, *Contents: read and write*).

Because the site is static, any host works: GCS + Cloud CDN, S3 + CloudFront, Cloudflare Pages, Netlify, Firebase Hosting.

### Caching headers to use on the cloud host
- `/_astro/*`, `/pagefind/*`: `Cache-Control: public, max-age=31536000, immutable`
- HTML, `sw.js`, `manifest.webmanifest`: `Cache-Control: no-cache`
