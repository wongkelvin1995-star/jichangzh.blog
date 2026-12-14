# 关键词互抢检查（SEO-CANNIBALIZATION-REPORT）

> 由 `npm run reports` 生成于 2026-12-14。数据来自项目内的数据源与构建结果，可随时重新生成。

## 一、自动检查结果

- Title 重复：0 处；H1 重复：0 处；Description 重复：0 处。
- 关键词注册冲突（同一词登记在两个页面）：0 处。
- 主锚文本指向错误：0 处。
- 正文相似度超过阈值（一般页面 0.60，品牌档案之间 0.80）：0 处。

相似度最高的页面对（5 字符片段 Jaccard）：

- /providers/ermaoyun/ ~ /providers/xingdaomeng/: 0.34
- /providers/shandianyun/ ~ /providers/yuzhouyun/: 0.30
- /providers/sogoyun/ ~ /providers/xingdaomeng/: 0.29
- /providers/quanqiuyun/ ~ /providers/yifanyun/: 0.29
- /providers/bianyuan/ ~ /providers/sogoyun/: 0.29
- /providers/ermaoyun/ ~ /providers/quanqiuyun/: 0.28
- /providers/bianyuan/ ~ /providers/yifanyun/: 0.28
- /providers/bianyuan/ ~ /providers/kuaili/: 0.28

品牌档案之间的相似度最高为 0.41，来自共用的页面结构（字段名、说明文字）；每份档案的数字、套餐、限制与资料缺失情况都不同。

## 二、设计上的防互抢措施

- “机场推荐”只由首页承接；品牌档案以“品牌名 + 机场”为主词，分级页以“高端机场 / 优质机场 / 年度优选机场 / 年度综合备选”为主词。
- IEPL 与 IPLC 两个专题只承接“采用该线路的品牌名单”，两者的区别由文章 /articles/iplc-vs-iepl/ 承接。
- 便宜机场（绝对价格）与性价比机场（每 GB 成本）使用不同的数据视图与正文角度；机场价格（全量总表）与机场比较（价格以外的条件）分开。
- 年付机场、月付机场两个专题只承接套餐名单，取舍问题由 /articles/monthly-vs-annual/ 承接。
- 30 个文章选题中 13 个与专题同意图，已并入专题，不单独发布。
- /risk/ 承接“跑路机场 / 名单 / 停运 / 预警”；年度档案页承接“2025、2024 机场停运”；四个风险知识页各承接一个具体问题。
- 58 个 FAQ 每题只在一个页面出现，首页 12 题。

## 三、候选词矩阵中标注为中、高风险的词

共 125 个（高 2 个）。高风险：

- Clash客户端推荐 → /topics/clash/：高：/topics/clash-party/ 与 /topics/clients/ 也涉及 Clash 客户端，本页只说明 Clash 系客户端关系不做单品推荐
- 专线机场 → /articles/dedicated-line-vs-relay/：高：与 /topics/iepl/、/topics/iplc/ 两个名单页同时接近，文章只回答专线是否值得

上线 30 天后，用 Bing Webmaster Tools 的搜索表现数据检查这些词是否出现多个 URL 交替排名，再决定是否调整。
