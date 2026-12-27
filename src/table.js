/* Reading tables (spreadsheet paste, CSV, Markdown) and writing them back. */
(function (root) {
  'use strict';

  const MAX_CELLS = 2000;

  /* Delimited text with RFC 4180 quoting; spreadsheets quote cells that hold line breaks. */
  function delimited(text, sep) {
    const rows = [[]];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === sep) { rows[rows.length - 1].push(cell); cell = ''; } else if (c === '\n') { rows[rows.length - 1].push(cell); rows.push([]); cell = ''; } else cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }

  const splitPipes = (line) => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|').replace(/<br\s*\/?>/gi, '\n'));
  const isRule = (line) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line) && line.includes('-') && line.includes('|');

  function markdown(lines) {
    const align = splitPipes(lines[1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left'));
    return { rows: [lines[0], ...lines.slice(2)].filter((l) => l.trim()).map(splitPipes), align };
  }

  /* -> { rows: string[][], align: ('left'|'center'|'right')[], format } */
  function parseTable(input) {
    const text = String(input).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '');
    if (!text.trim()) throw new Error('Paste a table first.');
    const lines = text.split('\n');
    let rows;
    let align = [];
    let format;
    if (lines.length > 1 && lines[0].includes('|') && isRule(lines[1])) {
      ({ rows, align } = markdown(lines));
      format = 'Markdown';
    } else {
      const sep = text.includes('\t') ? '\t' : (lines[0].split(';').length > lines[0].split(',').length ? ';' : ',');
      rows = delimited(text, sep);
      format = sep === '\t' ? 'spreadsheet' : 'CSV';
    }
    const width = Math.max(...rows.map((r) => r.length));
    if (width * rows.length > MAX_CELLS) throw new Error(`That is ${width * rows.length} cells. The limit is ${MAX_CELLS}, because Excalidraw slows down far before that.`);
    rows = rows.map((r) => Array.from({ length: width }, (_, i) => (r[i] ?? '').replace(/\t/g, ' ').trim()));
    // Numbers line up on the right unless the source said otherwise.
    const numeric = (i) => rows.length > 1 && rows.slice(1).some((r) => r[i]) && rows.slice(1).every((r) => !r[i] || /^[-+]?[$€£₺]?\s?\d[\d.,\s]*\s?[%$€£₺]?$/.test(r[i]));
    return { rows, format, align: Array.from({ length: width }, (_, i) => align[i] ?? (numeric(i) ? 'right' : 'left')) };
  }

  function toMarkdown(rows) {
    const esc = (c) => c.replace(/\|/g, '\\|').replace(/\n/g, '<br>');
    const line = (r) => `| ${r.map(esc).join(' | ')} |`;
    return [line(rows[0]), `|${rows[0].map(() => ' --- ').join('|')}|`, ...rows.slice(1).map(line)].join('\n');
  }

  const toCsv = (rows) => rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');

  const api = { parseTable, toMarkdown, toCsv };
  if (typeof module !== 'undefined') module.exports = api;
  else (root.T2E = root.T2E || {}).table = api;
})(this);
