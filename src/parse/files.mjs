// Tiny readers for what a LinkedIn export contains: zip archives, CSV and xlsx. No dependencies.
import { inflateRawSync } from 'node:zlib';

// zip -> { 'path/in/zip.csv': Buffer }. Handles stored and deflated entries (no zip64, no encryption).
export function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Not a zip file (or a damaged one).');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = {};
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Damaged zip directory.');
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    if (method === 0) out[name] = Buffer.from(raw);
    else if (method === 8) out[name] = inflateRawSync(raw);
  }
  return out;
}

// RFC 4180-ish CSV: quoted fields, doubled quotes, newlines inside quotes.
export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

// CSV -> array of objects. LinkedIn puts "Notes:" lines above some headers, so find the header row by a known column.
export function csvObjects(text, headerHint) {
  const rows = parseCsv(text);
  const h = headerHint ? rows.findIndex((r) => r.some((v) => v.trim().toLowerCase() === headerHint.toLowerCase())) : 0;
  if (h < 0) return [];
  const head = rows[h].map((v) => v.trim());
  return rows.slice(h + 1).map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const xmlText = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

// xlsx -> { sheetName: [[cell, ...], ...] }. Cells come back as strings or numbers.
export function readXlsx(buf) {
  const z = unzip(buf), get = (p) => z[p]?.toString('utf8') ?? '';
  const shared = [...get('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xmlText(m[1]));
  const rels = Object.fromEntries([...get('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*)\/?>/g)]
    .map((m) => [m[1].match(/Id="([^"]+)"/)?.[1], m[1].match(/Target="([^"]+)"/)?.[1]]));
  const sheets = {};
  for (const m of get('xl/workbook.xml').matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const name = xmlText(m[1].match(/name="([^"]+)"/)?.[1] ?? '');
    const target = rels[m[1].match(/r:id="([^"]+)"/)?.[1]] ?? '';
    const xml = get(target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, ''));
    const rows = [];
    for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = c[1].match(/r="([A-Z]+)\d+"/)?.[1] ?? '';
        const col = [...ref].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        const type = c[1].match(/t="([^"]+)"/)?.[1];
        const v = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        let val = type === 's' ? shared[Number(v)] : type === 'inlineStr' ? xmlText(c[2]?.match(/<is>([\s\S]*?)<\/is>/)?.[1] ?? '') : v === undefined ? '' : type === 'str' ? xmlText(v) : Number(v);
        row[col >= 0 ? col : row.length] = val;
      }
      rows.push(Array.from(row, (x) => x ?? ''));
    }
    sheets[name] = rows;
  }
  return sheets;
}
