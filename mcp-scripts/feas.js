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
  return c.error ? "MCPERR "+JSON.stringify(c.error).slice(0,200) : String(c.result?.content?.map(x=>x.text??"").join(" ")??""); };
const J = async (n,a) => { const t = await call(n,a); try { return JSON.parse(t); } catch { return { raw:t }; } };
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");

  const rj = await J("cs2_find_prefabs",{category:"road",limit:200});
  const names = (rj.prefabs||[]).map(x=>x.name);
  console.log("=== 道路预制体分类 (总数 " + names.length + ") ===");
  const buckets = {
    "城市道路":/^(Small|Medium|Large) Road$/, "快速路":/^Highway/, "高架/匝道":/Elevated|Bridge|Overpass|Ramp/i,
    "乡村道路":/Rural|Country|Field/i, "景区道路":/Scenic|Park/i, "步行街":/Pedestrian/i,
    "自行车道":/Bike|Cycle/i, "小巷/服务道":/Alley|Service|Dirt/i, "轨道":/Track|Rail/i
  };
  for (const [k,re] of Object.entries(buckets)) {
    const hit = names.filter(n=>re.test(n));
    console.log(`  ${k.padEnd(12)} (${String(hit.length).padStart(3)}): ${hit.slice(0,6).join(" | ")}`);
  }
  const rest = names.filter(n=>!Object.values(buckets).some(re=>re.test(n)));
  console.log("  其他          (" + rest.length + "): " + rest.slice(0,14).join(" | "));

  console.log("\n=== 大系统预制体探测 ===");
  const probes = ["Metro Station","Train Station","Bus Stop","Tram Stop","Airport","Passenger Terminal","Ferry","Harbour","Cargo Terminal","Water Transport","Ship","Monorail"];
  for (const q of probes) {
    const j = await J("cs2_find_prefabs",{query:q,limit:5});
    console.log(`  ${q.padEnd(20)} 命中${String(j.totalMatches||0).padStart(4)}: ${(j.prefabs||[]).map(x=>x.name).slice(0,4).join(" | ")}`);
  }
  console.log("\n=== 地形/地图 ===");
  const t = await J("cs2_terrain",{resolution:16});
  console.log("  世界范围:", t.worldMin, "~", t.worldMax, " cellSize:", t.cellSize);
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
