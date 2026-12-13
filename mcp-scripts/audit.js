const fs=require("fs");
function client(){
  const { spawn } = require("child_process");
  const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
  let buf="", pending=new Map(), id=0;
  p.stdout.on("data", d=>{ buf+=d.toString(); let i;
    while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
      if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
      if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
  p.stderr.on("data",()=>{});
  const raw=(method,params)=>{ const mid=++id; return new Promise(res=>{pending.set(mid,res);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method,params})+"\n");}); };
  const call=async(n,a)=>{ const r=await raw("tools/call",{name:n,arguments:a}); return r.error?"ERR":String(r.result?.content?.map(x=>x.text??"").join(" ")??""); };
  const J=async(n,a)=>{ const t=await call(n,a); try{return JSON.parse(t);}catch{return {raw:t};} };
  return {raw,call,J,ready:async()=>{ const r=await raw("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}}); if(r.result) p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n"); }};
}
(async()=>{
  const L = client(); await L.ready();
  const roads = new Map();
  for (let x=-6000; x<=4000; x+=1500) for (let z=-3500; z<=2500; z+=1500){
    const j = await L.J("cs2_list_roads",{x,z,radius:1500,limit:500});
    (j.roads||[]).forEach(r=>roads.set(r.entity.index, r));
  }
  console.log(`=== 审计范围 X -6000..4000, Z -3500..2500, 共取到 ${roads.size} 条道路段 ===`);
  const list=[...roads.values()];
  const pref={}; list.forEach(r=>pref[r.prefab]=(pref[r.prefab]||0)+1);
  console.log("类型分布: " + Object.entries(pref).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${v}×${k}`).join(", "));
  // 并查集
  const key = p => Math.round(p.x/12)+","+Math.round(p.z/12);
  const parent = new Map();
  const find = a => { while(parent.get(a)!==a){ parent.set(a,parent.get(parent.get(a))); a=parent.get(a);} return a; };
  const union=(a,b)=>{ const ra=find(a), rb=find(b); if(ra!==rb) parent.set(ra,rb); };
  list.forEach(r=>{ const a=key(r.start), b=key(r.end); if(!parent.has(a)) parent.set(a,a); if(!parent.has(b)) parent.set(b,b); union(a,b); });
  const comp={}; list.forEach(r=>{ const c=find(key(r.start)); comp[c]=(comp[c]||0)+1; });
  const sizes=Object.entries(comp).sort((a,b)=>b[1]-a[1]);
  console.log(`\n=== 连通分量: ${sizes.length} 个 ===`);
  sizes.slice(0,12).forEach(([c,n])=>{
    const mem=list.filter(r=>find(key(r.start))===c);
    const xs=mem.flatMap(r=>[r.start.x,r.end.x]), zs=mem.flatMap(r=>[r.start.z,r.end.z]);
    console.log(`  分量#${Object.keys(comp).indexOf(c)}: ${n} 段  X[${Math.round(Math.min(...xs))},${Math.round(Math.max(...xs))}] Z[${Math.round(Math.min(...zs))},${Math.round(Math.max(...zs))}]  类型:${[...new Set(mem.map(m=>m.prefab))].slice(0,3).join("/")}`);
  });
  fs.writeFileSync("D:/Apps/Codex/2026-12-01/wo-da/work/roads.json", JSON.stringify(list), "utf8");
  console.log("\n(道路数据已存 roads.json)");
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
