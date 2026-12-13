const fs=require('fs');
const L=process.env.PLACEMAKER_LANG_DIR || "C:/Users/<you>/.codex/mcp/cs2-mods/Placemaker/Lang/";
for(const f of ['zh-HANS.core.json','zh-HANS.legend.json','zh-HANS.short.json','zh-HANS.parking.json','zh-HANS.roads.json']){
  const buf=fs.readFileSync(L+f); const txt=buf.toString('utf8');
  const indent2 = txt.startsWith('{\n  "');
  console.log(f, 'bom='+(buf[0]===0xEF&&buf[1]===0xBB&&buf[2]===0xBF), 'crlf='+txt.includes('\r\n'), 'endsNL='+txt.endsWith('\n'), 'indent2='+indent2);
}
