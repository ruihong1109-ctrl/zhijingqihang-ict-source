# v13 邮箱账号与可选 ChatGPT 身份

日期：2026-10-11。实现文件：`platform/auth-v13.mjs`、`platform/auth-v13.sql`；API 接线已在 `platform/api.mjs` 完成。账号代理已释放 API 文件供主代理继续整合。所有验证均在本地 Node 24 / SQLite 上进行。

## 主代理接线

1. 在基础 `schema.sql` 后显式应用 `auth-v13.sql`，由本地启动迁移与托管追加迁移执行。请求处理器不运行 DDL。D1/Drizzle 版本可去掉 PRAGMA，添加所需 statement-breakpoint。不要重建或替换 `users` / `sessions` / 学习表。
2. 托管同步必须包含 `auth-v13.mjs`。公开 Worker 继续强制 `AUTH_MODE=sites`，允许匿名访问邮箱注册、登录及公开浏览接口。Sites dispatch 必须清除外部伪造身份头并独占注入可信 `oai-authenticated-*`，禁止绕过 dispatch 直接访问同一 Worker。
3. 保留本地服务强制 `AUTH_MODE=local`、剥除 Sites 身份头的处理。注册页面实际强制用户勾选隐私同意；本地省略同意字段的兼容只供旧测试/开发调用。
4. `routes` 已展开 `AUTH_ROUTES`。`createAuthContext({store,request,env})` 读取会话；认证路由交给 `handleAuth({store,request,env,auth},path,input)`；业务路由通过 `requireAuth(auth,request,env)` 获取 `{row,actor,userId}`。新增业务路由继续在请求入口校验同源，校验并读取 JSON 后再调用自己的模块。
5. 已有 `AUTH_RATE_LIMIT` 错误处理会设置 HTTP `Retry-After`。新增模块的 actor 使用上述 `actor`，不要根据请求 body、profile 或数据库 email 自行推断角色。
6. 前端根据 `authMethod` 识别当前身份。`authMode:'sites'` 表示部署信任模式，邮箱密码在该模式下同样可用。需要绑定 ChatGPT 时先取得可信 Sites 身份，再带着原邮箱 cookie 和当前密码提交绑定；不要先清除邮箱会话。

迁移未完成时，公开邮箱操作返回 `503 AUTH_MIGRATION_REQUIRED`；旧 Sites 登录仍可使用。只有 `local` 开发模式保留无追加表时的旧邮箱路径。`/auth/options` 描述已实现的能力；可用环境需要上述存储迁移和公开访问接线。

## 准确响应字段

所有路径前缀为 `/api/platform`。成功返回 JSON；错误统一为 `{error:{code,message,details?}}`，不包含密码、SQL 或内部堆栈。成功响应和错误响应使用 `Cache-Control: no-store`。

`GET /auth/options` 无需登录或数据库，Sites 模式的完整返回：

```json
{
  "emailPassword": true,
  "sms": false,
  "emailRecovery": false,
  "chatgpt": true,
  "privacyVersion": "2026-10-11",
  "capabilities": {
    "emailPassword": true,
    "emailVerification": false,
    "emailRecovery": false,
    "sms": false,
    "wechat": false,
    "qq": false,
    "bindEmail": true,
    "bindChatgpt": true,
    "accountMerge": false,
    "unlinkIdentity": false
  },
  "signInPath": "/signin-with-chatgpt?return_to=%2Fplatform.html%23%2Flearn",
  "signOutPath": "/signout-with-chatgpt?return_to=%2Fplatform.html%23%2Flearn"
}
```

Local 模式：`chatgpt:false`、`capabilities.bindChatgpt:false`，省略 `signInPath` / `signOutPath`，其余字段相同。

`GET /session` 的字段固定如下；注册、登录、成功绑定、退出也使用同一结构：

```json
{
  "user": {
    "id": "持久化的原始user_id",
    "email": "learner@example.com",
    "name": "同学",
    "role": "student",
    "profile": {}
  },
  "csrfToken": "64位小写十六进制令牌",
  "authMode": "sites",
  "authMethod": "email",
  "privacyVersion": "2026-10-11",
  "capabilities": {
    "emailPassword": true,
    "emailVerification": false,
    "emailRecovery": false,
    "sms": false,
    "wechat": false,
    "qq": false,
    "bindEmail": true,
    "bindChatgpt": true,
    "accountMerge": false,
    "unlinkIdentity": false
  },
  "signInPath": "/signin-with-chatgpt?return_to=%2Fplatform.html%23%2Flearn",
  "signOutPath": "/signout-with-chatgpt?return_to=%2Fplatform.html%23%2Flearn"
}
```

