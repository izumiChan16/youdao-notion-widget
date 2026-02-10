# youdao_webdict

一个用于学习前后端协作的最小词典项目：  
前端页面模仿有道布局，后端代理调用有道接口，并把 JSON 返回给前端渲染。

## 1. 系统架构

项目分成两层：

1. `public/` 前端静态资源（HTML/CSS/JS）
2. `server/` 本地开发后端（Node HTTP Server）
3. `api/` Vercel Serverless Functions（线上部署用）

请求链路：

1. 浏览器访问 `http://127.0.0.1:3000/`，后端返回 `public/index.html`
2. 前端发起 `GET /api/suggest?q=...` 和 `GET /api/dict?q=...`
3. 本地环境由 `server/index.js` 处理；Vercel 环境由 `api/*.js` 处理
4. 后端把有道响应包装成 JSON 返回前端
5. 前端解析 JSON，渲染词条内容

这样做的核心价值：

1. 避免浏览器直接跨域请求第三方接口（CORS 问题）
2. 后续如果需要签名、鉴权，只改后端，不改前端
3. 前端和第三方 API 解耦，接口更稳定

## 2. 目录说明

1. `server/index.js`：后端入口，负责静态文件服务和 API 代理
2. `api/dict.js`：Vercel 词典代理函数
3. `api/suggest.js`：Vercel 联想词代理函数
4. `lib/youdao.js`：本地和 Vercel 共享的有道请求逻辑
5. `public/index.html`：页面结构（仿有道）
6. `public/styles.css`：页面样式（固定 `720x505`，适合 Notion widget）
7. `public/main.js`：前端交互与 JSON 渲染逻辑
8. `public/assets/youdao-logo.png`：有道 logo 资源
9. `scripts/smoke-test.js`：本地冒烟测试（检查首页、logo、suggest、dict）

## 3. 前端和后端各自做什么

后端职责（`server/index.js`）：

1. 提供 `GET /api/suggest`
2. 提供 `GET /api/dict`
3. 请求有道接口并返回结果
4. 提供静态资源（HTML/CSS/JS/图片）

Vercel 后端职责（`api/*.js`）：

1. 提供同名接口 `GET /api/suggest`、`GET /api/dict`
2. 部署后自动作为 Serverless Functions 运行
3. 与前端同域，无需改前端请求地址

前端职责（`public/main.js`）：

1. 输入监听和回车/按钮查询
2. 调用 `/api/suggest` 渲染联想词下拉
3. 调用 `/api/dict` 渲染单词、音标、简明释义、柯林斯释义、考试标签、词形变化
4. 默认查询 `hello`

## 4. 如何运行

如果你本机 `node` 在 PATH 里：

```bash
npm run dev
```

然后访问：

```text
http://127.0.0.1:3000
```

如果你想快速验证接口与页面连通性：

```bash
npm run smoke
```

## 5. 部署到 Vercel

1. 登录 Vercel，导入此仓库
2. Framework Preset 选 `Other`
3. Build Command 留空，Output Directory 留空（使用默认静态 + `api/*`）
4. 点击 Deploy

详细步骤见：`DEPLOY.md`

命令行方式：

```bash
npx vercel
npx vercel --prod
```

部署后访问：

1. `/` 会加载 `public/index.html`
2. `/api/dict?q=hello`
3. `/api/suggest?q=hello`

## 6. 你可以怎么继续学

1. 在 `public/main.js` 里删掉一段渲染代码，观察页面变化（练前端数据绑定思维）
2. 在 `server/index.js` 给 `/api/dict` 增加超时和重试（练后端鲁棒性）
3. 把“原始 JSON 面板”改成“例句卡片”展示（练 JSON 结构抽取）
