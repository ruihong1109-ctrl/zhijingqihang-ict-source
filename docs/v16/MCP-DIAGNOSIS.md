# MCP工具发现故障定位

2026-10-14，统筹核验。插件已安装且OAuth完成；旧聊天刷新重选和独立新聊天均无工具。插件设置“刷新工具”返回更新失败。HTTP日志有/mcp请求，但只有200/ok，不能判断RPC成功。

## 已取得的直接证据

仅增加固定枚举/布尔/状态码诊断，不记录请求值、身份头、subject或密钥。源码c9e12e2，125/125组回归、Sites构建r8通过。

诊断版Sites13/env5，部署appgdep_6acf583a9f308191b39d320a51eafca6，succeeded；云端源码6a430aba45a259ae9b74b92fa02306fb72164c49。

香港时间18:24:16首次同步：

|方法|带_meta|带cursor|HTTP|RPC错误|工具数|
|---|---|---|---|---|---|
|server/discover|true|false|200|-32602|未返回|
|initialize|false|false|200|-32601|未返回|
|initialize|false|false|200|-32601|未返回|

根因：现代发现请求携带标准元信息，被emptyParams校验拒绝；客户端回退旧握手也失败。没有成功tools/list记录，不能记成工具数0。

## 修复范围

允许协议外层_meta，保持业务参数、身份白名单、服务端时间、调用批次和体积上限；补充标准成功响应类型与发现缓存字段。不会以_meta身份作为权限依据。修复后的线上工具发现、身份调用、受限调度与自然云端运行仍需分别验证。

规范依据：[Discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)、[Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)、[Base protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic)。

## 修复后的原生发现结果

本地6c11651对应Sites14已于2026-10-14 18:33:02发布。实际server/discover与tools/list均成功，toolCount=3。根因修复已验证；独立新聊天正在检查工具调用与身份，尚无自然调度证据。部署信息见PUBLIC-RELEASE.md。
