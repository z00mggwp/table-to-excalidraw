/* Turning a parsed table into Excalidraw elements, and elements back into rows. */
(function (root) {
  'use strict';

  const LINE_HEIGHT = 1.25;
  const PAD_X = 14;
  const PAD_Y = 10;
  const FONTS = { hand: 5, normal: 6, code: 8 };

  /* Fallback width estimate, in em, when no canvas is available. Deliberately generous. */
  const estimate = (s, size) => [...s].reduce((w, c) => w + (/[\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFF60]/.test(c) ? 1.05 : /[il.,:;'|!\s]/.test(c) ? 0.35 : /[A-ZMW@%]/.test(c) ? 0.75 : 0.6), 0) * size;

  function layout(table, { fontSize = 20, measure = estimate } = {}) {
    const lines = (cell) => cell.split('\n');
    const widths = table.align.map((_, c) => Math.ceil(Math.max(40, ...table.rows.flatMap((r) => lines(r[c]).map((l) => measure(l, fontSize))))) + PAD_X * 2);
    const heights = table.rows.map((r) => Math.ceil(Math.max(...r.map((c) => lines(c).length)) * fontSize * LINE_HEIGHT) + PAD_Y * 2);
    return { widths, heights };
  }

  function build(table, { font = 'hand', fontSize = 20, header = true, fill = '#a5d8ff', stroke = '#1e1e1e', roughness = 1, measure = estimate, random = Math.random } = {}) {
    const { widths, heights } = layout(table, { fontSize, measure });
    const int = () => Math.floor(random() * 2 ** 31);
    const id = () => `t2e-${int().toString(36)}${int().toString(36)}`;
    const group = id();
    const common = (type, x, y, width, height, extra) => ({
      id: id(), type, x, y, width, height, angle: 0, strokeColor: stroke, backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 1, strokeStyle: 'solid',
      roughness, opacity: 100, groupIds: [group], frameId: null, roundness: null, seed: int(), version: 1, versionNonce: int(), isDeleted: false, boundElements: null, updated: 1, link: null, locked: false, ...extra,
    });
    const elements = [];
    let y = 0;
    table.rows.forEach((row, r) => {
      let x = 0;
      row.forEach((cell, c) => {
        const box = common('rectangle', x, y, widths[c], heights[r], { backgroundColor: header && r === 0 ? fill : 'transparent' });
        elements.push(box);
        if (cell) {
          const align = header && r === 0 ? 'center' : table.align[c];
          const w = Math.min(widths[c] - PAD_X * 2, Math.ceil(Math.max(...cell.split('\n').map((l) => measure(l, fontSize)))));
          const h = cell.split('\n').length * fontSize * LINE_HEIGHT;
          const tx = align === 'left' ? x + PAD_X : align === 'right' ? x + widths[c] - PAD_X - w : x + (widths[c] - w) / 2;
          const text = common('text', tx, y + (heights[r] - h) / 2, w, h, {
            text: cell, originalText: cell, fontSize, fontFamily: FONTS[font] ?? FONTS.hand, textAlign: align, verticalAlign: 'middle', containerId: null, lineHeight: LINE_HEIGHT, autoResize: true,
          });
          // Free text, not bound to the box: Excalidraw re-measures bound text on paste, before its
          // font has loaded, and cuts the words off. Free text keeps the width measured here.
          elements.push(text);
        }
        x += widths[c];
      });
      y += heights[r];
    });
    return elements;
  }

  const clipboard = (elements) => JSON.stringify({ type: 'excalidraw/clipboard', elements, files: {} });
  const file = (elements) => JSON.stringify({ type: 'excalidraw', version: 2, source: 'table-to-excalidraw', elements, appState: { viewBackgroundColor: '#ffffff' }, files: {} }, null, 2);

  /* Elements copied from Excalidraw -> rows, by where the boxes and texts sit. */
  function read(json) {
    let data;
    try { data = JSON.parse(json); } catch { throw new Error('That is not something copied from Excalidraw.'); }
    const all = Array.isArray(data?.elements) ? data.elements.filter((e) => e && !e.isDeleted && Number.isFinite(e.x) && Number.isFinite(e.y)) : [];
    const boxes = all.filter((e) => e.type === 'rectangle' && Number.isFinite(e.width) && Number.isFinite(e.height));
    if (boxes.length < 2) throw new Error('Select the whole table in Excalidraw (at least two cells) and copy it.');
    // Cells whose top edges (or left edges) are close belong to the same row (or column).
    const edges = (key, size) => {
      const slack = Math.max(4, Math.min(...boxes.map((b) => b[size])) / 2);
      const found = [];
      for (const v of boxes.map((b) => b[key]).sort((a, b) => a - b)) if (!found.length || v - found[found.length - 1] > slack) found.push(v);
      return found;
    };
    const tops = edges('y', 'height');
    const lefts = edges('x', 'width');
    if (tops.length * lefts.length > 5000) throw new Error('These boxes do not line up as a table.');
    const nearest = (list, v) => list.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(list[best] - v) ? i : best), 0);
    const rows = tops.map(() => lefts.map(() => []));
    for (const t of all.filter((e) => e.type === 'text' && typeof e.text === 'string')) {
      const cx = t.x + (t.width || 0) / 2;
      const cy = t.y + (t.height || 0) / 2;
      const box = boxes.find((b) => b.id === t.containerId) ?? boxes.find((b) => cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height);
      if (box) rows[nearest(tops, box.y)][nearest(lefts, box.x)].push({ y: t.y, text: typeof t.originalText === 'string' ? t.originalText : t.text });
    }
    return rows.map((r) => r.map((cell) => cell.sort((a, b) => a.y - b.y).map((t) => t.text).join('\n')));
  }

  const api = { layout, build, clipboard, file, read, estimate, LINE_HEIGHT, PAD_X };
  if (typeof module !== 'undefined') module.exports = api;
  else (root.T2E = root.T2E || {}).scene = api;
})(this);
