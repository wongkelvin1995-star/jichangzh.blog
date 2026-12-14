# Bing Webmaster Tools 设置指南（BING-WEBMASTER-SETUP）

以下操作需要站长本人登录完成。本次没有站长账户授权，**没有执行任何外部平台操作**，也没有完成站点验证。

参考：Bing Webmaster Guidelines（https://www.bing.com/webmasters/help/bing-webmaster-guidelines-30fba23a）、IndexNow 文档（https://www.indexnow.org/documentation）。

## 1. 站点所有权验证

1. 打开 https://www.bing.com/webmasters ，用微软账户登录，添加站点 `https://jichangzh.blog/`。
2. 推荐方式：
   - **从 Google Search Console 导入**（如果已在 GSC 验证）；或
   - **DNS 验证**：在 Cloudflare DNS 添加 Bing 给出的 CNAME 记录；或
   - **XML 文件验证**：把 Bing 提供的 `BingSiteAuth.xml` 放进 `public/`，重新构建部署；或
   - **meta 标签**：在 `src/layouts/Base.astro` 的 `<head>` 中加入 Bing 给出的 `<meta name="msvalidate.01" content="…">`。
3. 验证后不要删除验证文件或记录。

## 2. 提交 Sitemap

在“Sitemaps”中提交 `https://jichangzh.blog/sitemap.xml`。robots.txt 已声明同一地址。提交后状态应为“成功”，发现的 URL 数应为 100（页面数变化时以 `npm run reports` 生成的 SEO-URL-REGISTRY.json 为准）。

## 3. IndexNow

1. 部署后打开 `https://jichangzh.blog/82a09b01f2d3a96e1824ffebd643bf78.txt`，确认内容是同一串密钥。
2. 执行 `node scripts/indexnow.mjs --submit`；首次会提交全部 100 个 URL。
3. 在 Bing Webmaster Tools 的“IndexNow”页面查看接收情况。之后每次部署后执行同一命令。

## 4. URL Inspection

逐个检查：`/`、`/ranking/`、`/providers/`、`/pricing/`、`/risk/`、`/providers/lingdongyun/`、`/methodology/`、`/author/kelvin/`。确认：可以抓取、canonical 是页面自身、识别到的结构化数据（WebSite、ItemList、FAQPage、BreadcrumbList、Article、ProfilePage）没有报错。

## 5. Site Explorer 与 Site Scan

- Site Explorer：查看已发现的目录结构，确认没有意外的 URL（例如带参数的搜索页）。
- Site Scan：运行一次全站扫描，与本地 `npm run audit` 的结果对照。重点看 Title/Description 重复、缺少 H1、4xx/5xx。

## 6. Recommendations

查看“Recommendations”中的 SEO 建议；涉及内容事实的建议（例如“增加更多内容”）按编辑政策处理，不为了消除提示而堆砌文字。

## 7. 搜索表现与索引覆盖

- “Search Performance”：按 BING-SEO-TRACKING.md 记录展示次数、点击、CTR、平均排名，以及“机场推荐”等核心词对应的 URL。
- 索引覆盖与抓取异常：关注“Crawl errors”“Blocked by robots.txt”（应为 0）与 noindex 页面（应只有 /search/、/faq/）。

## 8. 需要站长决定的设置

- 地区与语言：站点为简体中文，面向中文读者；Bing 的目标国家设置请按实际运营情况选择。
- 是否同时提交到其他支持 IndexNow 的搜索引擎：IndexNow 的一次提交会共享给参与的搜索引擎，无需重复操作。
