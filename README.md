# 机场综合 jichangzh.blog

2026 年度机场综合横评门户：34 家品牌资料库、TOP 12 编辑推荐与分级、价格比较、风险预警档案。Astro 静态站点，兼容 Cloudflare Pages。

## 常用命令

```powershell
npm install
npm run build          # 构建到 dist/
npm run preview        # 本地预览
npm run audit          # 全部审计（也可单独运行 audit:seo / audit:content / audit:links / audit:providers / audit:risk）
npm run test:mobile    # 9 种宽度的移动端布局测试（需要本机 Chrome 或 Edge）
npm run reports        # 重新生成 reports/ 中的数据类报告
npm run indexnow       # IndexNow 预览；上线后用 node scripts/indexnow.mjs --submit 提交
```

## 数据在哪里改

| 内容 | 文件 |
|---|---|
| 品牌价格、套餐、推广链接（唯一数据源） | `src/data/providers/<slug>.json` |
| TOP 12 顺序与分级 | `src/data/rankings/editorial.json` |
| 页面 Title / H1 / Description / 主关键词 | `src/data/seo/pages.json` |
| 风险档案 | `src/data/risk/records.json` |
| FAQ | `src/data/faq.json` |
| 专题、风险知识页与文章正文 | `src/content/` |
| 撰写规范 | `docs/CONTENT-BRIEF.md` |

交付报告、部署与维护说明见 `reports/`，从 `reports/FINAL-SEO-AUDIT-REPORT.md` 开始阅读。`source-materials/` 是站长提供的原始资料，不会被发布。
