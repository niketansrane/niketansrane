import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Tests inspect the generated deployment artifact, not the authoring source.
const ROOT = resolve(process.env.SITE_OUTPUT_DIR ?? join(PROJECT_ROOT, "dist"));
const SITE_ORIGIN = "https://www.niketansrane.com";
const PLATFORM_PATHS = ["/_vercel/"];
const contract = JSON.parse(
  await readFile(new URL("./public-routes.json", import.meta.url), "utf8"),
);

function routeToFile(route) {
  const url = new URL(route, SITE_ORIGIN);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === "/") return join(ROOT, "index.html");
  if (pathname.endsWith("/")) {
    return join(ROOT, pathname.slice(1), "index.html");
  }
  return join(ROOT, pathname.slice(1));
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function findHtmlFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if ([".git", "node_modules", "templates", "tests"].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await findHtmlFiles(path)));
    if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

function fileToRoute(file) {
  const rel = relative(ROOT, file).split(sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

function referencesIn(html) {
  return [...html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)].map(
    (match) => match[1],
  );
}

function localPath(reference, pageRoute) {
  if (
    !reference ||
    reference.startsWith("#") ||
    reference.startsWith("mailto:") ||
    reference.startsWith("tel:") ||
    reference.startsWith("data:") ||
    reference.startsWith("javascript:")
  ) {
    return null;
  }

  const url = new URL(reference, new URL(pageRoute, SITE_ORIGIN));
  if (url.origin !== SITE_ORIGIN) return null;
  if (PLATFORM_PATHS.some((prefix) => url.pathname.startsWith(prefix))) return null;
  return url.pathname;
}

test("every backward-compatible public URL maps to a deployable file", async (t) => {
  for (const route of contract.routes) {
    await t.test(route, async () => {
      const file = routeToFile(route);
      assert.equal(
        await isFile(file),
        true,
        `${route} should resolve to ${relative(ROOT, file)}`,
      );
    });
  }
});

test("every blog post remains part of the public URL contract", async () => {
  const posts = JSON.parse(
    await readFile(join(PROJECT_ROOT, "content/posts.json"), "utf8"),
  ).posts;
  const routes = new Set(contract.routes);

  for (const post of posts) {
    const route = `/blogs/${post.path}/`;
    assert.equal(routes.has(route), true, `${route} is missing from tests/public-routes.json`);
  }
});

test("the shared header does not render the removed role subtitle", async () => {
  const htmlFiles = await findHtmlFiles(ROOT);
  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    assert.doesNotMatch(
      html,
      /<p\s+class=["']subtitle["'][^>]*>/i,
      `${fileToRoute(file)} still renders the old header subtitle`,
    );
  }
});

test("every post is now an Astro Markdown source without competing legacy HTML", async () => {
  const posts = JSON.parse(
    await readFile(join(PROJECT_ROOT, "content/posts.json"), "utf8"),
  ).posts;

  for (const post of posts) {
    const markdown = join(PROJECT_ROOT, "src/content/posts", `${post.path}.md`);
    const legacy = join(PROJECT_ROOT, "public/blogs", post.path, "index.html");
    assert.equal(await isFile(markdown), true, `missing Markdown source for ${post.path}`);
    assert.equal(await isFile(legacy), false, `legacy HTML still competes with ${post.path}`);
  }
});

test("Mermaid markup and runtime are emitted only for diagram articles", async () => {
  const diagramRoutes = new Map([
    ["/blogs/understanding-2-and-1-bash-redirection/", 3],
    ["/blogs/teaching-machines-find-right-reviewers/", 1],
  ]);

  for (const [route, expectedDiagrams] of diagramRoutes) {
    const html = await readFile(routeToFile(route), "utf8");
    assert.equal(
      (html.match(/<pre class="mermaid" data-mermaid/g) ?? []).length,
      expectedDiagrams,
      `${route} should preserve its Mermaid definitions`,
    );
    assert.match(html, /src="\/_astro\/Mermaid\.astro_[^"]+\.js"/);
  }

  const ordinaryPost = await readFile(
    routeToFile("/blogs/workflow-ai-assisted-development/"),
    "utf8",
  );
  assert.doesNotMatch(ordinaryPost, /<pre class="mermaid"/);
  assert.doesNotMatch(ordinaryPost, /\/_astro\/Mermaid\.astro_/);
});

test("all internal links and assets in published HTML resolve", async (t) => {
  const htmlFiles = await findHtmlFiles(ROOT);

  for (const file of htmlFiles) {
    const pageRoute = fileToRoute(file);
    const html = await readFile(file, "utf8");

    await t.test(pageRoute, async () => {
      for (const reference of referencesIn(html)) {
        const pathname = localPath(reference, pageRoute);
        if (!pathname) continue;

        const target = routeToFile(pathname);
        assert.equal(
          await isFile(target),
          true,
          `${pageRoute} references missing ${reference} (${relative(ROOT, target)})`,
        );
      }
    });
  }
});
