const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio:["pipe","pipe","pipe"] });
let buf=""; const pending=new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
    if(!line) continue; let m; try{m=JSON.parse(line);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} } });
p.stderr.on("data",()=>{});
let id=0; const send=(m,pa)=>{const mid=++id;return new Promise(r=>{pending.set(mid,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method:m,params:pa})+"\n");});};
(async()=>{
  await send("initialize",{protocolVersion:"2024-11-05",capabilities:{},clientInfo:{name:"p",version:"1"}});
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const calls = [
    ["cs2_game_state", {}],
    ["cs2_city_overview", {}],
    ["cs2_budget", {}],
    ["cs2_demand", {}],
    ["cs2_city_services", {}],
    ["cs2_labor", {}],
    ["cs2_zoning", {}],
    ["cs2_list_buildings", {limit:5}],
    ["cs2_list_zones", {}],
    ["cs2_find_prefabs", {query:"house"}],
    ["cs2_get_taxes", {}],
    ["cs2_policies", {}],
    ["cs2_service_budgets", {}],
    ["cs2_notifications", {limit:5}],
    ["cs2_get_fees", {}],
    ["cs2_get_loan", {}],
    ["cs2_tiles_info", {}],
    ["cs2_list_roads", {limit:5}],
    ["cs2_list_transit_lines", {}],
    ["cs2_list_districts", {}],
    ["cs2_traffic", {limit:5}],
    ["cs2_gridmap", {layer:"landValue"}],
    ["cs2_terrain", {resolution:16}],
    ["cs2_list_objects", {limit:5}],
    ["cs2_road_graph", {x:0,z:0,radius:300}],
    ["cs2_buildings_near", {x:0,z:0,radius:200}],
    ["cs2_prefab_info", {name:"Residential"}]
  ];
  let ok=0, bad=0;
  for (const [name, args] of calls) {
    const c = await send("tools/call", { name, arguments: args });
    const txt = c.result?.content?.map(x=>x.text??"").join(" ") ?? "";
    const err = c.error ? "MCPERR " + JSON.stringify(c.error).slice(0,160)
              : /"error"\s*:|Exception|no city loaded/i.test(txt) ? "APPERR " + txt.slice(0,160)
              : null;
    if (err) { bad++; console.log(`FAIL ${name.padEnd(24)} ${err.replace(/\s+/g," ").slice(0,180)}`); }
    else { ok++; console.log(`OK   ${name.padEnd(24)} ${txt.replace(/\s+/g," ").slice(0,130)}`); }
  }
  console.log(`\n通过 ${ok} / 失败 ${bad} / 共 ${calls.length}`);
  p.kill(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
