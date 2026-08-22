# Architecture Design: Astro Revamp for niketansrane.com

- **Date:** 2026-08-22
- **Author:** Niketan Rane
- **Status:** Approved for Implementation

---

## 1. Overview & Objectives

The goal of this revamp is to modernize the personal website and technical blog at `niketansrane.com` to eliminate authoring friction for new blog posts and enable rich interactive visualizations, math typesetting, and diagrams, while strictly maintaining 100% backward compatibility for all existing URLs and preserving the Ubuntu/terminal-inspired minimalist theme.

### Key Success Criteria
1. **Low Authoring Friction:** Posts are written in clean Markdown/MDX with YAML frontmatter. No raw HTML duplication or manual listing maintenance.
2. **Rich Visualizations & Interactivity:** Support for React interactive component islands (with `client:visible` hydration), Mermaid.js diagrams, KaTeX math typesetting, and Expressive Code blocks (with copy buttons and line highlights).
3. **100% Backward Compatibility:** All existing 8 post URLs (`/blogs/<slug>/` and `/blogs/personal/<slug>/`), the home page (`/`), about page (`/about/`), blogs index (`/blogs/`), RSS feed (`/feed.xml`), sitemap (`/sitemap.xml`), and `robots.txt` must resolve to identical paths.
4. **Design & Theme Fidelity:** The existing minimalist, terminal-inspired styling and 3-way theme toggle (`dark`, `light`, `sublime`) are preserved with zero theme-flicker on page load.
5. **Static Performance & Vercel Deployment:** Generates pure static HTML (`output: 'static'`) with 0 KB client-side JavaScript for standard reading pages, deploying to Vercel via `dist/`.

---

## 2. Technology Stack & Dependencies

- **Core Framework:** Astro v5 (Static Site Generation mode)
- **Content & MDX:** `@astrojs/mdx` with Astro Content Collections and Zod schemas
- **Interactive UI Framework:** `@astrojs/react` and React 19 for interactive islands
- **Code Block Highlighting:** `astro-expressive-code` or Astro Shiki with theme tokens
- **Diagrams & Math:**
  - `remark-math` and `rehype-katex` for LaTeX math typesetting
  - Client-side or Astro-integrated Mermaid diagram renderer for ` ```mermaid ` fences
- **SEO & Feeds:** `@astrojs/sitemap`, `@astrojs/rss`
- **Analytics:** Vercel Web Analytics integration
- **Package Manager / Scripts:** Node.js, `npm run dev`, `npm run build`, `npm run preview`, `npm run check`, `npm run new-post`

---

## 3. Directory Structure

```
projects/niketansrane/
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-08-22-astro-website-revamp-design.md
├── public/
│   ├── assets/
│   │   ├── images/              # og-image.png and post assets
│   │   └── ...
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── Header.astro         # Top navigation bar
│   │   ├── Footer.astro         # Bottom links & socials
│   │   ├── ThemeToggle.astro    # 3-way theme switch (Dark / Light / Sublime)
│   │   ├── BlogCard.astro       # Blog post listing card
│   │   ├── HeadMeta.astro       # SEO, OpenGraph, JSON-LD structured data
│   │   ├── Analytics.astro      # Vercel Web Analytics script
│   │   └── interactive/         # React visualization widgets (*.tsx)
│   │       └── ProcessFlowDemo.tsx # Starter interactive component
│   ├── content/
│   │   ├── config.ts            # Content collection schema (Zod)
│   │   └── blogs/               # MDX blog posts
│   │       ├── personal/
│   │       │   └── returning-to-myself.mdx
│   │       ├── understanding-2-and-1-bash-redirection.mdx
│   │       ├── workflow-ai-assisted-development.mdx
│   │       ├── shanashma-claude-code-plugin-azure-devops.mdx
│   │       ├── claude-agent-continuous-codebase-improvement.mdx
│   │       ├── teaching-machines-find-right-reviewers.mdx
│   │       ├── understanding-authentication-openid.mdx
│   │       └── understanding-authentication-oauth.mdx
│   ├── layouts/
│   │   ├── BaseLayout.astro     # Base HTML structure with theme head-script
│   │   ├── PageLayout.astro     # Home, About, and Blogs index layout
│   │   └── BlogPostLayout.astro # Article layout with reading time, meta, and typography
│   ├── pages/
│   │   ├── index.astro          # / (Home page with recent writing)
│   │   ├── about.astro          # /about/ (Bio, background, tech stack)
│   │   ├── blogs/
│   │   │   ├── index.astro      # /blogs/ (All posts with category filter)
│   │   │   └── [...slug].astro  # /blogs/<slug>/ and /blogs/personal/<slug>/
│   │   ├── 404.astro            # Custom 404 error page
│   │   └── feed.xml.ts          # RSS 2.0 feed generator
│   └── styles/
│       ├── base.css             # Theme variables, typography, resets
│       ├── site.css             # Page-level styles (Home, About)
│       ├── blog.css             # Post typography, callouts, lists
│       └── katex.min.css        # KaTeX math stylesheet
├── scripts/
│   ├── new-post.mjs             # CLI tool to scaffold new posts
│   └── migrate-posts.mjs        # Script to migrate HTML posts to MDX
├── astro.config.mjs             # Astro integrations & config
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Dependencies and npm scripts
└── vercel.json                  # Vercel outputDirectory config
```

---

## 4. Content Schema & Validation

Defined in `src/content/config.ts`:

```typescript
import { defineCollection, z } from 'astro:content';

