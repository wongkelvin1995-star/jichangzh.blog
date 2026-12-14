# 机场综合 jichangzh.blog 内容撰写规范（CONTENT-BRIEF）

本文件是全站长文内容（专题页正文、指南、风险知识页、原创文章）的统一规范。所有撰写者（包括 AI 子代理）动笔前必须读完本文件和 `docs/DATA-DIGEST.md`。

## 1. 网站是什么

- 站名：机场综合；作者与编辑：凯文（网络爱好者，不是任何品牌的站长或运营者）。
- 定位：2026 年度机场综合横评 × 34 家品牌分级 × 年度市场研究 × 跑路风险预警。语言：简体中文。今天是 2026-12-12。
- 关键事实，写作时不得违背：
  1. **本站没有自己做过任何测试。** 全站禁止出现“实测”“亲测”“我们测试了”“长期使用下来”“体验下来”等第一手经验措辞。
  2. 品牌数据来自站长 2026-12-09 核对的品牌资料库，页面上称“据本站资料库（2026-12-09 核对）”。来自品牌的说法一律写成“品牌宣称”“资料显示”。
  3. 资料库里的测试记录都是**品牌方提供或资料库登记、本站未复核**的历史记录，引用时必须带上这层限定和日期。
  4. 本站收录的 34 家品牌**全部带推广返利链接**；TOP 12 是编辑推荐顺序，不是实测排名。不得写“独立评测”“客观中立”“第三方推荐”“权威”。
  5. 本站不发布综合评分。不得给任何品牌打分、写在线率百分比或编造排名理由。

## 2. 真实性红线

- 不得虚构：数字、统计、搜索量、用户评价、读者提问者身份、案例当事人、引语、机构报告、测试结果。
- 需要数字时，只能用 `docs/DATA-DIGEST.md` 或 `src/data/providers/*.json` 里的数字，并写明是哪家、哪个套餐、原价（未用优惠码）。
- 通用网络知识（协议原理、延迟与丢包的含义、带宽换算等）可以写，但要写公认、可核对的内容；不确定就写“视具体实现而定”，不要用肯定语气掩盖。
- 举例可以用“假设”情景（明确写出“假设”“举例来说”），不得写成真实发生的案例。
- 不写绝对化结论：禁止“IPLC/IEPL 永不断连”“付费就一定安全”“所有免费节点都是恶意的”“百分百解锁”“绝不封号”“最快”“最稳”。
- 风险类内容只讲识别方法和通用做法，不点名任何品牌“跑路”“诈骗”（具体记录只出现在 /risk/ 的数据表里，由数据文件管理）。
- 涉及法律与平台规则：只做如实提醒（遵守所在地法律法规和平台服务条款），不替读者作合规判断，也不写规避监管或检测的操作方法。

## 3. 文风

- 传统科技媒体的编辑口吻：平实、具体、先结论后解释。不用感叹号堆砌，不用“震惊”“天花板”“吊打”“闭眼入”等营销词。
- 第一人称用“本站”；提到作者用“凯文”，不用“他”“她”。
- 每篇只回答一个问题。先用 2–3 句话直接回答，再展开。
- 讲清原理与取舍，写明适用条件和不适用的情况，优势与限制都写。
- 关键词自然出现即可：主关键词在首段出现一次，全文不刻意重复，不堆砌。

## 4. 结构与格式（Markdown）

- **不要写 H1**（页面模板会输出 H1）。正文从一段开头摘要直接开始，随后用 `##` 作为章节标题，`###` 作为小节。
- 章节 4–7 个，最后一节固定为 `## 小结`，给出独立结论（不是重复前文）。
- 长度：原创文章 1200–2200 个汉字；专题页、指南、风险知识页 1300–2200 个汉字。内容讲完就停，不凑字数。
- 可以用无序/有序列表和简单 Markdown 表格（表格不超过 5 列、8 行）。不要插入图片、HTML 标签、脚注。
- **不要写 FAQ 小节**（常见问题由 `src/data/faq.json` 统一管理）。
- **专题页正文不要重复品牌数据总表**：专题页模板会在正文上方自动输出该专题对应的数据表（例如 IEPL 品牌名单、每 GB 成本排序）。正文可以写“见上方表格”，并解读表格反映出的共同特征，但不要把 34 家逐行再列一遍。

