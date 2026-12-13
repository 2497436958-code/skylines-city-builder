const { spawn } = require("child_process");
const p = spawn(process.execPath, [process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js"], { stdio: ["pipe","pipe","pipe"] });
let buf = ""; const pending = new Map();
p.stdout.on("data", d => { buf += d.toString(); let i;
  while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0,i).trim(); buf = buf.slice(i+1);
    if (!line) continue; let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } });
p.stderr.on("data", () => {});
let id = 0;
const send = (method, params) => { const mid = ++id; return new Promise(res => { pending.set(mid,res); p.stdin.write(JSON.stringify({jsonrpc:"2.0",id:mid,method,params})+"\n"); }); };
(async () => {
  await send("initialize", { protocolVersion:"2024-11-05", capabilities:{}, clientInfo:{name:"p",version:"1"} });
  p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})+"\n");
  const tl = await send("tools/list", {});
  const tools = tl.result.tools;
  console.log("=== 全部 " + tools.length + " 个工具 ===");
  console.log(tools.map(t => t.name).join(", "));
  console.log("\n=== 逐个调用只读工具 ===");
  const calls = [
    ["cs2_ping", {}],
    ["cs2_game_state", {}],
    ["cs2_screenshot", {}],
    ["cs2_find_prefabs", { query: "residential" }],
    ["cs2_tiles_info", {}],
    ["cs2_notifications", {}],
    ["cs2_list_zones", {}],
    ["cs2_list_buildings", {}],
    ["cs2_get_camera", {}],
    ["cs2_city_overview", {}],
    ["cs2_statistics", {}],
    ["cs2_budget", {}]
  ];
  for (const [name, args] of calls) {
    const c = await send("tools/call", { name, arguments: args });
    const txt = c.result?.content?.[0]?.text ?? (c.error ? "ERROR: " + JSON.stringify(c.error).slice(0,200) : JSON.stringify(c.result));
    const flat = String(txt).replace(/\s+/g," ").slice(0, 150);
    const bad = /error|exception|fail|null/i.test(String(txt).slice(0,400));
    console.log(`${bad ? "!! " : "OK "} ${name.padEnd(22)} ${flat}`);
  }
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
