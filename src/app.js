'use strict';
(function () {
  const { table: T, scene: S } = globalThis.T2E;
  const $ = (id) => document.getElementById(id);
  const SVG = 'http://www.w3.org/2000/svg';
  const EXAMPLE = 'Service\tOwner\tRequests/s\tStatus\nauth-api\tPlatform\t1,200\tstable\nbilling\tPayments\t85\tmigrating\nsearch\tDiscovery\t430\tstable';
  // The same font files Excalidraw uses, so cell widths and the preview match what you get there.
  const FAMILY = { hand: '"T2E Excalifont", cursive', normal: '"T2E Nunito", sans-serif', code: '"T2E ComicShanns", monospace' };
  const context = document.createElement('canvas').getContext('2d');
  let elements = null;

  const measure = (text, size) => {
    context.font = `${size}px ${FAMILY[$('font').value]}`;
    // Characters none of the bundled fonts cover (CJK, emoji) are estimated instead.
    return /[^\u0000-\u052F\u2000-\u22FF]/.test(text) ? Math.max(context.measureText(text).width, S.estimate(text, size)) : context.measureText(text).width + 2;
  };

  function svg(name, attrs, text) {
    const e = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function draw() {
    const width = Math.max(...elements.map((e) => e.x + e.width));
    const height = Math.max(...elements.map((e) => e.y + e.height));
    const root = svg('svg', { viewBox: `-4 -4 ${width + 8} ${height + 8}`, width: width + 8, height: height + 8, role: 'img', 'aria-label': 'Preview of the table' });
    for (const e of elements) {
      if (e.type === 'rectangle') {
        root.append(svg('rect', { x: e.x, y: e.y, width: e.width, height: e.height, fill: e.backgroundColor === 'transparent' ? '#fff' : e.backgroundColor, stroke: e.strokeColor }));
        continue;
      }
      const x = e.textAlign === 'left' ? e.x : e.textAlign === 'right' ? e.x + e.width : e.x + e.width / 2;
      e.text.split('\n').forEach((line, i) => root.append(svg('text', {
        x, y: e.y + e.fontSize * (i * S.LINE_HEIGHT + 0.95), 'font-size': e.fontSize, 'font-family': FAMILY[$('font').value], fill: e.strokeColor,
        'text-anchor': { left: 'start', center: 'middle', right: 'end' }[e.textAlign],
      }, line)));
    }
    $('preview').replaceChildren(root);
  }

  let turn = 0;
  async function update() {
    const mine = ++turn;
    elements = null;
    $('copy').disabled = $('download').disabled = true;
    $('preview').replaceChildren();
    $('status').className = '';
    $('status').textContent = '';
    if (!$('source').value.trim()) return;
    try {
      const table = T.parseTable($('source').value);
      // Widths are only right once the font has arrived.
      await document.fonts.load(`${$('size').value}px ${FAMILY[$('font').value]}`, $('source').value).catch(() => {});
      if (mine !== turn) return;
      elements = S.build(table, { font: $('font').value, fontSize: Number($('size').value), header: $('header').checked, fill: $('fill').value, roughness: Number($('rough').value), measure });
      draw();
      $('copy').disabled = $('download').disabled = false;
      $('status').textContent = `Read as ${table.format}: ${table.rows.length} rows, ${table.align.length} columns.`;
    } catch (e) {
      $('status').className = 'error';
      $('status').textContent = e.message;
    }
  }

  async function copy(text, button) {
    const label = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { button.textContent = 'Copy blocked by the browser'; }
    setTimeout(() => (button.textContent = label), 1800);
  }

  function reverse() {
    $('result').value = '';
    $('back-status').textContent = '';
    $('back-status').className = '';
    if (!$('scene').value.trim()) return;
    try {
      const rows = S.read($('scene').value);
      $('result').value = $('as').value === 'csv' ? T.toCsv(rows) : T.toMarkdown(rows);
    } catch (e) {
      $('back-status').className = 'error';
      $('back-status').textContent = e.message;
    }
  }

  // Tabs must stay tabs when someone types in the box.
  $('source').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.shiftKey || !e.target.value) return;
    e.preventDefault();
    e.target.setRangeText('\t', e.target.selectionStart, e.target.selectionEnd, 'end');
    update();
  });
  for (const id of ['source', 'header', 'font', 'size', 'rough', 'fill']) $(id).addEventListener(id === 'source' ? 'input' : 'change', update);
  $('copy').addEventListener('click', (e) => copy(S.clipboard(elements), e.target));
  $('download').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([S.file(elements)], { type: 'application/json' }));
    a.download = 'table.excalidraw';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('example').addEventListener('click', () => { $('source').value = EXAMPLE; update(); });
  $('scene').addEventListener('input', reverse);
  $('as').addEventListener('change', reverse);
  $('copy-result').addEventListener('click', (e) => copy($('result').value, e.target));
  if (location.hash === '#example') $('source').value = EXAMPLE;
  update();
})();
