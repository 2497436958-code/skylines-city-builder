const { spawn } = require("child_process");
const SERVER = process.env.CS2_MCP_SERVER || "C:/Users/<you>/.codex/mcp/cs2-mcp/mcp-server/dist/index.js";
const p = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"] });
let buf = "";
const pending = new Map();
p.stdout.on("data", d => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let msg; try { msg = JSON.parse(line); } catch { console.log("[non-json]", line.slice(0,200)); continue; }
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else console.log("[notify]", msg.method || JSON.stringify(msg).slice(0,120));
  }
});
p.stderr.on("data", d => process.stderr.write("[stderr] " + d.toString()));
let id = 0;
function send(method, params) {
  const mid = ++id;
  return new Promise(res => { pending.set(mid, res); p.stdin.write(JSON.stringify({ jsonrpc:"2.0", id:mid, method, params }) + "\n"); });
}
(async () => {
  const init = await send("initialize", { protocolVersion:"2024-11-05", capabilities:{}, clientInfo:{name:"probe",version:"1.0"} });
  console.log("=== initialize ===");
  console.log(JSON.stringify(init.result?.serverInfo), "protocol:", init.result?.protocolVersion);
  p.stdin.write(JSON.stringify({ jsonrpc:"2.0", method:"notifications/initialized" }) + "\n");

  const tl = await send("tools/list", {});
  const tools = tl.result?.tools || [];
  console.log("\n=== tools/list: " + tools.length + " 个工具 ===");
  console.log(tools.slice(0, 40).map(t => t.name).join(", "));

  for (const name of ["cs2_ping", "cs2_game_state"]) {
    const c = await send("tools/call", { name, arguments: {} });
    console.log(`\n=== tools/call ${name} ===`);
    console.log(JSON.stringify(c.result?.content?.[0]?.text ?? c.error ?? c.result).slice(0, 700));
  }
  p.kill();
  process.exit(0);
})().catch(e => { console.error("ERR", e); process.exit(1); });