## 5. 内部链接

- 每篇放 3–6 个与上下文相关的站内链接，用根相对路径并带尾部斜杠，例如 `[稳定节点研究](/topics/stable-nodes/)`。
- 只能链接到下表中的 URL 或品牌档案 `/providers/<slug>/`（slug 见 DATA-DIGEST 第一张表）。不要链接到不存在的页面，不要写外部链接。
- 锚文本自然、多样，但下表“主要锚文本”一列的文字只能指向对应 URL。同一个链接目标在一篇里最多出现 2 次；不要给每次出现的关键词都加链接。
- 讨论到具体品牌时，首次出现可链接到品牌档案，每篇最多 5 个品牌链接；不要写推广链接。
- 不要链接到自己所在的页面。

| URL | 页面 | 主要锚文本 |
|---|---|---|
| / | 首页（年度机场推荐总结） | 机场推荐、2026年度机场推荐 |
| /ranking/ | 年度排行榜 | 年度机场排行榜、机场排行榜 |
| /providers/ | 34 家品牌资料库 | 34家机场资料库、品牌资料库 |
| /pricing/ | 价格比较中心 | 机场价格比较 |
| /compare/ | TOP 12 逐项对照 | 机场比较 |
| /methodology/ | 测评标准（七大维度） | 机场测评标准、七大评判维度 |
| /guides/kexue-shangwang/ | 科学上网知识指南 | 科学上网知识 |
| /guides/shadowrocket/ | Shadowrocket 指南 | Shadowrocket指南 |
| /topics/tizi/ | 梯子选购指南 | 梯子选购指南 |
| /topics/stable-nodes/ | 稳定节点研究 | 稳定节点研究 |
| /topics/clash/ | Clash 节点兼容性 | Clash节点兼容性 |
| /topics/clash-party/ | Clash Party 知识 | Clash Party |
| /topics/clients/ | 机场客户端 | 机场客户端 |
| /topics/cheap/ | 便宜机场价格盘点 | 便宜机场 |
| /topics/value/ | 性价比机场分析 | 性价比机场分析 |
| /topics/iepl/ | IEPL 专线机场 | IEPL专线机场 |
| /topics/iplc/ | IPLC 机场 | IPLC机场 |
| /topics/native-ip/ | 原生 IP 知识 | 原生IP知识 |
| /topics/ai/ | AI 网络服务 | AI网络服务 |
| /topics/streaming/ | 流媒体网络 | 流媒体网络 |
| /topics/gaming/ | 游戏网络延迟 | 游戏网络延迟 |
| /topics/annual-plans/ | 年付机场 | 年付机场 |
| /topics/monthly-plans/ | 月付机场 | 月付机场 |
| /security/free-nodes/ | 永久免费节点风险 | 永久免费节点风险 |
| /risk/ | 年度风险预警档案 | 本年度预警跑路总结表、跑路机场名单查询 |
| /risk/signals/ | 跑路前兆 | 机场跑路前兆 |
| /risk/recovery/ | 止损指南 | 机场跑路后的止损指南 |
| /risk/fake-websites/ | 假官网识别 | 假机场官网 |
| /risk/methodology/ | 风险核查标准 | 风险档案核查标准 |
| /editorial-policy/ | 编辑政策 | 编辑政策 |
| /disclosure/ | 利益披露 | 利益披露 |
| /sources/ | 资料来源 | 资料来源 |

原创文章的 URL（可互相链接，锚文本用文章标题或自然短语）：

