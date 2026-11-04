# v15 发布核对

状态：原生发布成功；Sites第10版，public/active，环境修订4。

主站：https://first-shift-academy.ruihong1109.chatgpt.site/platform.html

旧简历链接：https://first-shift-pm-lab.ruihong1109.chatgpt.site/

目标源码文件 SHA256：

| 文件 | SHA256 |
|---|---|
| `public/platform.html` | `dbe568007d25f8b7505fc20766cd0386c7d3019ae726d576f7657cdaab24e273` |
| `public/platform.js` | `6a1896a51778c88367127e9b609809bfa367dfdac19c2ee2edddf52377028ab4` |
| `public/platform-entry.js` | `1a6a4f1b445018534ebb36bf9a10d84dd154b0b9d5d4850938b689d7a33c484a` |
| `public/platform-welcome.js` | `6d657d64e4bca5409ded7fd2cb222490c312c05c261a0502bd832bc2483206d2` |
| `public/platform-welcome.css` | `defc74f34bff2caa28db9dc9f93fa66636386202facf82a8462e191703e97375` |
| `public/platform-workspace.js` | `0253be99a1e0d9b8490766b0845b3004ec826ec9c027366dd899f90fa4f35b2f` |
| `runtime/platform/api.mjs` | `41ecb2a4db37f2b5842376f5c169c462c32181a80287bedc36766704bc5f0f42` |
| `public/platform-release.json` | `67e2a6ed3e5205ef7d61898edce7dc16e0539d6f718be4f7b713ea28e4c5e78a` |

同一Site及D1，无数据库迁移。补丁归档SHA256：`ed429bc26bbeb4fb9be6b89ab632ecafcb30da5ace231826ebf7c89159b4a9a0`。

## 发布回执

- 版本：`appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_fa026c4df460819184350100d70b2ba5`
- 部署：`appgdep_6acee134761081919d7897f2de227265`
- 终态：`succeeded`
- 托管源码：`de7c60eba9f9616fa77659737bf7a8eacfd7e94c`
- 8/8目标文件哈希匹配；仅允许列表文件变化，无迁移、密钥、权限或旧站变更。
- 本地Git代码：`2cf2f85`，PR5待同伴审阅。
- 通过已授权原发布聊天上传完整ZIP后，由Sites原生工具发布。消息Base64未成功交付，未用它宣称成功。

公开Browser验收：新版介绍、真实邮箱注册、首次引导保存、刷新恢复、旧简历URL跳转均通过。
