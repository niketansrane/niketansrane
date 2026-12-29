# AGENTS.md

## Scope and safety

- This is the public source for the personal site at `https://www.niketansrane.com`, built with Astro. Make focused source changes; do not duplicate the README.
- Keep this guide current when useful, verified repository-specific guidance is discovered or existing conventions change. Integrate it concisely, remove stale guidance, and exclude transient task status or session history.
- Use only the personal GitHub account `@niketansrane` and personal git credentials, never corporate credentials. For GitHub reads in PowerShell, set process-local `GH_TOKEN` from `COPILOT_GH_ACCOUNT_github_2E_com_niketansrane` and `GH_HOST` to `github.com`; verify `gh api user --jq .login` returns `niketansrane`. Never print or persist token values; stop if the personal token is unavailable or the identity differs.
- Never push corporate-related information, internal hosts, corporate package feeds, secrets, or confidential content. Inspect outgoing diffs and commits before publishing. Keep credentials, machine-specific paths, and session history out of tracked files.
- `.npmrc` selects `https://registry.npmjs.org/`. Use the public npm registry for dependency changes and inspect lockfile changes so corporate feed URLs cannot enter `package-lock.json`.
- A request to edit files is not permission to push, open a PR, or deploy. Perform publishing actions only when requested.

## Source of truth

- `src/content/posts/`: article Markdown, including nested personal posts. `src/content/projects/`: project Markdown. Metadata belongs in collection frontmatter, not generated HTML.
- `src/content.config.ts`: authoritative frontmatter schemas. The loaders match Markdown and MDX, but no MDX integration is configured; follow existing `.md` authoring.
- `src/lib/posts.ts` and `src/lib/projects.ts`: shared collection filtering, sorting, and URL helpers. Reuse these instead of maintaining separate content lists.
- `src/pages/`: Astro routes and generated `feed.xml` / `sitemap.xml` endpoints. Post and project detail pages use `[...slug].astro`; standalone pages include home, About, projects, and 404.
- `src/components/` and `src/layouts/`: shared presentation, metadata, and structured data. `BaseHead.astro` owns canonical/social metadata; post/project layouts consume frontmatter.
- `public/`: static assets copied as-is, not competing page HTML. Shared styles are in `public/assets/css/`, article styles in `public/blogs/blog.css`, browser scripts in `public/js/`, and images/media in `public/assets/images/`.
- `scripts/new-post.mjs`: post scaffolder. `tests/public-routes.json`: permanent URL contract. `tests/site.test.mjs`: built-site integrity checks.
- Never edit `dist/` or commit generated build output. `dist/`, `.astro/`, and `node_modules/` are generated/ignored.

## Authoring posts and projects

- Posts require `slug`, `title`, `description`, `excerpt`, `pubDate`, `readingTime`, and `category` (`technical` or `personal`). Use an ISO date such as `2026-11-15` and an explicit reading-time string such as `"5 min read"`.
- Optional post fields: `excerptHome`, `tags` (default `[]`), `image`, `imageAlt`, `mermaid` (default `false`), and `draft` (default `false`). `description` supplies page metadata; `excerpt` supplies summaries/RSS; `excerptHome` can shorten the homepage summary.
- Published posts exclude drafts and sort newest-first by `pubDate`; future dates are not a scheduling mechanism. The current tests enumerate **all** Markdown posts for contract, archive, RSS, and sitemap coverage, so a tracked draft will not satisfy `verify` merely because its route is hidden.
- Before opening a PR, preview changed pages at a narrow width and in each theme. Check long links, inline code, tables, media, descriptive link text, and heading order. Reuse shared layouts and styles rather than introducing page-specific overrides.
- Prefer the existing scaffolder:

```sh
npm run new-post -- --slug my-post --title "My Post" --excerpt "Short summary." --reading "5 min read"
```

- Scaffolding writes a `.md` file with `draft: false` and adds its permanent route to the contract. Supported options include `--category`, `--date`, `--path`, `--tags` (comma-separated), `--description`, `--excerpt-home`, `--image`, `--image-alt`, and `--mermaid`. Personal posts default to `personal/<slug>`; `--path` sets both the content path and frontmatter slug. Replace the placeholder body before publishing.
- Projects require `slug`, `title`, `description`, `kind`, and `repository` (a valid URL). Optional fields: `stack` (default `[]`), `status` (`active`, `archived`, or `work-in-progress`; default `active`), `featured` (default `false`), `order` (default `0`), `image`, and `imageAlt`.
- Projects sort by descending `order`, then title. `featured` controls the featured selection; `status` does not hide a project. Add new project Markdown manually and record `/projects/<slug>/` in the URL contract.

## Assets, diagrams, and video