| URL | 标题 |
|---|---|
| /articles/brand-positioning-differences/ | 机场品牌定位差异：34家机场从资料库看到的几种类型 |
| /articles/evening-peak-slowdown/ | 机场晚高峰卡顿：为什么白天很快，晚上却频繁断连？ |
| /articles/jitter-remote-work-video/ | 网络抖动如何影响远程办公与影音体验？ |
| /articles/iplc-vs-iepl/ | IPLC与IEPL线路的实际区别是什么？ |
| /articles/dedicated-line-vs-relay/ | 物理专线一定比普通中转线路稳定吗？ |
| /articles/exit-ip-quality/ | 出口IP质量应该如何理解？ |
| /articles/speed-vs-quality/ | 网速快但卡顿？为什么测速快不代表连接质量好 |
| /articles/cost-per-gb-calculation/ | 如何计算机场套餐真实的每GB成本？ |
| /articles/monthly-vs-annual/ | 月付和年付哪个划算？机场套餐的成本与预付风险比较 |
| /articles/traffic-tiers-100-300-500gb/ | 机场流量多少够用？100GB、300GB与500GB套餐怎么选 |
| /articles/low-vs-high-price-plans/ | 机场套餐价格差异原因：低价与高价套餐的成本差在哪里？ |
| /articles/traffic-reset-rules/ | 为什么不同机场的流量重置规则值得关注？ |
| /articles/subscription-link-restrictions/ | 机场订阅链接获取：为什么第三方订阅需要申请？ |
| /articles/multi-device-usage/ | 机场多设备同时在线：共享流量、设备限制与注意事项 |
| /articles/shutdown-vs-maintenance/ | 机场停运与临时维护应该如何区分？ |
| /articles/long-term-operation-ability/ | 机场长期运营能力怎么判断？六类可观察的线索 |
| /articles/2026-market-review-2027-trends/ | 2026机场市场观察：网络代理服务年度特征与2027年选购趋势 |

## 6. 文件位置与 Front Matter

### 6.1 专题页、指南、安全页、风险知识页（正文）

- 专题：`src/content/topics/<name>.md`，`<name>` 取 URL 最后一段（如 `/topics/iepl/` → `iepl.md`）。
- 指南与安全页也放在 `src/content/topics/`：`/guides/kexue-shangwang/` → `kexue-shangwang.md`，`/guides/shadowrocket/` → `shadowrocket.md`，`/security/free-nodes/` → `free-nodes.md`。
- 风险知识页：`src/content/risk/<name>.md`（`signals.md`、`recovery.md`、`fake-websites.md`、`methodology.md`）。

Front Matter 只有三项（Title、H1、Description 由 `src/data/seo/pages.json` 统一管理，正文不要自己起标题）：

```yaml
---
url: /topics/iepl/
lede: "一句 60–110 字的导语，直接回答本页的核心问题，会显示在 H1 下方。"
updated: 2026-12-12
---
```

### 6.2 原创文章

位置：`src/content/articles/<slug>.md`，slug、标题、栏目、关键词必须与分配表完全一致。

```yaml
---
title: "与分配表完全一致的标题"
description: "80–120 字的摘要，概括结论与适用范围，不与标题重复。"
category: "年度横评与网络研究"   # 分配表给定的栏目
keyword: "分配表给定的主关键词"
publishDate: 2026-12-12
updatedDate: 2026-12-12
related:                # 2–4 个最相关的站内 URL（来自第 5 节的表）
  - /topics/stable-nodes/
  - /articles/speed-vs-quality/
---
```

## 7. 交付前自查

- [ ] 没有 H1、没有 FAQ 小节、没有图片与外链
- [ ] 没有“实测”“亲测”等第一手经验措辞；没有评分、在线率百分比、编造的数字
- [ ] 所有引用的价格、节点、线路都能在 DATA-DIGEST 或品牌 JSON 中找到，并带“据本站资料库（2026-12-09 核对）”或“品牌宣称”
- [ ] 有 `## 小结`，有适用条件与限制
- [ ] 内部链接 3–6 个，全部在第 5 节的表内，带尾部斜杠
- [ ] 与分配给别人的页面不重复：本页只回答自己的那个问题，相邻话题用链接带过
- [ ] 字数在范围内（用脚本或估算确认），文件为 UTF-8
