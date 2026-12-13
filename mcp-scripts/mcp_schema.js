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

  console.log("=== 区域类型名称 ===");
  const z = await call("cs2_list_zones",{});
  try { const j = JSON.parse(z); console.log(j.zones.map(x=>x.name+(x.locked?"(locked)":"")).join(", ")); } catch { console.log(z.slice(0,500)); }

  console.log("\n=== cs2_build_road 参数说明 ===");
  const tl = await send("tools/list",{});
  const br = tl.result.tools.find(t=>t.name==="cs2_build_road");
  console.log(JSON.stringify(br.inputSchema).slice(0,900));

  console.log("\n=== 道路预制体 ===");
  const rp = await call("cs2_find_prefabs",{category:"road",query:"Basic Road",limit:8});
  console.log(rp.replace(/\s+/g," ").slice(0,700));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
