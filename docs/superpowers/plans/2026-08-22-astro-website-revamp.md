# Astro Website Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Revamp `niketansrane.com` into an Astro v5 static site with MDX, React interactive islands, Mermaid diagrams, KaTeX math typesetting, and an enhanced `npm run new-post` CLI, while strictly preserving 100% backward compatibility for all existing URLs and the Ubuntu/terminal-inspired design.

**Architecture:** Astro in SSG mode (`output: 'static'`) with Zod-validated Content Collections for `.mdx` blogs. Reusable Astro layouts handle the head/meta, theme persistence, and header/footer. Dynamic catch-all route `src/pages/blogs/[...slug].astro` renders all technical and personal posts at their historical URLs. Interactive widgets are written in React (`src/components/interactive/`) and loaded with `client:visible`.

**Tech Stack:** Astro v5, `@astrojs/mdx`, `@astrojs/react`, React 19, `@astrojs/sitemap`, `@astrojs/rss`, `remark-math`, `rehype-katex`, `shiki`, Node.js.

**Spec:** [docs/superpowers/specs/2026-08-22-astro-website-revamp-design.md](file:///C:/Users/niket/projects/niketansrane/docs/superpowers/specs/2026-08-22-astro-website-revamp-design.md)

## Global Constraints
- All 8 existing blog post URLs must resolve identically:
  - `/blogs/understanding-2-and-1-bash-redirection/`
  - `/blogs/workflow-ai-assisted-development/`
  - `/blogs/personal/returning-to-myself/`
  - `/blogs/shanashma-claude-code-plugin-azure-devops/`
  - `/blogs/claude-agent-continuous-codebase-improvement/`
  - `/blogs/teaching-machines-find-right-reviewers/`
  - `/blogs/understanding-authentication-openid/`
  - `/blogs/understanding-authentication-oauth/`
- Top-level routes must resolve identically: `/`, `/about/`, `/blogs/`, `/feed.xml`, `/sitemap.xml`, `/robots.txt`, `/favicon.svg`.
- The 3-way theme toggle (`dark`, `light`, `sublime`) must be preserved without flash on reload.
- Vercel Web Analytics must remain functional on all pages.
- Standard static reading pages must ship 0 KB client-side JavaScript.

---

### Task 1: Package Dependencies and Astro Configuration

**Files:**
- Create: `astro.config.mjs`
- Create: `tsconfig.json`
- Modify: `package.json`
- Modify: `vercel.json`

**Interfaces:**
- Produces: Astro build configuration with MDX, React, Sitemap, and remark/rehype plugins.

- [ ] **Step 1: Update package.json with Astro dependencies and scripts**

```json
{
  "name": "niketansrane-site",
  "version": "2.0.0",
  "private": true,
  "type": "module",
  "description": "Personal site & blog for Niketan Rane",
  "scripts": {
    "dev": "astro dev",
    "start": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "new-post": "node scripts/new-post.mjs",
    "verify": "node scripts/verify-routes.mjs"
  },
  "dependencies": {
    "@astrojs/check": "^0.9.4",
    "@astrojs/mdx": "^4.0.8",
    "@astrojs/react": "^4.2.1",
    "@astrojs/rss": "^4.0.11",
    "@astrojs/sitemap": "^3.2.1",
    "@types/react": "^19.0.10",
    "@types/react-dom": "^19.0.4",
    "astro": "^5.3.0",
    "katex": "^0.16.21",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "rehype-katex": "^7.0.1",
    "remark-math": "^6.0.0",
    "typescript": "^5.7.3"
  }
}
```

- [ ] **Step 2: Run npm install to install dependencies**

Run: `npm install`
Expected: Dependencies installed successfully, `package-lock.json` updated.

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react",
    "baseUrl": ".",
    "paths": {
      "@components/*": ["src/components/*"],
      "@layouts/*": ["src/layouts/*"],
      "@styles/*": ["src/styles/*"]
    }
  }
}
```

- [ ] **Step 4: Create astro.config.mjs**

```javascript
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://www.niketansrane.com',
  output: 'static',
  integrations: [
    mdx({
      syntaxHighlight: 'shiki',
      shikiConfig: {
        themes: {
          dark: 'github-dark',
          light: 'github-light',
          sublime: 'monokai',
        },
        wrap: true,
      },
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    react(),
    sitemap(),
  ],
});
```

- [ ] **Step 5: Update vercel.json**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "outputDirectory": "dist"
}
```

- [ ] **Step 6: Commit changes**

