# Cities: Skylines II 城市自动化脚本

通过 CS2MCP 的 JSON-RPC / MCP Server 驱动《Cities: Skylines II》的实测 Node.js 脚本集。

包含道路建造与连接、分区、建筑放置、模拟推进、环城快速路生成、路网/节点分析，以及从城市中提取的规划数据。

## 前提

- Node.js 18 或更高版本
- 已启动游戏并加载 CS2MCP 桥接 Mod
- 已构建 CS2MCP MCP Server

配置 MCP Server 路径后运行：

```powershell
$env:CS2_MCP_SERVER = 'C:\\path\\to\\cs2-mcp\\mcp-server\\dist\\index.js'
node .\\mcp-scripts\\build_ring.js
```

部分使用 Placemaker 语言文件的探测脚本还需要：

```powershell
$env:PLACEMAKER_LANG_DIR = 'C:\\path\\to\\Placemaker\\Lang'
```

## 目录

- `mcp-scripts/`：MCP 客户端封装、道路/分区/模拟/审计脚本
- `city-data/`：真实城市中提取的锚点、设施、停车与地形要素数据
- `showcase/`：实际执行过程的游戏截图

## 安全与范围

本仓不包含游戏文件、Mod 二进制、账户信息或城市存档。脚本会改变当前加载城市，运行前请备份存档。

## 许可

除非单个文件另有说明，本仓原创脚本与数据按 MIT License 发布。CS2MCP、游戏本体和第三方 Mod 分别受其原有许可证约束。
