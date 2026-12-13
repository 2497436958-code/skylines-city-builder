const { spawn } = require("child_process"); const fs=require("fs");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
const call = async (n,a) => { const c = await send("tools/call",{name:n,arguments:a});
  return c.result?.content?.map(x=>x.text??"").join(" ") ?? ""; };
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  console.log("相机对准涂区:", (await call("cs2_set_camera",{x:176, z:1593, angleY:55, zoom:260})).replace(/\s+/g," ").slice(0,150));
  await new Promise(r=>setTimeout(r,1500));
  const c = await send("tools/call",{name:"cs2_screenshot",arguments:{width:1600}});
  const b=c.result.content[0];
  if(b.type==="image"){ fs.writeFileSync("D:/Apps/Codex/2026-12-01/wo-da/outputs/CS2-MCP-实控验证.png", Buffer.from(b.data,"base64")); console.log("截图已保存"); }
  else console.log("截图返回:", JSON.stringify(c.result).slice(0,200));
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
