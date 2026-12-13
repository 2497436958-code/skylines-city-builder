const fs=require("fs");
const list=JSON.parse(fs.readFileSync("D:/Apps/Codex/2026-12-01/wo-da/work/roads.json","utf8"));
// 找出所有道路端点节点 (量化到 12m)
const nodes=new Map();
const key=p=>Math.round(p.x/12)+","+Math.round(p.z/12);
for(const r of list){ const a=key(r.start), b=key(r.end);
  for(const k of [a,b]){ if(!nodes.has(k)) nodes.set(k,{x:0,z:0,n:0,roads:[]}); const n=nodes.get(k); n.x+=r.start.x; n.z+=r.start.z; n.n++; n.roads.push(r.prefab); } }
for(const [k,n] of nodes){ n.x=Math.round(n.x/n.n); n.z=Math.round(n.z/n.n); }
console.log(`=== 节点总数 ${nodes.size}, 道路段 ${list.length} ===`);
// 度数>=3 的枢纽 (可作为连接锚点)
const hubs=[...nodes.entries()].filter(([k,n])=>n.n>=3).map(([k,n])=>({x:n.x,z:n.z,deg:n.n}));
console.log(`\n=== 枢纽节点 (度数>=3): ${hubs.length} 个, 按度数排序前 25 ===`);
hubs.sort((a,b)=>b.deg-a.deg).slice(0,25).forEach(h=>console.log(`   (${h.x},${h.z})  度数=${h.deg}`));
// 我建的环: 快速路3车道 + Large Road + Medium Road
const mine=list.filter(r=>/Highway Oneway - 3 lanes|Large Road|Medium Road/.test(r.prefab));
console.log(`\n=== 我新建的段 (3车道高速/Large/Medium): ${mine.length} ===`);
const key2=p=>Math.round(p.x/12)+","+Math.round(p.z/12);
const parent=new Map(); const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a);}return a;};
const union=(a,b)=>{const ra=find(a),rb=find(b); if(ra!==rb)parent.set(ra,rb);};
for(const r of list){ const a=key2(r.start), b=key2(r.end); if(!parent.has(a))parent.set(a,a); if(!parent.has(b))parent.set(b,b); union(a,b); }
const comp={}; for(const r of list){ const c=find(key2(r.start)); comp[c]=comp[c]||{n:0,rs:[]}; comp[c].n++; comp[c].rs.push(r); }
const mineComp={}; for(const r of mine){ const c=find(key2(r.start)); mineComp[c]=(mineComp[c]||0)+1; }
console.log("\n=== 我新建的段各自所在的连通分量 ===");
Object.entries(mineComp).sort((a,b)=>b[1]-a[1]).forEach(([c,n])=>{
  const mem=comp[c].rs;
  const xs=mem.flatMap(r=>[r.start.x,r.end.x]), zs=mem.flatMap(r=>[r.start.z,r.end.z]);
  const mineSet=new Set(mine.map(r=>r.entity.index));
  const inComp=mem.filter(r=>mineSet.has(r.entity.index)).length;
  console.log(`  分量(${c}): 我建 ${n} 段 / 该分量共 ${mem.length} 段  X[${Math.round(Math.min(...xs))},${Math.round(Math.max(...xs))}] Z[${Math.round(Math.min(...zs))},${Math.round(Math.max(...zs))}]  含既有路 ${mem.length-inComp} 段`);
});
