const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
const call = async (n,a)=>{const c=await send("tools/call",{name:n,arguments:a});return c.error?"ERR "+JSON.stringify(c.error).slice(0,120):String(c.result?.content?.map(x=>x.text??"").join(" ")??"");};
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const CX=-800, CZ=-400, RX=2200, RZ=1500, N=16;
  const pts = [];
  for (let k=0;k<N;k++){ const a=k/N*Math.PI*2; pts.push([Math.round(CX+RX*Math.cos(a)), Math.round(CZ+RZ*Math.sin(a))]); }
  console.log("=== 环城快速路 16 段 (中心 " + CX + "," + CZ + " rx=" + RX + " rz=" + RZ + ") ===");
  let ok=0, fail=0;
  for (let k=0;k<N;k++){
    const a=pts[k], b=pts[(k+1)%N];
    const r = await call("cs2_build_road",{prefab:"Highway Oneway - 3 lanes", x1:a[0], z1:a[1], x2:b[0], z2:b[1]});
    const good = /built|success|segments/i.test(r) && !/blocked|error/i.test(r);
    console.log(`  段${String(k).padStart(2)} (${a[0]},${a[1]})->(${b[0]},${b[1]})  ${good?"✔":(r.replace(/\s+/g," ").slice(0,110))}`);
    good?ok++:fail++;
  }
  console.log(`\n成功 ${ok} / 失败 ${fail}`);
  const tot = await call("cs2_list_roads",{limit:1});
  console.log("道路总数:", tot.replace(/\s+/g," ").match(/"totalMatches":\s*\d+/)?.[0]);
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