- `authMode`: `sites` 或 `local`；`authMethod`: `email`、`chatgpt` 或 `null`。
- 匿名/退出：`user:null`、`csrfToken:null`、`authMethod:null`，保留其他字段；Local 省略跳转路径。
- 角色来自服务端授权，可为 `student` / `teacher` / `admin`。仅当前匹配成功的 Sites 身份可以使用邮箱白名单；邮箱会话不会从自动 Sites 头、旧 Sites 行中的邮箱或 profile 获得邮箱白名单权限。用户 ID 白名单适用于两种登录方式。
- `user.email` 是原用户行的显示邮箱，可为空；Sites 账号绑定不同邮箱后，它仍可能是 Sites 显示邮箱。可登录的邮箱以身份列表中 `type:'email'` 的 `label` 为准。
- `GET /status` 返回 `{version:'v13',modelConfigured,storageConfigured,authMode,authOptions}`，其中 `authOptions` 为上述完整 options 对象。

## 注册、登录、退出

| 接口 | 请求 | 成功 |
| --- | --- | --- |
| `POST /auth/register` | `{email,password,name?,consent:true}` | 200，session 结构 + 新 cookie |
| `POST /auth/login` | `{email,password}` | 200，session 结构 + 新 cookie |
| `POST /auth/logout` | 无 body 或 `{}` | 200，匿名 session 结构 + 清除 cookie |
| `GET /auth/identities` | 当前 cookie | 200，`{identities,capabilities,privacyVersion}` |

邮箱去首尾空白并转小写，最长254字符且须符合邮箱格式。密码10–128字符，不去空白；姓名1–80字符、去首尾空白，默认“同学”。未知字段（包括 `role` / `userId`）返回422。

公开注册只接受布尔 `consent:true`，缺失/false/字符串返回 `403 PRIVACY_CONSENT_REQUIRED`。Local 模式可省略字段；显式 false 仍拒绝。省略同意不生成已接受记录。只记录实际明确接受的版本、用途、用户、身份及时间；不补造旧账号同意记录。

所有写请求须 `Content-Type: application/json`（需要 JSON body 的接口）和精确同源 `Origin`，拒绝 `Sec-Fetch-Site: cross-site`。已有有效会话时，注册和登录也必须携带当前 `x-csrf-token`。匿名注册/登录由同源检查保护；成功后使用返回的 CSRF token 进行其他写操作。

登录成功更新随机 cookie 和 CSRF，并撤销当前旧会话；绑定成功撤销该用户的全部旧会话并签发新的当前会话；退出撤销当前会话。Cookie 为 `platform_session`、`HttpOnly`、`SameSite=Lax`、`Path=/`、有效7天；HTTPS 时加 `Secure`。数据库只保存 cookie 的 SHA-256 摘要。

有效邮箱会话优先于自动 Sites 头，包括格式错误的自动头。Sites 会话每次必须匹配可信 subject，邮箱头不能替代 subject。旧 Sites 会话没有新映射时走严格的原 subject 校验；已有映射错误时直接拒绝，不能退回旧校验。匿名 `GET /session` 在有可信 Sites subject 时维持原有 Sites 登录行为。

邮箱密码使用随机16字节盐、PBKDF2-SHA256 / 100000轮 / 256位输出，与旧账号格式兼容。未知邮箱与密码错误统一 `401 INVALID_CREDENTIALS`，未知邮箱也进行密码派生。邮箱身份始终 `verified:false`；没有发送验证邮件。

`identities` 每项仅为 `{type,label,verified,createdAt}`：`type` 为 `email` / `chatgpt`。ChatGPT 的 `verified:true` 表示 Sites 供应的身份认证，不表示平台验证了邮箱所有权。列表只返回当前用户的身份，包含未配置渠道的 capabilities，不返回凭据、provider subject 或内部身份 ID。

## 绑定与冲突

| 接口 | 请求 | 验证 |
| --- | --- | --- |
| `POST /auth/bind/email` | `{email,password,consent:true,currentPassword?}` | 匹配的 Sites 会话可添加未被占用邮箱；邮箱会话还需验证 `currentPassword`，同邮箱时可用 `password` 作为当前密码 |
| `POST /auth/bind/chatgpt` | `{password,consent:true}` | 现有邮箱密码 + 当前可信 Sites subject + 同源 + CSRF |

每个 user 最多绑定一个邮箱身份、一个 Sites 身份。成功保留同一 `user_id`、所有课程与存档，返回新的 session 结构。绑定过程、隐私同意、审计及会话撤销在一个原子 batch 中完成；并发抢绑只有一个成功。

