const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
const call = async (n,a)=>{const c=await send("tools/call",{name:n,arguments:a});return c.error?"ERR "+JSON.stringify(c.error).slice(0,150):String(c.result?.content?.map(x=>x.text??"").join(" ")??"");};
const J = async (n,a)=>{const t=await call(n,a);try{return JSON.parse(t);}catch{return {raw:t};}};
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const gs = await J("cs2_game_state",{});
  console.log("=== 游戏状态 ===", JSON.stringify(gs).slice(0,300));
  const t = await J("cs2_terrain",{resolution:32});
  console.log("\n=== 地形 (res=32, cell=" + t.cellSize + "m, 范围 " + t.worldMin + "~" + t.worldMax + ") ===");
  const h = t.heights || t.heightData || t.heightsMeters || [];
  const w = t.waterDepths || t.waterDepth || [];
  console.log("字段:", Object.keys(t).join(", "));
  if (Array.isArray(h) && h.length) {
    console.log("\n高度图 (行=北→南, 数值越高越平坦/可建):");
    const N = 32;
    for (let r = 0; r < N; r++) {
      let row = "";
      for (let c = 0; c < N; c++) {
        const v = h[r*N+c];
        row += v === undefined || v === null ? "." : (v < 1 ? "~" : v < 5 ? "_" : v < 20 ? "-" : v < 60 ? "=" : v < 120 ? "#" : "H");
      }
      console.log(String(r).padStart(2) + " " + row);
    }
    if (Array.isArray(w) && w.length) {
      console.log("\n水域图 (#=深水):");
      for (let r = 0; r < N; r++) {
        let row = "";
        for (let c = 0; c < N; c++) { const v = w[r*N+c]; row += (v === undefined || v === null) ? "." : (v > 30 ? "#" : v > 5 ? "~" : v > 0.2 ? "-" : "."); }
        console.log(String(r).padStart(2) + " " + row);
      }
    }
  }
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
