# 部署指南（DEPLOYMENT-GUIDE）

## 一、本地构建与检查

需要 Node.js 22.23.4 或更高版本（本次使用 Node 26.13）。

```powershell
npm install
npm run build
npm run audit
npm run test:mobile
npm run reports
```

- `npm run build`：生成 `dist/`（103 个 HTML 页面，其中 100 个可索引）。
- `npm run audit`：SEO、链接、内容、品牌数据、风险档案五项审计；有错误时退出码为 1。也可分别运行 `audit:seo`、`audit:links`、`audit:content`、`audit:providers`、`audit:risk`。
- `npm run test:mobile`：用本机 Chrome/Edge 在 9 种宽度下检查 16 个页面；找不到浏览器时设置 `CHROME_PATH`。
- `npm run preview`：本地预览构建结果。

## 二、Cloudflare Pages

1. 把项目推送到 Git 仓库（`source-materials/`、`reports/` 可以一起提交，它们不会被发布；如不希望公开原始资料，请使用私有仓库或在 `.gitignore` 中排除 `source-materials/`）。
2. Cloudflare Pages → 新建项目 → 连接仓库：
   - 构建命令：`npm run build`
   - 输出目录：`dist`
   - 环境变量：`NODE_VERSION=22`（或更高）
3. 绑定自定义域名 `jichangzh.blog`。
4. **www 跳转**：在 Cloudflare 的“Redirect Rules”或“Bulk Redirects”中添加 `www.jichangzh.blog/*` → `https://jichangzh.blog/$1`，状态码 301。Pages 的 `_redirects` 不能按主机名跳转。
5. **HTTPS**：在 SSL/TLS 中开启“Always Use HTTPS”。
6. 尾部斜杠：Pages 会把 `/path` 自动 308 到 `/path/`（目录形式的 index.html），与站点规范一致。
7. 404：`dist/404.html` 会被 Pages 用作 404 页面，返回 404 状态码。
8. `public/_headers` 已设置静态资源缓存与基础安全头。

## 三、上线后立即检查

- [ ] `https://jichangzh.blog/` 返回 200；`http://` 与 `www` 都 301 到规范地址。
- [ ] `https://jichangzh.blog/robots.txt`、`/sitemap.xml` 可访问。
- [ ] `https://jichangzh.blog/82a09b01f2d3a96e1824ffebd643bf78.txt` 可访问且内容为密钥本身。
- [ ] 随机打开一个不存在的地址，返回 404 而不是 200。
- [ ] 按 BING-WEBMASTER-SETUP.md 验证站点、提交 sitemap，执行 `node scripts/indexnow.mjs --submit`。

## 四、修改资料后的发布流程

1. 修改 `src/data/providers/*.json`、`src/data/risk/records.json` 或内容文件。
2. 实质性修改：更新对应的日期（`pages.json` 的 `updated`、文章的 `updatedDate`、风险记录的 `checkedAt`），并在 `src/data/changelog.json` 或风险日志中记一笔。
3. `npm run build && npm run audit`，通过后部署。
4. 部署完成后 `node scripts/indexnow.mjs --submit`（只会提交实际变化的页面）。

如需从站长更新的资料库重新导入品牌数据：把新的 `brands_*.json` 放进 `source-materials/brands/`，执行 `node scripts/import-providers.mjs --force`，再运行审计核对差异。注意 `--force` 会覆盖 `src/data/providers/` 下的手工修改。