- Reference public assets with root-relative URLs such as `/assets/images/<slug>/cover.png`; do not include `public` in URLs. Group article-specific media under its slug and use descriptive image alt text.
- Frontmatter `image` / `imageAlt` supplies preview metadata, not an automatic body illustration; embed body images separately. The shared social-preview fallback is `/assets/images/og-image.png` (1200 x 630), and the head currently declares those dimensions for social images.
- For post diagrams, use fenced `mermaid` blocks **and** `mermaid: true` in frontmatter. `src/plugins/remark-mermaid.mjs` preserves definitions as escaped `pre.mermaid`; `src/components/Mermaid.astro` lazily imports the local npm package, uses strict security, and re-renders on theme changes. Project layouts do not currently include this runtime.
- Follow existing inline HTML video conventions: local `.mp4` `src`, a static `poster`, `autoplay loop muted playsinline controls`, responsive width/height, and a descriptive `aria-label`. Keep controls and the poster fallback; do not replace this with an external player or autoplay audio.
- Visually check diagrams, videos, and theme behavior in the browser: build tests verify emitted markup, not Mermaid rendering or video playback.

## Permanent URLs

- `astro.config.mjs` sets the canonical origin, static output, and `trailingSlash: "always"`. Frontmatter `slug`, not the Markdown filename, defines `/blogs/<slug>/` and `/projects/<slug>/`; nested slugs are supported.
- Preserve existing public URLs, including `/404.html`, `/feed.xml`, `/sitemap.xml`, and `/robots.txt`. Add new permanent routes to `tests/public-routes.json`; never remove an existing route without an explicitly intended, tested redirect. Current contract tests expect deployable files, so a platform-only redirect is not automatically covered.
- Do not add legacy HTML under `public/blogs/`, `public/about/`, or `public/projects/` to override Astro routes. Archives, RSS, and sitemap derive content from collections; update their source logic rather than generated files.

## Local commands and validation

Use Node `>=22.12.0` (`package.json`); CI currently uses Node 26. Run commands from the repository root.

```sh
npm ci
npm run dev
npm run verify
```

- `npm run build`: `astro build`, generating the static deployment artifact in `dist/`.
- `npm run preview`: serve an existing build locally; build first.
- `npm test`: `node --test tests/*.test.mjs`, inspecting an existing `dist/` by default. `SITE_OUTPUT_DIR` can select another artifact directory; tests also read repository source.
- `npm run verify`: `npm run build && npm test`. Run it after content, route, asset, or code changes and **before opening a PR**; standalone `npm test` against stale output is not sufficient.
- Build tests cover permanent routes, collection coverage, local links/assets, and selected markup invariants. They do not verify remote links, platform analytics, deployment, or media playback. There are no dedicated lint/type-check scripts; do not invent commands or claim build is a separate type check.
- After `npm ci`, run `npx playwright install chromium` and `git config --local core.hooksPath .githooks` once per checkout. The pre-commit hook runs `npm run verify` and then `npm run test:browser` against the working tree; a failed check blocks the local commit. Keep unrelated unstaged edits out of the working tree if you need the checks to reflect only the staged changes.
- The browser suite previews `dist/` and checks narrow layout, headings, social images, skip navigation, filters, theme persistence, and representative text contrast. To run it manually, use `npm run verify` followed by `npm run test:browser`. Open `playwright-report/` with `npx playwright show-report` for screenshots and failure traces.
- `tests/browser/site.spec.mjs` annotates narrowly scoped, pre-existing UI defects. Run `SITE_STRICT_UI=1 npm run test:browser` to see unwaived failures; remove the corresponding exceptions as issues are fixed. Review screenshots are not pixel baselines.

## CI and production deployment

- `.github/workflows/check.yml` runs on PRs targeting `main` and pushes to `main`. Its `build-check` job uses Ubuntu and Node 26, runs `npm ci` and `npm run verify`, installs Chromium, and tests the built site. It uploads the `browser-report` artifact with review screenshots and failure traces.
- CI does not deploy to Vercel. A green check is not evidence that production deployed, and the repository does not establish that the check is required for merging or that Vercel waits for it.
- `vercel.json` sets only `outputDirectory: "dist"`. The source declares Astro static output and `npm run build`; there is no server adapter or repository-defined Vercel install/build-command override.
- Confirmed deployment evidence shows a `main` commit successfully deployed to production in the Vercel project `niketansrane`, with `https://www.niketansrane.com/` responding successfully. Treat this as the observed production path, not permission to trigger it.
- Vercel Git integration/trigger rules, configured production branch, root directory, effective install/build commands and Node version, environment variables, domain/DNS settings, deployment protection, and GitHub branch protections/required checks are external settings not established by this checkout. Inspect authorized personal-account settings if a task requires them; do not guess or copy secret values into documentation.
- `BaseHead.astro` requests `/_vercel/insights/script.js`; tests exempt `/_vercel/` paths because Vercel serves them. This script reference alone does not establish that analytics is enabled in the dashboard.
- For an authorized deployment, verify GitHub CI, the Vercel production deployment's commit SHA/status, and the live site separately. Do not equate a local build, a push, or passing CI with production success.