绑定邮箱若已存在，先验证该邮箱的现有密码；错误密码返回401，正确密码且身份属于另一 user 返回 `409 ACCOUNT_LINK_CONFLICT`。绑定 Sites 若 subject 已有另一 user，也返回该冲突。即使两账号邮箱相同、档案为空或双方凭据验证通过，也不会转移身份或合并数据。当前账号已有同类身份返回 `409 IDENTITY_ALREADY_BOUND`；接口不能重设密码。

用户可直接在原 Sites 会话内添加尚未占用的邮箱密码，以后通过邮箱登录恢复原档案；或在原邮箱会话中验证密码并绑定尚未建立独立档案的 Sites 身份。已有两个账号的合并需要另行设计人工验证和数据冲突处理。

## 频控与未开放能力

频控持久化在 `auth_rate_limits`，通过 SQL 原子条件更新预留次数；有效 JSON 的成功、失败及字段无效尝试都计数。成功登录不清零。键保存摘要，当前处理器不存原始 IP 或密码。

| 操作 | 限额 | 窗口 |
| --- | --- | --- |
| 注册 | 每IP 20次、全局200次 | 1小时 |
| 登录 | 每IP 60次、每归一化邮箱10次、全局500次 | 15分钟 |
| 绑定 | 每用户10次 | 15分钟 |

公开环境 IP 只使用运行时供应的 `cf-connecting-ip`；无有效值时共用保守桶。Local 忽略伪造的 CF / forwarded IP 头，使用共用桶。部署必须保证外部客户端不能覆盖运行时 IP 头。超过限额返回 `429 AUTH_RATE_LIMIT`，`error.details.retryAfterSeconds` 与 HTTP `Retry-After` 给出等待秒数。每次认证尝试最多清理100条过期计数。

`POST /auth/sms`、`/auth/recovery`、`/auth/verify-email` 返回 `503 AUTH_CHANNEL_UNAVAILABLE`；已登录、CSRF有效的 `POST /auth/unbind` 同样返回未开放。微信、QQ、邮箱发送、密码找回、身份解绑、账号合并均通过 capabilities 标为 false，没有供应商实现或发送记录。

## 追加表与保留数据

- `auth_identities`：稳定 subject 映射到原 user、加盐凭据、身份状态；邮箱和 Sites 以各自 provider/subject 唯一，不按 email 自动关联。
- `auth_session_identities`：新会话的身份与部署模式。原 `sessions` / cookie 命名保持兼容。
- `auth_consents`：实际接受的隐私版本、用途与时间。
- `auth_rate_limits`：原子频控计数。
- `auth_v13_schema`：完整迁移后的 readiness 标志。审计使用原 `audit_log`。

迁移从旧 local 行复制密码到邮箱身份表，从旧 Sites 行复制 subject 到 Sites 身份表；不删除用户、学习或会话数据。重复执行不重复建身份或生成同意记录。追加表启用后，邮箱认证以 `auth_identities.password_hash` 为准；`users.password_hash` 仅保留原约束和旧版本兼容，新绑定到 Sites 用户的密码只存身份表。

## 本地测试证据

```sh
node --test tests/platform-auth-v13.test.mjs
node --test tests/platform-api.test.mjs tests/platform-agent.test.mjs
```

使用用户指定的 Node 24 运行时（v24.19.0）。结果：认证19/19；现有 API + Agent 99/99。认证测试使用真实 SQLite、基础 schema 及显式追加 SQL，独立验证迁移前后的行为；现有回归使用主代理已接线的 local-db 启动迁移。覆盖公开 Sites 模式下无 ChatGPT 头注册登录、存档恢复、邮箱会话优先、格式错误自动头、同意与角色边界、CSRF与会话固定、持久频控、未配置渠道、两种方向的绑定、旧账号迁移、并发抢绑及注册、跨用户身份映射拒绝。公开 Worker 部署与真实浏览器交互由主代理继续验收。

仓库规定的 `node scripts/verify.mjs --all` 已执行：当时92/93组通过。唯一失败为 `tests/platform-v13-integration.test.mjs` 的 `optional course diagnosis records a skip, never a fabricated score, and survives later edits`：尚未接入的 diagnostic/skip 返回404，预期200。该路由由主代理在接管 API 后整合；账号代理未修改业务路由。其余组含旧 API、认证、内容、题库、托管追加迁移、transfer 均通过。API 释放后的整合结果以主代理后续全检为准。
