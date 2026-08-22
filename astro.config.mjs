import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { remarkMermaid } from "./src/plugins/remark-mermaid.mjs";

export default defineConfig({
  site: "https://www.niketansrane.com",
  output: "static",
  trailingSlash: "always",
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMermaid],
    }),
    shikiConfig: {
      theme: "github-dark-high-contrast",
    },
  },
});
