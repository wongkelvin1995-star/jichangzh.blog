# 移动端界面验收（MOBILE-UI-AUDIT）

> 由 `npm run reports` 生成于 2026-12-14。数据来自项目内的数据源与构建结果，可随时重新生成。

测试时间：2026-12-14T05:58:09.077Z；浏览器：C:\Program Files\Google\Chrome\Application\chrome.exe（无头模式，DevTools 协议）。
宽度：360、375、390、430、768、1024、1280、1440、1920 px；页面 22 个：/、/ranking/、/ranking/s-plus/、/providers/、/providers/lingdongyun/、/providers/flycat/、/providers/kexinyun/、/pricing/、/compare/、/risk/、/risk/archive/2025/、/risk/cases/letsvpn-2026/、/topics/stable-nodes/、/topics/value/、/topics/cheap/、/topics/iepl/、/topics/clients/、/topics/monthly-plans/、/articles/iplc-vs-iepl/、/methodology/、/author/kelvin/、/search/。
结果：198 项检查，失败 0 项。

检查内容：整页横向溢出、H1 是否超出视口、正文元素是否超出视口、元素是否超出所在的内容卡片（表格容器内的局部横向滚动除外）、图片比例变形、移动端菜单能否展开。

2026-12-12 修复：测速图画廊与首页双列卡片使用固定最小列宽（320px / 300px），在 360px 屏幕上超出内容卡片 2–5px（没有超出屏幕，原检查未发现）。已把全站网格的最小列宽改为 min(固定值, 100%)，并新增“超出内容卡片”检查。

首页 H1 字号：360px：26px，375px：26px，390px：26px，430px：26px，768px：26px，1024px：34px，1280px：34px，1440px：34px，1920px：34px（规范：PC 32–38px，移动端 24–28px）。

## 人工查看（Claude 内置浏览器）

- 1440px：双栏布局，右侧栏含目录、年度 TOP 3、热门专题、风险警告、最新文章、品牌索引；表格在容器内横向滚动。
- 375px：单栏，导航收进“菜单”，搜索框占满一行，品牌档案的风险提示与披露在首屏可见。
- 站内搜索、价格表筛选（套餐类型）与按列排序已在浏览器中验证可用；没有 JavaScript 时表格内容完整可读。

## 无障碍

Lighthouse 无障碍得分见 PERFORMANCE-REPORT.md。风险状态同时用文字与颜色标注；表格使用 th/scope；所有交互可用键盘操作（details 菜单、按钮、表单）。
