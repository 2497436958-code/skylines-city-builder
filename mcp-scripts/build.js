const fs = require('fs');
const L = process.env.PLACEMAKER_LANG_DIR || "C:/Users/<you>/.codex/mcp/cs2-mods/Placemaker/Lang/";
const T = 'D:/Apps/Codex/2026-12-01/wo-da/work/tr/';
const areas = ['adventurePlayground','hikingTrail','lookoutHill','logisticsYard','urbanRuins','landfill','wetland'];
for (const a of areas) {
  const src = fs.readFileSync(L + 'en-US.' + a + '.json', 'utf8');
  const tr = JSON.parse(fs.readFileSync(T + a + '.json', 'utf8'));
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);
  const out = [];
  let used = 0;
  for (const line of lines) {
    const m = line.match(/^(\s*)"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"(,?)\s*$/);
    if (m) {
      const key = JSON.parse('"' + m[2] + '"');
      if (!(key in tr)) { console.error('MISSING TRANSLATION', a, key); process.exit(1); }
      used++;
      out.push(m[1] + JSON.stringify(key) + ': ' + JSON.stringify(tr[key]) + m[4]);
    } else {
      out.push(line);
    }
  }
  const txt = out.join(eol);
  fs.writeFileSync(L + 'zh-HANS.' + a + '.json', txt, 'utf8');
  const srcKeys = Object.keys(JSON.parse(src));
  const zhKeys = Object.keys(JSON.parse(fs.readFileSync(L + 'zh-HANS.' + a + '.json', 'utf8')));
  console.log(a, 'translated', used, 'srcKeys', srcKeys.length, 'zhKeys', zhKeys.length, 'orderMatch', JSON.stringify(srcKeys) === JSON.stringify(zhKeys));
}