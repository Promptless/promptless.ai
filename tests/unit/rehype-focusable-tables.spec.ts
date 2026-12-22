import assert from 'node:assert/strict';
import test from 'node:test';
import type { Root, Element } from 'hast';
import rehypeFocusableTables from '../../src/lib/rehype-focusable-tables';

function el(tagName: string, properties: Record<string, unknown> = {}, children: Element[] = []): Element {
  return { type: 'element', tagName, properties, children } as Element;
}

function run(tree: Root): Root {
  rehypeFocusableTables()(tree);
  return tree;
}

test('tables, including nested ones, become keyboard-focusable', () => {
  const top = el('table');
  const nested = el('table');
  run({ type: 'root', children: [top, el('div', {}, [el('section', {}, [nested])])] } as Root);
  assert.equal(top.properties.tabIndex, 0);
  assert.equal(nested.properties.tabIndex, 0);
});

test('an existing tabindex is kept', () => {
  const table = el('table', { tabIndex: -1 });
  run({ type: 'root', children: [table] } as Root);
  assert.equal(table.properties.tabIndex, -1);
});

test('other elements are left untouched', () => {
  const div = el('div');
  const pre = el('pre');
  run({ type: 'root', children: [div, pre] } as Root);
  assert.equal(div.properties.tabIndex, undefined);
  assert.equal(pre.properties.tabIndex, undefined);
});
