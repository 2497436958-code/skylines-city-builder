const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
const call = async (n,a) => { const c = await send("tools/call",{name:n,arguments:a});
  return c.error ? "MCPERR "+JSON.stringify(c.error).slice(0,250) : String(c.result?.content?.map(x=>x.text??"").join(" ")??""); };
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const roads = JSON.parse(await call("cs2_list_roads",{limit:400}));
  const dist = {}; roads.roads.forEach(x=>dist[x.prefab]=(dist[x.prefab]||0)+1);
  console.log("道路类型分布 (前400段):");
  Object.entries(dist).sort((a,b)=>b[1]-a[1]).slice(0,15).forEach(([k,v])=>console.log(`   ${String(v).padStart(4)}  ${k}`));
  const cand = roads.roads.filter(x=>/Road/.test(x.prefab) && !/Track|Rail|Train/.test(x.prefab));
  console.log("\n普通道路候选:", cand.length);
  if (cand.length) {
    const r = cand[0];
    const ex = { x: Math.round(r.end.x), z: Math.round(r.end.z) };
    console.log("锚点:", r.prefab, JSON.stringify(r.end));
    console.log("\n=== 造路 ===");
    console.log(String(await call("cs2_build_road",{prefab:"Small Road", x1:ex.x, z1:ex.z, x2:ex.x+170, z2:ex.z+95})).replace(/\s+/g," ").slice(0,450));
    console.log("\n=== 涂区 ===");
    console.log(String(await call("cs2_zone_area",{x:ex.x+85, z:ex.z+48, radius:70, zone:"Residential Low"})).replace(/\s+/g," ").slice(0,320));
    const zz = JSON.parse(await call("cs2_zoning",{}));
    console.log("\nzonable:",zz.zonableCells," zoned:",zz.zonedCells," byZone:",JSON.stringify(zz.byZone).slice(0,200));
  }
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
