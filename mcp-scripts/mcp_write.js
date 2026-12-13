const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
const call = async (name,args) => {
  const c = await send("tools/call",{name,arguments:args});
  return c.error ? "MCPERR "+JSON.stringify(c.error).slice(0,200) : String(c.result?.content?.map(x=>x.text??"").join(" ")??"").replace(/\s+/g," ").slice(0,300);
};
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");

  const roads = await call("cs2_list_roads",{limit:3});
  console.log("cs2_list_roads:", roads.slice(0,400));
  const m = roads.match(/\{"entity":\{"index":\d+,"version":\d+\}[^}]*\}/g);
  // 抓第一条道路的坐标
  const coord = roads.match(/"(start|end|position|center)":\s*\{[^}]*"x":\s*(-?[\d.]+)[^}]*"z":\s*(-?[\d.]+)/);
  console.log("\n坐标匹配:", coord ? coord[0] : "未匹配");

  console.log("\n--- 写入测试 1: 涂住宅区 ---");
  console.log(await call("cs2_zone_area",{x:0,z:0,radius:60,zone:"Residential"}));
  console.log("\n--- 写入测试 2: 查询涂区结果 ---");
  console.log(await call("cs2_zoning",{}));
  console.log("\n--- 写入测试 3: 读区域建筑 ---");
  console.log(await call("cs2_buildings_near",{x:0,z:0,radius:150}));
  console.log("\n--- 写入测试 4: 通知(验证错误通道) ---");
  console.log(await call("cs2_notifications",{limit:3}));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
