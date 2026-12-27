'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseTable, toMarkdown, toCsv } = require('../src/table.js');
const { build, clipboard, read } = require('../src/scene.js');

test('spreadsheet paste: quoted line breaks, short rows, numbers right-aligned', () => {
  const t = parseTable('a\tb\tc\r\n"two\nlines"\t1,200\r\nx\t85%\t"say ""hi"""\r\n');
  assert.equal(t.format, 'spreadsheet');
  assert.deepEqual(t.rows, [['a', 'b', 'c'], ['two\nlines', '1,200', ''], ['x', '85%', 'say "hi"']]);
  assert.deepEqual(t.align, ['left', 'right', 'left']);
});

test('CSV with commas or semicolons, and Markdown with alignment and escaped pipes', () => {
  assert.deepEqual(parseTable('a,b\n"x, y",2').rows, [['a', 'b'], ['x, y', '2']]);
  assert.deepEqual(parseTable('a;b\n1,5;2').rows, [['a', 'b'], ['1,5', '2']]);
  const m = parseTable('| a | b |\n|:-:|--:|\n| p \\| q | l1<br>l2 |');
  assert.deepEqual([m.format, m.align, m.rows[1]], ['Markdown', ['center', 'right'], ['p | q', 'l1\nl2']]);
  assert.throws(() => parseTable('  '), /Paste a table/);
  assert.throws(() => parseTable(Array(1001).fill('a,b,c').join('\n')), /limit/);
});

test('elements: one box per cell, free text inside the box of each filled cell', () => {
  const els = build(parseTable('name,n\nfirst,1\n,200'), {});
  const boxes = els.filter((e) => e.type === 'rectangle');
  const texts = els.filter((e) => e.type === 'text');
  assert.deepEqual([boxes.length, texts.length], [6, 5]);
  assert.equal(new Set(els.map((e) => e.id)).size, els.length);
  for (const t of texts) {
    assert.equal(t.containerId, null);
    assert.equal(boxes.filter((b) => t.x >= b.x && t.x + t.width <= b.x + b.width && t.y >= b.y && t.y + t.height <= b.y + b.height).length, 1);
  }
  assert.equal(boxes[0].backgroundColor, '#a5d8ff');
  assert.equal(boxes[2].backgroundColor, 'transparent');
});

test('round trip through the clipboard, also after cells were nudged', () => {
  const rows = [['a', 'b|c', ''], ['1', 'two\nlines', 'z']];
  const els = build({ rows, align: ['left', 'left', 'left'] }, {});
  for (const e of els) if (e.type === 'rectangle') { e.x += 3; e.y -= 2; }
  assert.deepEqual(read(clipboard(els)), rows);
  assert.deepEqual(parseTable(toMarkdown(rows)).rows, rows);
  assert.deepEqual(parseTable(toCsv(rows)).rows, rows);
  assert.throws(() => read('hello'), /not something copied/);
  assert.throws(() => read('{"elements":[]}'), /whole table/);
});
