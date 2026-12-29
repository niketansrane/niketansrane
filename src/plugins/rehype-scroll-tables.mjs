import { SKIP, visit } from "unist-util-visit";

// Keep tables semantic while giving narrow screens a keyboard-scrollable region.
export function rehypeScrollTables() {
  return (tree) => {
    visit(tree, { type: "element", tagName: "table" }, (table, index, parent) => {
      if (!parent || index == null) return;
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-scroll"], tabIndex: 0, role: "region", ariaLabel: "Scrollable table" },
        children: [table],
      };
      return [SKIP, index + 1];
    });
  };
}
