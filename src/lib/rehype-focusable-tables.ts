// Rehype plugin: let keyboard users scroll wide Markdown tables.
//
// Starlight's markdown.css styles every Markdown table `display: block;
// overflow: auto`, so a table wider than the content column becomes its own
// scroll container. A keyboard user can scroll it only by focusing it or
// something inside it, so a wide table with no link in it can't be scrolled
// without a mouse (axe rule `scrollable-region-focusable`, WCAG 2.1.1). This
// plugin puts `tabindex="0"` on every table at build time. Whether a table
// overflows depends on the reader's viewport, so every table gets it, not only
// the ones that overflow at desktop width.

import type { Root, Element, ElementContent } from 'hast';

function walk(node: Root | ElementContent): void {
  if (node.type === 'element' && node.tagName === 'table') {
    node.properties = node.properties ?? {};
    if (node.properties.tabIndex === undefined) node.properties.tabIndex = 0;
  }
  const children = (node as Root | Element).children;
  if (Array.isArray(children)) {
    for (const child of children) walk(child as ElementContent);
  }
}

export default function rehypeFocusableTables() {
  return (tree: Root): void => {
    walk(tree);
  };
}
