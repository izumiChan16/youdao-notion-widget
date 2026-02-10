# Vercel 部署指南

这份文档只讲当前项目 `youdao_webdict` 的上线步骤。

## 1. 部署前确认

1. 项目结构包含以下目录/文件：
   - `public/`
   - `api/dict.js`
   - `api/suggest.js`
   - `vercel.json`
2. 本地可运行（可选，但推荐）：
   - 打开 `http://127.0.0.1:3000` 能查词

## 2. 方式 A：用 Vercel 网页部署（推荐）

1. 把项目推到 GitHub 仓库
2. 打开 https://vercel.com 并登录
3. 点击 `Add New...` -> `Project`
4. 选择你的 GitHub 仓库并 `Import`
5. 配置项保持默认即可：
   - Framework Preset: `Other`
   - Build Command: 留空
   - Output Directory: 留空
6. 点击 `Deploy`

部署完成后会得到类似：

```text
https://your-project-name.vercel.app
```

## 3. 方式 B：命令行部署

如果你本机可用 `node/npm`，在项目根目录执行：

```bash
npx vercel
```

首次会让你选择：

1. `Set up and deploy` -> `Y`
2. 选择账号
3. 选择项目目录（当前目录）
4. 是否覆盖默认设置 -> `N`（一般不需要）

发布正式环境：

```bash
npx vercel --prod
```

## 4. 上线后验证

部署成功后，检查这 3 个地址：

1. 首页：`https://你的域名/`
2. 词典接口：`https://你的域名/api/dict?q=hello`
3. 联想接口：`https://你的域名/api/suggest?q=hello`

如果 2 和 3 返回 JSON 且 `payload` 不为空，说明后端代理正常。

## 5. 常见问题

1. 首页 404  
   - 确认仓库里有 `vercel.json`，并且 `public/index.html` 存在。

2. 页面能开但查词失败  
   - 打开浏览器 DevTools 的 Network，看 `/api/dict` 返回内容。
   - 常见是上游接口偶发失败，刷新重试即可。

3. 部署成功但样式/脚本没更新  
   - 强制刷新浏览器（`Ctrl + F5`）。
   - 确认最新提交已触发 Vercel 重新部署。

## 6. 可选：绑定 Notion Widget 用域名

如果你用于 Notion Widget，建议：

1. 在 Vercel 项目里添加自定义域名（可选）
2. 用部署后的 HTTPS 地址嵌入 Notion