```bash
git add package.json package-lock.json tsconfig.json astro.config.mjs vercel.json
git commit -m "chore: configure Astro v5 with MDX, React, Sitemap, and KaTeX"
```

---

### Task 2: Public Assets & Styles Porting

**Files:**
- Create: `public/robots.txt`
- Create: `public/favicon.svg`
- Create: `public/assets/images/...` (copy existing assets)
- Create: `src/styles/base.css`
- Create: `src/styles/site.css`
- Create: `src/styles/blog.css`

**Interfaces:**
- Produces: Base CSS styling variables (`--bg-color`, `--text-color`, `--accent-color`, `--border-color`), typography, theme palettes for dark/light/sublime, and static public assets.

- [ ] **Step 1: Copy static assets into public directory**

Copy `robots.txt`, `favicon.svg`, and `assets/images` into `public/`.

- [ ] **Step 2: Port base.css, site.css, blog.css to src/styles/**

Port `assets/css/base.css`, `assets/css/site.css`, and `blogs/blog.css` into `src/styles/`, ensuring clean CSS custom properties for:
- Dark theme (`:root` / `[data-theme="dark"]`)
- Light theme (`[data-theme="light"]`)
- Sublime theme (`[data-theme="sublime"]`)
- KaTeX typography overrides

- [ ] **Step 3: Commit styles and public assets**

```bash
git add public/ src/styles/
git commit -m "style: port base, site, and blog styles with theme tokens and public assets"
```

---

### Task 3: Content Collections Schema & Blog Migration to MDX

**Files:**
- Create: `src/content/config.ts`
- Create: `scripts/migrate-posts.mjs`
- Create: `src/content/blogs/*.mdx` (all 8 blog posts)

**Interfaces:**
- Produces: Validated `blogs` content collection containing all 8 historical posts in `.mdx` format.

- [ ] **Step 1: Create src/content/config.ts**

```typescript
import { defineCollection, z } from 'astro:content';

const blogs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    excerpt: z.string(),
    excerptHome: z.string().optional(),
    datetime: z.string(),
    dateDisplay: z.string(),
    lastmod: z.string(),
    readingTime: z.string(),
    category: z.enum(['technical', 'personal']).default('technical'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blogs };
```

- [ ] **Step 2: Create and run scripts/migrate-posts.mjs**

The migration script reads `content/posts.json` and each `blogs/<path>/index.html` file, extracts the `<article class="post-content">` body, converts code snippets and headings into clean MDX format with YAML frontmatter, and writes the output to `src/content/blogs/<path>.mdx`.

Run: `node scripts/migrate-posts.mjs`
Expected: 8 `.mdx` files created under `src/content/blogs/`.

- [ ] **Step 3: Verify all 8 MDX files validate against the schema**

Run: `npx astro check`
Expected: Type check passes with 0 errors.

- [ ] **Step 4: Commit migrated MDX content**

```bash
git add src/content/ scripts/migrate-posts.mjs
git commit -m "feat: setup content collections schema and migrate all 8 posts to MDX"
```

---

### Task 4: Layouts & Core UI Components

**Files:**
- Create: `src/components/HeadMeta.astro`
- Create: `src/components/Analytics.astro`
- Create: `src/components/ThemeToggle.astro`
- Create: `src/components/Header.astro`
- Create: `src/components/Footer.astro`
- Create: `src/components/BlogCard.astro`
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/layouts/PageLayout.astro`
- Create: `src/layouts/BlogPostLayout.astro`

**Interfaces:**
- Produces: Reusable UI layouts and components with SEO metadata, Vercel analytics, theme toggle persistence, and article reading layout.

- [ ] **Step 1: Create HeadMeta.astro and Analytics.astro**
- [ ] **Step 2: Create ThemeToggle.astro with inline theme script**
- [ ] **Step 3: Create Header.astro and Footer.astro**
- [ ] **Step 4: Create BlogCard.astro**
- [ ] **Step 5: Create BaseLayout.astro, PageLayout.astro, and BlogPostLayout.astro**
- [ ] **Step 6: Commit components and layouts**

```bash
git add src/components/ src/layouts/
git commit -m "feat: create Astro layouts, theme toggle, header/footer, and meta components"
```

---

### Task 5: Pages, Routing & RSS Feed

**Files:**
- Create: `src/pages/index.astro`
- Create: `src/pages/about.astro`
- Create: `src/pages/blogs/index.astro`
- Create: `src/pages/blogs/[...slug].astro`
- Create: `src/pages/404.astro`
- Create: `src/pages/feed.xml.ts`

**Interfaces:**
- Produces: Full static site routes preserving all URLs.

- [ ] **Step 1: Create src/pages/index.astro**
Displays hero, bio, recent writing dynamically queried from `getCollection('blogs')`, and project links.

- [ ] **Step 2: Create src/pages/about.astro**
Full bio, career journey, speaking/patents, tech stack, and experience.

- [ ] **Step 3: Create src/pages/blogs/index.astro**
All posts listing with category filter buttons ("All", "Technical", "Personal").

- [ ] **Step 4: Create src/pages/blogs/[...slug].astro**
`getStaticPaths` mapping:
```typescript
export async function getStaticPaths() {
  const posts = await getCollection('blogs');
  return posts.map((post) => ({
    params: { slug: post.slug },
    props: { post },
  }));
}
```
Renders `<BlogPostLayout>` with `<Content />`.

- [ ] **Step 5: Create src/pages/404.astro and src/pages/feed.xml.ts**
Deterministic RSS 2.0 feed generator using `@astrojs/rss`.

- [ ] **Step 6: Test build generation**

Run: `npm run build`
Expected: `dist/` directory generated with all pages.

- [ ] **Step 7: Commit pages and routing**

```bash
git add src/pages/
git commit -m "feat: implement home, about, blog index, dynamic slug routing, 404, and RSS feed"
```

---

### Task 6: Interactive React Components, Mermaid & KaTeX Support

**Files:**
- Create: `src/components/interactive/ProcessFlowVisualizer.tsx`
- Create: `src/components/Mermaid.astro`
- Create/Update MDX demo showcasing interactive features.

**Interfaces:**
- Produces: Interactive React islands, client-side Mermaid diagram rendering, and KaTeX math styling.

- [ ] **Step 1: Create interactive React widget ProcessFlowVisualizer.tsx**
An interactive visualizer demonstrating file descriptor redirection (`stdout`, `stderr`, `2>&1`) with live packet animations and interactive button triggers.

- [ ] **Step 2: Create Mermaid.astro client component**
Automatically renders `pre.mermaid` diagrams and re-renders on theme change.

- [ ] **Step 3: Verify math equations and diagrams render in MDX**
Run: `npm run build`
Expected: Build passes without warnings, equations formatted properly.

- [ ] **Step 4: Commit interactive components**

```bash
git add src/components/interactive/ src/components/Mermaid.astro
git commit -m "feat: add React interactive widget islands, Mermaid diagram support, and KaTeX styling"
```

---

### Task 7: Enhanced Authoring CLI (`new-post`) & Route Verification Suite

**Files:**
- Modify: `scripts/new-post.mjs`
- Create: `scripts/verify-routes.mjs`
- Create/Update: `README.md`

**Interfaces:**
- Produces: CLI tool to scaffold new `.mdx` posts and automated route verification script.

- [ ] **Step 1: Rewrite scripts/new-post.mjs for MDX authoring**
Prompts or accepts `--title`, `--slug`, `--category`, `--reading`, `--excerpt` and generates `src/content/blogs/[personal/]<slug>.mdx` with complete frontmatter and starter template.

- [ ] **Step 2: Create scripts/verify-routes.mjs**
Verifies that all 8 original blog URLs exist in `dist/`, along with `/`, `/about/`, `/blogs/`, `/feed.xml`, `/sitemap.xml`, `/robots.txt`, and checks that canonical tags match.

- [ ] **Step 3: Run the verification suite**

Run: `node scripts/verify-routes.mjs`
Expected: 100% of route checks pass.

- [ ] **Step 4: Update README.md with new authoring instructions**

- [ ] **Step 5: Commit CLI and verification tools**

```bash
git add scripts/ README.md
git commit -m "feat: enhance new-post CLI for MDX and add automated route verification suite"
```

---

### Task 8: Cleanup Legacy Build Scripts & Create Pull Request

**Files:**
- Cleanup: Remove obsolete root static HTML files that are now generated in `dist/` (or keep as needed for clean git repo).
- Git: Create a dedicated feature branch `feat/astro-revamp` and push for PR creation.

- [ ] **Step 1: Clean up redundant legacy files**
- [ ] **Step 2: Run full build and test checks**
Run: `npm run check; npm run build; npm run verify`
Expected: All checks pass cleanly.
- [ ] **Step 3: Commit all remaining changes to a new branch and prepare PR**
```bash
git checkout -b feat/astro-revamp
git commit -m "feat: complete Astro website revamp with MDX, React islands, and 100% URL compatibility"
```
