import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { remarkMermaid } from "./src/plugins/remark-mermaid.mjs";
import { rehypeScrollTables } from "./src/plugins/rehype-scroll-tables.mjs";

export default defineConfig({
  site: "https://www.niketansrane.com",
  output: "static",
  trailingSlash: "always",
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMermaid],
      rehypePlugins: [rehypeScrollTables],
    }),
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
      defaultColor: "light",
    },
  },
});
