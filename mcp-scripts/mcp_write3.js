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

  console.log("=== 空格查询 road 类预制体 ===");
  const fp = JSON.parse(await call("cs2_find_prefabs",{category:"road",query:"small road",limit:6}));
  console.log("命中:", fp.totalMatches, "->", fp.prefabs.map(x=>x.name).join(" | "));

  const roads = JSON.parse(await call("cs2_list_roads",{limit:120}));
  const cand = roads.roads.filter(x=>/Small Road|Medium Road|Alley/.test(x.prefab));
  console.log("\n候选普通道路数:", cand.length, "样例:", cand.slice(0,3).map(x=>x.prefab).join(","));
  if (!cand.length) { console.log("无普通道路"); p.kill(); process.exit(0); }
  const r = cand[0];
  const ex = { x: Math.round(r.end.x), z: Math.round(r.end.z) };
  console.log("锚点道路端点:", JSON.stringify(r.end), "prefab:", r.prefab);

  console.log("\n=== 造路测试: 从现有道路端点延伸 ===");
  console.log(String(await call("cs2_build_road",{prefab:"Small Road", x1:ex.x, z1:ex.z, x2:ex.x+160, z2:ex.z+90})).replace(/\s+/g," ").slice(0,420));

  console.log("\n=== 道路总数 ===");
  console.log(String(await call("cs2_list_roads",{limit:1})).replace(/\s+/g," ").slice(0,150));

  console.log("\n=== 涂住宅区 ===");
  console.log(String(await call("cs2_zone_area",{x:ex.x+80, z:ex.z+45, radius:70, zone:"Residential Low"})).replace(/\s+/g," ").slice(0,300));

  console.log("\n=== 涂区统计 ===");
  const zz = JSON.parse(await call("cs2_zoning",{}));
  console.log("zonable:",zz.zonableCells," zoned:",zz.zonedCells," byZone:",JSON.stringify(zz.byZone).slice(0,200));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
