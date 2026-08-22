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
- Browse the latest articles at [niketansrane.com/blogs](https://www.niketansrane.com/blogs/).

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

The site is built with [Astro](https://astro.build). Markdown frontmatter is the single source for article pages, the homepage, Writing archive, RSS feed, and sitemap. All routes use shared Astro layouts and components; `public/` contains only passthrough assets such as CSS, images, scripts, and `robots.txt`. `npm run build` combines everything into the deployable `dist/` directory.

**Live at**: [niketansrane.com](https://www.niketansrane.com)

### Local development

```sh
npm install       # install Astro
npm run dev       # development server at http://localhost:4321
npm run build     # validate content and build dist/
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

Articles are Markdown files in Astro's validated `posts` content collection. Their frontmatter drives every article listing and discovery artifact, so metadata is authored only once.

```sh
# Scaffold a validated article and add its permanent URL contract
npm run new-post -- \
  --slug my-post-slug \
  --title "My Post Title" \
  --excerpt "Short summary used on listings and meta tags." \
  --reading "5 min read" \
  --category technical \
  --tags "AI, Developer Experience"

# Add --mermaid when the post contains Mermaid fences

# Edit src/content/posts/<slug>.md to write the post

# Build and run the full compatibility suite
npm run verify
```

Astro validates every article's frontmatter against `src/content.config.ts`. The scaffold also records each new route in `tests/public-routes.json`, making its URL part of the backward-compatibility contract.

### Verifying public URLs

Run the phase verification before opening or merging a pull request:

```sh
npm run verify
```

`tests/public-routes.json` is the backward-compatibility contract. The tests ensure every URL in it still maps to a deployable file, every post is represented in the contract, and links or assets referenced by published HTML resolve locally. Add new permanent routes to the contract; do not remove old routes without adding and testing an intentional redirect.
