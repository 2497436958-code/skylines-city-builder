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
  const roads = JSON.parse(await call("cs2_list_roads",{limit:40}));
  const r = roads.roads.find(x=>/Road/.test(x.prefab)) || roads.roads[0];
  const mid = { x: Math.round((r.start.x+r.end.x)/2), z: Math.round((r.start.z+r.end.z)/2) };
  console.log("参考道路:", r.prefab, JSON.stringify(r.start), "->", JSON.stringify(r.end));
  console.log("\n=== 造路测试: Small Road ===");
  console.log(await call("cs2_build_road",{prefab:"Small Road", x1:mid.x, z1:mid.z, x2:mid.x+140, z2:mid.z+60}));
  console.log("\n=== 道路总数变化 ===");
  console.log(String(await call("cs2_list_roads",{limit:1})).replace(/\s+/g," ").slice(0,160));
  console.log("\n=== 区域名编码测试 ===");
  console.log(await call("cs2_zone_area",{x:mid.x, z:mid.z, radius:50, zone:"Residential%20Low"}));
  console.log(await call("cs2_zone_area",{x:mid.x, z:mid.z, radius:50, zone:"Commercial Low"}));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
