#!/usr/bin/env node
// Scaffolds a validated Astro Markdown post and records its permanent URL.
//
// Usage:
//   npm run new-post -- --slug my-post --title "My Post" \
//     --excerpt "Short summary." --reading "5 min read" \
//     [--category technical|personal] [--date 2026-07-15] \
//     [--path optional/path/override] [--tags "AI, Developer Experience"] \
//     [--image /assets/images/cover.png] [--image-alt "Cover description"] \
//     [--mermaid]

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (!argument.startsWith("--")) continue;
    const key = argument.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else {
      out[key] = true;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const required = ["slug", "title", "excerpt", "reading"];
const missing = required.filter((key) => !args[key] || args[key] === true);
if (missing.length) {
  console.error(`Missing required flag(s): ${missing.map((key) => `--${key}`).join(", ")}`);
  process.exit(1);
}

const category = args.category || "technical";
if (!["technical", "personal"].includes(category)) {
  console.error('Category must be either "technical" or "personal".');
  process.exit(1);
}

const slug = String(args.slug);
const postPath = String(
  args.path || (category === "personal" ? `personal/${slug}` : slug),
);
if (!/^[a-z0-9][a-z0-9/-]*$/.test(postPath)) {
  console.error(`Invalid path "${postPath}". Use lowercase letters, digits, hyphens, and slashes.`);
  process.exit(1);
}

const pathParts = postPath.split("/");
const fileName = pathParts.pop();
const contentDir = resolve(ROOT, "src/content/posts", ...pathParts);
const postFile = resolve(contentDir, `${fileName}.md`);
const postMdxFile = resolve(contentDir, `${fileName}.mdx`);
const route = `/blogs/${postPath}/`;
if (existsSync(postFile) || existsSync(postMdxFile)) {
  console.error(`Refusing to overwrite existing post route: ${route}`);
  process.exit(1);
}

const contractPath = resolve(ROOT, "tests/public-routes.json");
const contract = JSON.parse(await readFile(contractPath, "utf8"));
if (contract.routes.includes(route)) {
  console.error(`The public URL contract already contains ${route}`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const tags = String(args.tags || "")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);
const description = String(args.description || args.excerpt);
const frontmatter = [
  "---",
  `slug: ${JSON.stringify(postPath)}`,
  `title: ${JSON.stringify(args.title)}`,
  `description: ${JSON.stringify(description)}`,
  `excerpt: ${JSON.stringify(args.excerpt)}`,
  ...(args["excerpt-home"]
    ? [`excerptHome: ${JSON.stringify(args["excerpt-home"])}`]
    : []),
  `pubDate: ${args.date || today}`,
  `readingTime: ${JSON.stringify(args.reading)}`,
  `category: ${category}`,
  tags.length
    ? `tags:\n${tags.map((tag) => `  - ${JSON.stringify(tag)}`).join("\n")}`
    : "tags: []",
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
contract.routes.push(route);
await writeFile(contractPath, `${JSON.stringify(contract, null, 2)}\n`, "utf8");

console.log(`Created ${postFile.slice(ROOT.length + 1)}`);
console.log(`Added ${route} to tests/public-routes.json`);
console.log("Run npm run verify before publishing.");
