#!/usr/bin/env node
// Scaffolds a new Astro Markdown post, adds its listing metadata to
// content/posts.json, and regenerates the legacy indexes.
//
// Usage:
//   npm run new-post -- --slug my-post --title "My Post" \
//     --excerpt "Short summary." --reading "5 min read" \
//     [--category technical|personal] [--datetime 2026-07] \
//     [--date-display "July 2026"] [--lastmod 2026-07-15] \
//     [--path optional/path/override] [--tags "AI, Developer Experience"]
//     [--image /assets/images/cover.png] [--image-alt "Cover description"]
//     [--mermaid]

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PUBLIC_ROOT = resolve(ROOT, "public");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        out[key] = next;
        i++;
      } else {
        out[key] = true;
      }
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

const required = ["slug", "title", "excerpt", "reading"];
const missing = required.filter((k) => !args[k] || args[k] === true);
if (missing.length) {
  console.error(`Missing required flag(s): ${missing.map((k) => "--" + k).join(", ")}`);
  console.error("Example:");
  console.error('  npm run new-post -- --slug my-post --title "My Post" --excerpt "Summary." --reading "5 min read"');
  process.exit(1);
}

const slug = args.slug;
const category = args.category || "technical";
const path = args.path || (category === "personal" ? `personal/${slug}` : slug);

if (!/^[a-z0-9][a-z0-9/-]*$/.test(path)) {
  console.error(`Invalid path "${path}". Use lowercase letters, digits, hyphens, slashes.`);
  process.exit(1);
}

const now = new Date();
const yyyyMm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const yyyyMmDd = `${yyyyMm}-${String(now.getDate()).padStart(2, "0")}`;
const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const defaultDisplay = `${months[now.getMonth()]} ${now.getFullYear()}`;

const post = {
  slug,
  path,
  title: args.title,
  datetime: args.datetime || yyyyMm,
  dateDisplay: args["date-display"] || defaultDisplay,
  lastmod: args.lastmod || yyyyMmDd,
  readingTime: args.reading,
  category,
  excerpt: args.excerpt,
};

const pathParts = path.split("/");
const fileName = pathParts.pop();
const contentDir = resolve(ROOT, "src/content/posts", ...pathParts);
const postFile = resolve(contentDir, `${fileName}.md`);
const postMdxFile = resolve(contentDir, `${fileName}.mdx`);
const legacyFile = resolve(PUBLIC_ROOT, "blogs", path, "index.html");
if (existsSync(postFile) || existsSync(postMdxFile) || existsSync(legacyFile)) {
  console.error(`Refusing to overwrite existing post route: /blogs/${path}/`);
  process.exit(1);
}

const tags = String(args.tags || args.keywords || "")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);
const frontmatter = [
  "---",
  `slug: ${JSON.stringify(post.path)}`,
  `title: ${JSON.stringify(post.title)}`,
  `description: ${JSON.stringify(post.excerpt)}`,
  `pubDate: ${post.lastmod}`,
  `readingTime: ${JSON.stringify(post.readingTime)}`,
  `category: ${post.category}`,
  tags.length ? `tags:\n${tags.map((tag) => `  - ${JSON.stringify(tag)}`).join("\n")}` : "tags: []",
  ...(args.image ? [`image: ${JSON.stringify(args.image)}`] : []),
  ...(args["image-alt"] ? [`imageAlt: ${JSON.stringify(args["image-alt"])}`] : []),
  ...(args.mermaid ? ["mermaid: true"] : []),
  "draft: false",
  "---",
  "",
  "Write the article here.",
  "",
].join("\n");

await mkdir(contentDir, { recursive: true });
await writeFile(postFile, frontmatter, "utf8");
console.log(`Created ${postFile.slice(ROOT.length + 1)}`);

// Insert into content/posts.json at the top (newest first).
const postsPath = resolve(ROOT, "content/posts.json");
const data = JSON.parse(await readFile(postsPath, "utf8"));
if (data.posts.some((p) => p.path === post.path)) {
  console.error(`Post with path "${post.path}" already exists in posts.json.`);
  process.exit(1);
}
data.posts.unshift(post);
await writeFile(postsPath, JSON.stringify(data, null, 2) + "\n", "utf8");
console.log(`Added entry to content/posts.json`);

// Run the build to regenerate listings.
const result = spawnSync(process.execPath, [resolve(__dirname, "build.mjs")], {
  stdio: "inherit",
  cwd: ROOT,
});
process.exit(result.status ?? 0);
