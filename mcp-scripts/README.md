# Codex × CS2MCP 城市自动化脚本

这些脚本是 Codex 用来**实控**《Cities: Skylines II》的执行层：通过 JSON-RPC 直接驱动
CS2MCP 的 MCP Server（默认 `C:\Users\<你>\.codex\mcp\cs2-mcp\mcp-server\dist\index.js`），
调用 `cs2_build_road` / `cs2_connect_road` / `cs2_zone_area` / `cs2_place_building` /
`cs2_run_simulation` 等工具。

> 脚本里的 MCP Server 路径写死为本地路径，按需改成你的实际路径即可。

## 运行前提

1. 游戏已启动并加载 CS2MCP Mod（桥接监听 `http://127.0.0.1:8642`）
2. MCP Server 已构建：`cd ~/.codex/mcp/cs2-mcp/mcp-server && npm install && npm run build`
3. Node.js ≥ 18

```powershell
node citylib.js        # 公共库示例
node build_ring.js     # 生成环城快速路
node mcp_write5.js     # 连通造路 + 分区 + 跑 24h 模拟
```

## 脚本清单

| 文件 | 说明 |
|---|---|
| `citylib.js` | **核心库**。封装 MCP 客户端与工具调用；`buildRoad` / `zone` / `place` 都带 12 次重试与「in progress」轮询（900ms 间隔），这是 MCP 异步返回的必需处理 |
| `build_ring.js` | 以椭圆（中心/半径/段数可配）生成 N 段闭合高速路，逐段打印成败并回读道路总数 |
| `mcp_write.js` ~ `mcp_write5.js` | 造路 → 分区 → 运行模拟 → 回读城市概览的完整闭环，v5 演示 `cs2_connect_road` 的自动吸附 |
| `mcp_road.js` | 道路工具专项：`cs2_build_road` / `cs2_replace_road` / `cs2_upgrade_road` |
| `mcp_probe.js` `mcp_probe2.js` `mcp_schema.js` `mcp_deep.js` | 桥接能力探测与工具 schema 抓取 |
| `mcp_cam.js` | 相机与截图：`cs2_set_camera` / `cs2_screenshot` |
| `mcp_final.js` | 收尾流程：跑模拟、统计通知、导出城市数据 |
| `merge-roads.js` | 相邻路段合并，避免碎路 |
| `grid.js` `nodes.js` `anchors.js` | 路网网格规划、节点分析、地块锚点提取 |
| `feas.js` | 方案可行性评估 |
| `map.js` `map2.js` `map3.js` `map4.js` `map5.js` `mapnum.js` `fullmap.js` | 地图要素遍历与坐标换算 |
| `gen-park.js` | 按公园配方自动生成绿带 |
| `audit.js` `inspect.js` `build.js` | 城市自检、建筑体检 |

## 配套数据（`../city-data/`）

`anchors.json`（地块锚点）、`amenities.json`（设施点）、`parking.json`（停车点）、
`beach.json`、`farmstead.json`、`fullmap.txt` —— 都是从游戏里提取出来的真实点位，
可直接喂给上面的脚本做规划。

## 截图（`../showcase/`）

`CS2-MCP-实控验证.png`（MCP 通道打通）、`城市现状-坦佩雷.png`、
`城市进度-环城快速路.png`（环城快速路建成）、`路网方案-修正预览.png`。
