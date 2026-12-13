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
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");

  console.log("=== 连通造路 (connect_road, 自动吸附到路口) ===");
  for (const [x,z] of [[91,1544],[91,1600],[176,1593],[91,1500]]) {
    const r = String(await call("cs2_connect_road",{prefab:"Small Road", x1:x, z1:z, x2:x+140, z2:z+80}));
    console.log(`  从(${x},${z}) ->`, r.replace(/\s+/g," ").slice(0,260));
    if (!/blocked|error/i.test(r)) break;
  }
  console.log("\n道路总数:", String(await call("cs2_list_roads",{limit:1})).match(/"totalMatches":\s*\d+/)?.[0]);

  console.log("\n=== 运行模拟 24 小时, 等建筑生长 ===");
  console.log(String(await call("cs2_run_simulation",{hours:24, speed:4})).replace(/\s+/g," ").slice(0,200));
  await sleep(45000);
  console.log("\n=== 城市概况 ===");
  console.log(String(await call("cs2_city_overview",{})).replace(/\s+/g," ").slice(0,320));
  console.log("\n=== 涂区/建筑 ===");
  const zz = JSON.parse(await call("cs2_zoning",{}));
  console.log("zoned:",zz.zonedCells,"byZone:",JSON.stringify(zz.byZone));
  console.log(String(await call("cs2_buildings_near",{x:176,z:1593,radius:180})).replace(/\s+/g," ").slice(0,400));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
