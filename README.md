# Hi, I'm Niketan 👋

I'm a software engineer at Microsoft, building AI-powered developer productivity tools that help developers ship their products and features faster. My resume is [here](https://docs.google.com/document/d/1hemqPU0I-QK_bORctt4F4RR-npnS_ZOESSLOH08g0F0).
If you want to talk Developer Experience, AI for developer productivity or cricket, I'm always up for a good chat.

🚀 **What I Do**
- Helped build the [Microsoft Developer Agent](https://devblogs.microsoft.com/microsoft365dev/build-like-microsoft-developer-agents-in-action/) — an AI system in Microsoft Teams that automates the entire PR lifecycle for Azure DevOps repositories. Featured at Microsoft Build 2025.
- Designed an [ML-based reviewer assignment system](https://www.niketansrane.com/blogs/teaching-machines-find-right-reviewers/) that serves 5,000+ developers and 20K+ pull requests across 1,000+ reviewer teams, using historical patterns, expertise, and geographic load balancing.
- Built [Shanashma](https://github.com/niketansrane/shanashma) — a Claude Code plugin marketplace. Its first plugin, ado-flow, brings Azure DevOps workflows (work items, PRs, pipelines) into your terminal.


💻 **Tech Stack**
- Python, C#, Django, FastAPI
- Azure (Cosmos DB, OpenAI, Active Directory)
- OAuth 2.0, OpenID Connect
- Machine Learning (traditional ML + LLMs)
- Event-driven architectures

📝 **Recent Writing**
<!-- POSTS:START id="recent-writing" -->
- [Understanding 2>&1 in 3 Minutes](https://www.niketansrane.com/blogs/understanding-2-and-1-bash-redirection/) - Breaking down what command > output.log 2>&1 actually means—file descriptors, stdout vs stderr, and useful patterns like splitting streams and /dev/null
- [The Workflow I've Settled On for AI-Assisted Development](https://www.niketansrane.com/blogs/workflow-ai-assisted-development/) - Using Copilot as a sounding board, separating data from presentation, and turning successful workflows into reusable skills—how AI changed the way I think, not just how I write code
- [Returning to Myself](https://www.niketansrane.com/blogs/personal/returning-to-myself/) - A visit back home after two years, rediscovering the people who shaped me, the gestures that feel bigger with age, and a sense of belonging I had almost forgotten
- [Shanashma - A Claude Code Plugin Marketplace for Azure DevOps](https://www.niketansrane.com/blogs/shanashma-claude-code-plugin-azure-devops/) - Building a Claude Code plugin with persistent configuration to solve the multi-project Azure DevOps workflow problem, packaged as a shareable plugin marketplace
- [Building a Claude Agent for Continuous Codebase Improvement](https://www.niketansrane.com/blogs/claude-agent-continuous-codebase-improvement/) - Building a Claude sub-agent workflow to continuously analyze and improve codebases with small, incremental changes—using a finder, implementer, and reviewer pattern
<!-- POSTS:END id="recent-writing" -->

🛠️ **Projects**
- [Shanashma](https://github.com/niketansrane/shanashma) — A Claude Code plugin marketplace. Ships with ado-flow, a plugin that brings Azure DevOps workflows (work items, PRs, pipelines) into your terminal.
- [Netflix Ratings Overlay](https://github.com/niketansrane/movie-ratings-extension) — Chrome extension that shows IMDb & Rotten Tomatoes ratings on Netflix posters on hover. Built with Manifest V3, OMDb API, smart title matching, and local caching.

🌐 **Find Me**
- 🔗 Website: [niketansrane.com](https://www.niketansrane.com)
- 💼 LinkedIn: [linkedin.com/in/niketanrane](https://linkedin.com/in/niketanrane)
- 🐦 Twitter: [@niketansrane](https://twitter.com/niketansrane)
- 📧 Email: niketan.iiita@gmail.com
- ☕ Buy Me a Coffee: [buymeacoffee.com/niketansrane](https://buymeacoffee.com/niketansrane)

---

### About This Repo

This repository is my personal website—a minimalist, Ubuntu-inspired blog where I write about developer productivity, authentication systems, machine learning, and building tools that make engineers' lives easier.

The site is being migrated incrementally to [Astro](https://astro.build). Astro renders the homepage from `src/` while unchanged legacy pages live in `public/`; `npm run build` combines both into the deployable `dist/` directory.

**Live at**: [niketansrane.com](https://www.niketansrane.com)

### Local development

```sh
npm install       # install Astro
npm run dev       # development server at http://localhost:4321
npm run build     # generate legacy listings and build dist/
npm run preview   # serve the production build locally
npm run verify    # build and test the deployable output
```

Never edit `dist/` directly—it is recreated by every production build.

### Rich Markdown content

Posts that contain Mermaid diagrams declare `mermaid: true` in frontmatter and use ordinary fenced blocks:

````md
```mermaid
flowchart LR
  Browser --> Server
```
````

A Remark plugin preserves those definitions during the build, and a browser-side renderer is loaded only for posts that opt in.

### Authoring a new post

New articles are Markdown files in Astro's validated `posts` content collection. During the incremental migration, `content/posts.json` still supplies shared listing metadata for the homepage, legacy blog index, sitemap, RSS feed, and README. Never edit generated listings by hand.

```sh
# Scaffold a validated src/content/posts/<slug>.md article + listing metadata
npm run new-post -- \
  --slug my-post-slug \
  --title "My Post Title" \
  --excerpt "Short summary used on listings and meta tags." \
  --reading "5 min read" \
  --category technical \
  --tags "AI, Developer Experience"

# Add --mermaid when the post contains Mermaid fences

# Edit src/content/posts/<slug>.md to write the post

# After changing post metadata, generate and build the site
npm run build

# CI-friendly source drift check
npm run check
```

The build refuses to run if a post listed in `posts.json` has neither a migrated Markdown source nor a legacy HTML page—broken links cannot ship. Astro also validates Markdown frontmatter against `src/content.config.ts`.

### Verifying public URLs

Run the phase verification before opening or merging a pull request:

```sh
npm run verify
```

`tests/public-routes.json` is the backward-compatibility contract. The tests ensure every URL in it still maps to a deployable file, every post is represented in the contract, and links or assets referenced by published HTML resolve locally. Add new permanent routes to the contract; do not remove old routes without adding and testing an intentional redirect.
