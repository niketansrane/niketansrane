# AGENTS.md

## Commands

```sh
npm ci
npm run dev
npm run verify
```

## Structure

- `src/content/posts/` — article Markdown
- `src/content/projects/` — project Markdown
- `src/pages/` — routes and XML endpoints
- `src/components/` and `src/layouts/` — shared presentation
- `public/` — static assets only
- `tests/public-routes.json` — permanent URL contract

## Rules

- Run `npm run verify` before opening a PR.
- Preserve existing public URLs; add new permanent routes to the URL contract.
- Author metadata in collection frontmatter, not generated HTML.
- Never edit `dist/` or commit generated build output.
