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

  console.log("=== 道路预制体列表 ===");
  const rp = await call("cs2_find_prefabs",{category:"road",limit:12});
  try { const j=JSON.parse(rp); console.log(j.prefabs.map(x=>x.name).join(" | ")); } catch { console.log(rp.slice(0,600)); }

  const roads = await call("cs2_list_roads",{limit:3});
  const j2 = JSON.parse(roads);
  const r0 = j2.roads[0];
  console.log("\n参考道路:", r0.prefab, "start", JSON.stringify(r0.start), "end", JSON.stringify(r0.end));

  console.log("\n=== 写入测试 A: 沿参考道路涂住宅区 ===");
  const mid = { x: Math.round((r0.start.x+r0.end.x)/2), z: Math.round((r0.start.z+r0.end.z)/2) };
  console.log(await call("cs2_zone_area",{x:mid.x, z:mid.z, radius:60, zone:"Residential Low"}));

  console.log("\n=== 写入测试 B: 造一条新路 ===");
  const roadName = /^(Basic Road|.*Road.*)$/.test(r0.prefab) ? r0.prefab : null;
  console.log("使用预制体:", roadName);
  if (roadName) console.log(await call("cs2_build_road",{prefab:roadName, x1:mid.x, z1:mid.z, x2:mid.x+120, z2:mid.z+40}));

  console.log("\n=== 写入测试 C: 涂区结果 ===");
  const zz = await call("cs2_zoning",{});
  try { const j=JSON.parse(zz); console.log("zonable:",j.zonableCells,"zoned:",j.zonedCells,"byZone:",JSON.stringify(j.byZone)); } catch { console.log(zz.slice(0,300)); }

  console.log("\n=== 写入测试 D: 道路数量变化 ===");
  const r3 = await call("cs2_list_roads",{limit:1});
  console.log(r3.replace(/\s+/g," ").slice(0,200));

  console.log("\n=== 写入测试 E: 放一栋建筑 ===");
  const fp = await call("cs2_find_prefabs",{query:"house",limit:3});
  try { const j=JSON.parse(fp); const nm = j.prefabs[0]?.name; console.log("预制体:", nm);
    if (nm) console.log(await call("cs2_place_building",{prefab:nm, x:mid.x+20, z:mid.z+10}));
  } catch { console.log(fp.slice(0,300)); }

  console.log("\n=== 写入测试 F: 运行模拟 3 小时 ===");
  console.log(await call("cs2_run_simulation",{hours:3, speed:4}));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
