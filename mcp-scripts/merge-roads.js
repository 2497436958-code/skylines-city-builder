const fs = require('fs');
const L = process.env.PLACEMAKER_LANG_DIR || "C:/Users/<you>/.codex/mcp/cs2-mods/Placemaker/Lang/";
const MAP = 'D:/Apps/Codex/2026-12-01/wo-da/work/roads-new.json';

const enText = fs.readFileSync(L + 'en-US.roads.json', 'utf8');
const enObj = JSON.parse(enText);
const existing = JSON.parse(fs.readFileSync(L + 'zh-HANS.roads.json', 'utf8'));
const map = JSON.parse(fs.readFileSync(MAP, 'utf8'));

// merged: existing translations win, new map fills the gaps
const zh = {};
for (const [k, v] of Object.entries(enObj)) {
  if (k in existing) zh[k] = existing[k];
  else if (k in map) zh[k] = map[k];
  else throw new Error('missing translation for ' + k);
}
const leftover = Object.keys(map).filter(k => !(k in enObj));
if (leftover.length) throw new Error('map has unknown keys: ' + leftover.join(', '));

// rebuild the file line-by-line from the en-US layout so blank-line grouping matches
const lines = enText.split(/\r?\n/);
const out = [];
for (const line of lines) {
  if (line.trim() === '') { out.push(''); continue; }
  const m = /^(\s*)"((?:[^"\\]|\\.)*)":(.*)$/.exec(line);
  if (!m) { out.push(line); continue; } // '{' or '}'
  const key = JSON.parse('"' + m[2] + '"');
  const rest = m[3]; // e.g. ' "value",'
  const comma = /,\s*$/.test(rest) ? ',' : '';
  out.push(m[1] + JSON.stringify(key) + ': ' + JSON.stringify(zh[key]) + comma);
}
let text = out.join('\n');
if (!text.endsWith('\n')) text += '\n';
text = text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
fs.writeFileSync(L + 'zh-HANS.roads.json', Buffer.from(text, 'utf8'));
console.log('written keys:', Object.keys(zh).length);