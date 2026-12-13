const fs=require("fs");
for (const f of ["Maps/Tampere.cok","Maps/Mountain Village.cok"]) {
  const p="E:/CS2/Cities2_Data/Content/Game/"+f;
  const t=fs.readFileSync(p,"latin1");
  console.log(`\n===== ${f} (${(fs.statSync(p).size/1e6).toFixed(0)}MB) =====`);
  for (const n of ["250000","200000","150000","100000","90000","500000"]) {
    let i=t.indexOf(n), c=0;
    while(i>=0 && c<3){ const ctx=t.slice(Math.max(0,i-150),i+150).replace(/[^\x20-\x7E]/g,".");
      if(/popul|milestone|resident|citizen|limit|cap/i.test(ctx)) { console.log(`[${n}] ...${ctx}...`); break; }
      i=t.indexOf(n,i+1); c++; }
  }
}
