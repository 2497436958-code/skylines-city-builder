const L = require("D:/Apps/Codex/2026-12-01/wo-da/work/citylib.js");
(async()=>{
  await L.client();
  const g = await L.J("cs2_gridmap",{layer:"groundWater"});
  const N=g.textureSize, cell=g.cellSize, min=g.worldMin, v=g.values;
  console.log(`=== 坦佩雷全图 水体 ${N}x${N} (每格${cell}m, 2格合并=112m) ===`);
  console.log("图例: ~ 深水  - 浅水  . 陆地     X 轴(每8列标一次)");
  let hdr = "        ";
  for (let c=0;c<N;c+=2) hdr += (c%16===0) ? String(Math.round(min+c*cell)).slice(-5).padStart(5) : "     ";
  console.log(hdr);
  for (let r=0;r<N;r+=2){
    let row="";
    for (let c=0;c<N;c+=2){
      const a=v[r*N+c]||0, b=v[r*N+c+1]||0;
      row += (Math.max(a,b)>8?"~":(Math.max(a,b)>0.3?"-":"."));
    }
    console.log(String(Math.round(min+(r+0.5)*cell)).padStart(6)+" "+row);
  }
  console.log("      X 从 " + min + " 到 " + g.worldMax);
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