const blogs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    excerpt: z.string(),
    excerptHome: z.string().optional(),
    datetime: z.string(),           // e.g. "2026-06" or "2026-06-29"
    dateDisplay: z.string(),        // e.g. "June 2026"
    lastmod: z.string(),            // e.g. "2026-06-29"
    readingTime: z.string(),        // e.g. "3 min read"
    category: z.enum(['technical', 'personal']).default('technical'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blogs };
```

---

## 5. URL Routing & Backward Compatibility Matrix

| Original URL | Astro Implementation | Behavior |
| :--- | :--- | :--- |
| `https://www.niketansrane.com/` | `src/pages/index.astro` | Static HTML |
| `https://www.niketansrane.com/about/` | `src/pages/about.astro` | Static HTML (`dist/about/index.html`) |
| `https://www.niketansrane.com/blogs/` | `src/pages/blogs/index.astro` | Static HTML (`dist/blogs/index.html`) |
| `https://www.niketansrane.com/blogs/understanding-2-and-1-bash-redirection/` | `src/pages/blogs/[...slug].astro` | Static HTML (`dist/blogs/understanding-2-and-1-bash-redirection/index.html`) |
| `https://www.niketansrane.com/blogs/personal/returning-to-myself/` | `src/pages/blogs/[...slug].astro` | Static HTML (`dist/blogs/personal/returning-to-myself/index.html`) |
| `https://www.niketansrane.com/feed.xml` | `src/pages/feed.xml.ts` | Static XML matching RSS 2.0 spec |
| `https://www.niketansrane.com/sitemap.xml` | `@astrojs/sitemap` | Static XML with `lastmod` and priorities |
| `https://www.niketansrane.com/robots.txt` | `public/robots.txt` | Static text file |
| `https://www.niketansrane.com/favicon.svg`| `public/favicon.svg`| Static SVG icon |

---

## 6. Visualization & Interactivity Architecture

### A. React Component Islands
- Interactive widgets are standard React `.tsx` components in `src/components/interactive/`.
- Embedded in MDX using standard JSX syntax:
  ```mdx
  import { ProcessFlowVisualizer } from '../../components/interactive/ProcessFlowVisualizer';

  <ProcessFlowVisualizer client:visible />
  ```
- Uses `client:visible` for deferred loading when scrolled into viewport or `client:load` for immediate hydration.

### B. Mermaid.js Diagrams
- Code fences with language `mermaid` are automatically rendered into responsive SVG diagrams.
- Theme listener updates diagram themes dynamically when switching between Dark, Light, and Sublime themes.

### C. KaTeX Equations
- Math syntax parsed by `remark-math` and compiled by `rehype-katex`.
- KaTeX stylesheet bundled locally so math renders with zero external CDN dependencies.

### D. Code Blocks & Syntax Highlighting
- Handled by Astro Expressive Code / Shiki.
- Copy button, line numbers, line highlighting, and file title headers.

---

## 7. Migration & Verification Strategy

1. **Migration Tool (`scripts/migrate-posts.mjs`):** Extracts article body from existing 8 `blogs/**/index.html` files, merges metadata from `content/posts.json`, and writes `.mdx` files into `src/content/blogs/`.
2. **Route Verification Suite:** A verification script compares all 8 blog URLs, feeds, and root paths to guarantee identical routing and complete HTML output in `dist/`.
3. **Vercel Config:** `vercel.json` updated with `{ "outputDirectory": "dist" }`.

---

## 8. Authoring Workflow (`npm run new-post`)

CLI script accepts flags or prompts interactively:
- Title, category (technical/personal), reading time, excerpt, tags.
- Generates `src/content/blogs/[personal/]<slug>.mdx` with pre-filled frontmatter and sample MDX structure.
- Running `npm run dev` instantly renders changes with Hot Module Replacement.
