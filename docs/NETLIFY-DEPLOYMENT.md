# Netlify 部署 · 2026-10-19

## 已发布
- 地址：https://first-shift-academy-ruihong1109.netlify.app/
- Netlify site：d461ad9c-dc74-4b8c-bac6-b70321f4e33b
- 正式部署：6ad58a8676a3603cfc049c14
- 源码适配目录：`netlify-port/`

## 架构与账户
Netlify 托管108个公开静态资源及入口页；平台 API 通过受限 Netlify Function 连接固定原站后台。数据库、模型密钥、原有每小时调度仍在 Sites，非独立全栈迁移。
同一个邮箱账号访问同一套学习记录；不同域名登录会话独立，需要重新登录。原来的Sites网站与简历旧链接未修改。Netlify入口支持邮箱密码注册/登录，不提供Sites专属ChatGPT登录/绑定；仅有ChatGPT身份的用户可先在原站绑定邮箱。
API验证同源Origin与CSRF，禁止跨站请求，只转发必要headers和platform_session Cookie，去除oai身份头，固定上游且不跟随重定向，禁止缓存私人响应。遇到来源站保护返回502，不绕过保护。

## 验收
- 原工程126/126命令组通过。
- 新适配器12/12本地测试通过。
- 预览环境15项云端请求验证：匿名拒绝、跨站拒绝、注册、会话、保存与读取文档、CSRF拒绝、真实带教回复、退出与重新登录恢复。
- 模型运行392db201-507c-44ba-8397-4c193114c02d，deepseek-flash，succeeded，约5.4秒。
- 正式域名邮箱登录、读取同一文档和成功AI记录、退出通过；首页与platform.html HTTP200。
- 页面引用资源结果见`.tmp/netlify-migration/production-assets.json`。
- 本轮浏览器UI验收受连接关闭/CDP超时影响未完成；以上为真实HTTP/API验收，未宣称完整浏览器逐步走查。

## 更新命令
在netlify-port目录：
```
node build.mjs
node --test test/proxy.test.mjs
netlify deploy --dir publish --functions netlify/functions --site d461ad9c-dc74-4b8c-bac6-b70321f4e33b --no-build --prod
```
代码推送不会自动发布。原站修改前端后需重新执行上述构建发布；数据始终共用。Netlify同步函数有执行时限，超长模型请求仍需后续监测。没有新增付费订阅。

## 记录
本地临时验收账号仅用于部署测试，已退出，未创建定时任务。凭据仅在忽略目录权限0600文件，不打包、不提交。完整回执/日志在`.tmp/netlify-migration/`。
