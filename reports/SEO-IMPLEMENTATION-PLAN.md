# SEO 实施方案（SEO-IMPLEMENTATION-PLAN）

目标：集中首页的「机场推荐」搜索意图，避免全站关键词互抢，建立可被 Bing 完整抓取与理解的技术基础。以争取 Bing 国内版「机场推荐」自然结果前 10 为长期目标——这是目标，不是可以保证的结果。

## 一、已实施

### 1. 搜索意图与 URL 归属
- URL 注册表 `src/data/seo/pages.json`：48 个静态页面（46 个可索引）逐一登记主词、辅助词、意图、Title、H1、Description、主锚文本与相关页面；页面不自己写标题，统一从注册表读取。
- 品牌档案（34）以“品牌名 + 机场”为主词；文章（17）各有独立主词；风险个案页（3）只为官方公告可访问的事件建立。
- 300 个候选关键词（12 簇 × 25）全部映射到已存在的页面，并标注互抢风险。没有搜索量数据，全部标为“编辑候选（未验证搜索量）”。

### 2. 技术 SEO
- 全站静态 HTML，核心内容（榜单、价格表、风险表）无需 JavaScript 即可读取。
- 每页：唯一 Title、Description、H1，自身 canonical，Open Graph 与 Twitter 卡片，`lang="zh-CN"`，面包屑。
- URL 规范：HTTPS、非 www、尾部斜杠（`trailingSlash: 'always'`）。
- `sitemap.xml` 只收录 100 个可索引页面，`lastmod` 取内容更新日期；`robots.txt` 允许全部抓取并声明 sitemap；`/search/`、`/faq/`、404 为 noindex 且不在 sitemap 中，也不被 robots 屏蔽（搜索引擎可以读到 noindex）。
- 结构化数据：WebSite、Organization、Person、WebPage/CollectionPage/ProfilePage、ItemList、BreadcrumbList、Article/BlogPosting、FAQPage（问题与页面可见内容一致）。没有 AggregateRating、Review 或任何评分。
- 内部链接：所有页面距首页不超过 2 次点击；无孤立页面、无死链；主锚文本只指向其归属页。
- 推广链接 `rel="sponsored nofollow"`；普通站内链接不加 nofollow；不链接站长的其他站点。

### 3. 内容
- 首页 30 个模块，全部由数据源生成或为原创正文；年度结论只陈述资料能支持的事实。
- 18 个专题与指南、4 个风险知识页、17 篇文章，每页只回答一个问题；13 个重复意图的选题已并入专题。
- 58 题 FAQ，每题只在一个页面出现。

## 二、上线后要做的

1. 部署到 Cloudflare Pages 并绑定 jichangzh.blog（见 DEPLOYMENT-GUIDE.md），设置 www → 非 www 的 301。
2. 在 Bing Webmaster Tools 验证站点、提交 sitemap、执行首次 IndexNow 提交（见 BING-WEBMASTER-SETUP.md）。
3. 按 BING-SEO-TRACKING.md 的节点（第 7、14、30、60、90 天）记录真实数据。
4. 补充可复核的测试资料后，按测评标准发布分项测试结果——这是提升内容独特性与可信度最直接的一步。

## 三、刻意不做的

- 不创建为关键词服务的空壳页面或门页；不批量生成 300 个关键词页面。
- 不使用 meta keywords、隐藏文字、关键词堆砌。
- 不与站长名下其他站点互链，不复制其他站点的标题、结构与文案。
- 不为制造更新频率改动日期；IndexNow 只提交内容哈希实际变化的 URL。
