const fs=require("fs");
const list=JSON.parse(fs.readFileSync("D:/Apps/Codex/2026-12-01/wo-da/work/roads.json","utf8"));
// 找既有高速网的"可吸附锚点": 高速公路端点上度数>=2 的节点
const key=p=>Math.round(p.x/12)+","+Math.round(p.z/12);
const nodes=new Map();
for(const r of list){ for(const k of [key(r.start),key(r.end)]){ if(!nodes.has(k)) nodes.set(k,{x:0,z:0,n:0,hs:0,ms:0}); } }
for(const r of list){ for(const k of [key(r.start),key(r.end)]){ const n=nodes.get(k); n.x+= (k===key(r.start)?r.start.x:r.end.x); n.z+=(k===key(r.start)?r.start.z:r.end.z); n.n++;
  if(/Highway/.test(r.prefab)) n.hs++; else if(/Medium|Large/.test(r.prefab)) n.ms++; } }
for(const [k,n] of nodes){ n.x=Math.round(n.x/n.n); n.z=Math.round(n.z/n.n); }
// 只看既有高速节点(排除我建的)
const mine=new Set(list.filter(r=>/Highway Oneway - 3 lanes|Large Road|Medium Road/.test(r.prefab)).map(r=>r.entity.index));
const orig=list.filter(r=>!mine.has(r.entity.index));
const onodes=new Map();
for(const r of orig){ for(const k of [key(r.start),key(r.end)]){ if(!onodes.has(k)) onodes.set(k,{x:0,z:0,n:0}); const n=onodes.get(k); n.x+=r.start.x; n.z+=r.start.z; n.n++; } }
for(const [k,n] of onodes){ n.x=Math.round(n.x/n.n); n.z=Math.round(n.z/n.n); }
console.log(`=== 既有网络节点 ${onodes.size} 个 (不含我建的) ===`);
// 沿既有高速网, 找城市范围内可用的分支点
const branch=[...onodes.entries()].filter(([k,n])=>n.n>=2).map(([k,n])=>({x:n.x,z:n.z,deg:n.n}))
  .filter(n=>n.x>-5000&&n.x<3500&&n.z>-3200&&n.z<2200).sort((a,b)=>b.deg-a.deg);
console.log(`\n=== 城市范围内既有路网分支点 (度数>=2): ${branch.length} ===`);
branch.slice(0,30).forEach(b=>console.log(`   (${b.x},${b.z}) deg=${b.deg}`));
fs.writeFileSync("D:/Apps/Codex/2026-12-01/wo-da/work/anchors.json", JSON.stringify(branch), "utf8");
