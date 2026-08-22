import { visit } from "unist-util-visit";

/**
 * Keep Mermaid fences out of syntax highlighting and mark them for the
 * browser-side renderer in src/components/Mermaid.astro.
 */
export function remarkMermaid() {
  return (tree) => {
    visit(tree, "code", (node, index, parent) => {
      if (node.lang !== "mermaid" || !parent || index == null) return;

      const definition = node.value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

      parent.children[index] = {
        type: "html",
        value: `<pre class="mermaid" data-mermaid>${definition}</pre>`,
      };
    });
  };
}

export default remarkMermaid;
