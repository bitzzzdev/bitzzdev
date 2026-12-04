# Workspace rules

## Branch and push
- Always push feature/fix changes to the `dev` branch first.
- Check GitHub CI/CD (`npm run build` in `.github/workflows/ci.yml`) on `dev` before any production promotion.
- Only push to the production branch (`ascii`) when explicitly authorized AND CI passes on `dev` for the exact commit.
- Never push directly to `ascii`/`main` without a green `dev` CI run.
- Never push to portfolio production (`ascii`) until explicitly authorized by the user.

## Commit conventions
- Use context-rich commit messages (subject, Why, Changes, Decisions, Gotchas, Verified, Status, Next).
- One logical change per commit; split mixed concerns with `git add -p`.

## Verification
- Run `npm run lint` before committing; must have 0 errors.
- Typecheck (`npx tsc --noEmit`) cannot complete locally due to environment memory constraints; treat pre-existing `.next/types` errors as unrelated unless they touch changed files.

## Gallery uploads
- Drop optimized image into `public/gallery/<filename>.jpg` (web-sized, served directly).
- Create matching metadata at `content/gallery/<filename>.json` with: filename, title, description, category, tags, date, featured, order, url, indexable.
- Only `indexable: true` images appear in sitemap and JSON-LD; dot-file (leading `.`) images are hidden.
- Gallery data is served from the DNS deployment (`/api/public/gallery`) when `DNS_ENV=true`; locally it reads `content/gallery/*.json`.
