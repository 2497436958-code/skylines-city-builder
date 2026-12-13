const { spawn } = require("child_process");
const fs = require("fs");

let _p = null, _buf = "", _pending = new Map(), _id = 0;
async function client() {
  if (_p) return _p;
  _p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
  _p.stdout.on("data", d => { _buf += d.toString(); let i;
    while((i=_buf.indexOf("\n"))>=0){ const line=_buf.slice(0,i).trim(); _buf=_buf.slice(i+1);
      if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
      if(m.id&&_pending.has(m.id)){_pending.get(m.id)(m);_pending.delete(m.id);} } });
  _p.stderr.on("data",()=>{});
  await new Promise(res => { const t = setInterval(async () => {
    const r = await raw("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
    if (r && r.result) { clearInterval(t); _p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n"); res(); }
  }, 150); });
  return _p;
}
function raw(method, params){ const mid=++_id; return new Promise(res=>{_pending.set(mid,res); _p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method,params})+"\n");}); }
async function call(name, args){ const r = await raw("tools/call",{name,arguments:args});
  if (r.error) return "ERR "+JSON.stringify(r.error).slice(0,140);
  return String(r.result?.content?.map(x=>x.text??"").join(" ")??""); }
async function J(name,args){ const t = await call(name,args); try { return JSON.parse(t); } catch { return {raw:t}; } }
const sleep = ms => new Promise(r=>setTimeout(r,ms));

async function buildRoad(prefab,x1,z1,x2,z2,opts={}){
  const args = {prefab,x1,z1,x2,z2, ...opts};
  for (let a=0;a<12;a++){
    const r = await call("cs2_build_road", args);
    if (/in progress/i.test(r)) { await sleep(900); continue; }
    if (/"placed":\s*true/i.test(r)) return {ok:true, raw:r};
    return {ok:false, raw:r.replace(/\s+/g," ").slice(0,150)};
  }
  return {ok:false, raw:"timeout(in progress)"};
}
async function zone(zoneName,x,z,radius){
  for (let a=0;a<12;a++){
    const r = await call("cs2_zone_area",{zone:zoneName,x,z,radius});
    if (/in progress/i.test(r)) { await sleep(900); continue; }
    return r.replace(/\s+/g," ").slice(0,180);
  }
  return "timeout";
}
async function place(prefab,x,z,rot){
  for (let a=0;a<12;a++){
    const r = await call("cs2_place_building",{prefab,x,z,rotation:rot});
    if (/in progress/i.test(r)) { await sleep(900); continue; }
    return r.replace(/\s+/g," ").slice(0,180);
  }
  return "timeout";
}
module.exports = { client, call, J, sleep, buildRoad, zone, place, raw };
if (require.main === module) { (async()=>{ await client(); console.log("citylib ready"); process.exit(0); })(); }

// 自动绕障的直线构建: 分段 + 失败时横向偏移重试
async function buildLine(prefab, x1, z1, x2, z2, opt={}){
  const maxLen = opt.maxLen || 1100;
  const dx = x2-x1, dz = z2-z1, len = Math.hypot(dx,dz);
  const n = Math.max(1, Math.ceil(len/maxLen));
  const ux = dx/len, uz = dz/len;
  const px = -uz, pz = ux;                       // 垂直方向
  const offsets = opt.offsets || [0, 80, -80, 160, -160, 260, -260];
  let built = 0, last = null;
  let cur = {x:x1, z:z1};
  for (let i=1;i<=n;i++){
    const t = i/n;
    let done = false;
    for (const off of offsets){
      const ax = Math.round(cur.x + px*off), az = Math.round(cur.z + pz*off);
      const bx = Math.round(x1 + dx*t + px*off), bz = Math.round(z1 + dz*t + pz*off);
      const r = await buildRoad(prefab, ax, az, bx, bz);
      if (r.ok){ built++; cur = {x:bx, z:bz}; done = true; last = {ax,az,bx,bz}; break; }
    }
    if (!done) break;
    await sleep(150);
  }
  return {built, segments:n, failedAt: built<n ? last : null, raw: built<n ? "第"+(built+1)+"段被拦" : "ok"};
}
// 用 connect_road 接入既有路网
async function connectRoad(prefab, x1, z1, x2, z2, opt={}){
  for (const off of [0, 60, -60, 120, -120, 200, -200]){
    const r = await call("cs2_connect_road",{prefab, x1:x1+off, z1:z1, x2:x2+off, z2:z2, snap: opt.snap||12});
    if (/"built":s*true/i.test(r)) return {ok:true, raw:r.replace(/\s+/g," ").slice(0,120)};
    if (!/in progress/i.test(r)) { await sleep(700); return {ok:false, raw:r.replace(/\s+/g," ").slice(0,110)}; }
    await sleep(700);
  }
  return {ok:false, raw:"connect 失败"};
}
module.exports.connectRoad = connectRoad;
module.exports.buildLine = buildLine;
