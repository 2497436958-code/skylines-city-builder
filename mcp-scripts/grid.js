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
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  for (const layer of ["landValue","groundWater"]) {
    const g = JSON.parse(await call("cs2_gridmap",{layer}));
    const N = g.textureSize, cell = g.cellSize, min = g.worldMin;
    const arr = g.values || g.data || g.cells || g.grid;
    console.log(`\n=== ${layer} (${N}x${N}, ${cell}m/格) 字段: ${Object.keys(g).join(",")} ===`);
    if (!Array.isArray(arr)) { console.log("  无数组字段, 跳过"); continue; }
    const chars = " .:-=+*#%@";
    for (let r = 0; r < N; r += 2) {
      let row = "";
      for (let c = 0; c < N; c += 1) {
        const v = arr[r*N+c];
        row += (v === undefined || v === null) ? "?" : chars[Math.max(0, Math.min(9, Math.round((v||0)/10)))];
      }
      console.log(String(Math.round(min+(r+0.5)*cell)).padStart(6) + " " + row);
    }
    console.log("      X " + min + " -> " + (min + N*cell));
  }
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
