import type { APIContext } from "astro";
import { getProjects, projectUrl } from "../lib/projects";
import { getPublishedPosts, machineDate, postUrl } from "../lib/posts";

interface SitemapEntry {
  path: string;
  changefreq: "weekly" | "monthly";
  priority: string;
  lastmod?: string;
}

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  const projects = await getProjects();
  const site = context.site ?? new URL("https://www.niketansrane.com");
  const newestDate = machineDate(posts[0].data.pubDate);
  const entries: SitemapEntry[] = [
    { path: "/", lastmod: newestDate, changefreq: "weekly", priority: "1.0" },
    { path: "/about/", changefreq: "monthly", priority: "0.8" },
    { path: "/blogs/", lastmod: newestDate, changefreq: "weekly", priority: "0.9" },
    { path: "/projects/", changefreq: "monthly", priority: "0.8" },
    ...posts.map((post) => ({
      path: postUrl(post),
      lastmod: machineDate(post.data.pubDate),
      changefreq: "monthly" as const,
      priority: post.data.category === "personal" ? "0.8" : "0.9",
    })),
    ...projects.map((project) => ({
      path: projectUrl(project),
      changefreq: "monthly" as const,
      priority: "0.8",
    })),
  ];

  const urls = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${new URL(entry.path, site).href}</loc>${lastmod}\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`;
    })
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
