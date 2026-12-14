# 风险来源核查（RISK-SOURCE-VERIFICATION）

> 由 `npm run reports` 生成于 2026-12-14。数据来自项目内的数据源与构建结果，可随时重新生成。

核查方法：逐条查找运营方公告与官方频道，再查 GitHub limbopro/Paolujichang 的 issue、网页存档与第三方记录；转载同一消息的多个网站只算一个来源。第三方网页通过抓取工具读取后转述，未逐字核对；Telegram 公开预览与 Wayback 快照是直接读取的。

核查方法原文摘要：1) GitHub：用未登录的 REST API 分 4 页拉取 limbopro/Paolujichang 全部 380 条 issue（编号 1–421，state=all），在本地按候选名称/别名匹配标题与正文；对命中的 31 条 issue 再逐条拉取评论（#200 拉了 2 页）；另从 raw.githubusercontent.com 读取仓库 readme.md 中的年度名单。Element、EZYUN、快连 在该仓库标题与正文中均无命中。2) 独立来源：用网页搜索找线索，再逐个打开页面。第三方网页是通过一个「抓取后由模型摘要」的工具读取的，因此这些页面的转述依赖该摘要，未逐字核对原文；Telegram 公开预览页（t.me/s/...）和 Wayback Machine（CDX 接口与具体快照）是直接 HTTP 抓取并解析的，Telegram 时间戳取自页面 datetim…

| 记录 | 状态 | 证据 | 来源数 | 主要来源 | 同名风险 |
|---|---|---|---:|---|---|
| Element 元素机场 | R01 | E1 | 3 | https://t.me/ElementCloud/615 | 应以官方频道 @ElementCloud 和域名 yuansu.app 识别。承接方 CloudRoaming 是另一个… |
| EZYUN（EZ云） | R01 | E1 | 2 | https://t.me/EzYunNotify/98 | 官方频道为 @EzYunNotify，域名 eyun.org / ezyun.org。名称含“EZ”“云”的服务较多，应… |
| 灵魂云 | R02 | E3 | 3 | https://github.com/limbopro/Paolujichang/issues/280 | 存在同名站点：第三方点名 linghunyun.pro、linghun.app、linghun.cc 为非官方站点。 |
| Teacat 茶猫 | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/259 | 有自称 Teacat 的 .info 站点被用户报告为跳转注册其他服务；Telegram 上有多个含 Teacat 名称… |
| 魔法喵 Magicat | R08 | E4 | 2 | https://github.com/limbopro/Paolujichang/issues/409 | 域名多且轮换；第三方目录列出的官方 Telegram 用户名目前显示无关内容，不能据此寻找官方渠道。 |
| FastLink | R03 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/200 | 多个不同站点使用 FastLink 名称。本记录对应 GitHub 报告中的站点，不能据此判断其他同名服务。 |
| iNetS | R08 | E4 | 2 | https://github.com/limbopro/Paolujichang/issues/417 | 官方域名为 inets.io 与 dash.inetslink.de；名称相近的服务需按域名区分。 |
| 一元机场 | R03 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/270 | 至少五个不同站点使用“一元机场”或近似名称。本记录对应 GitHub 报告中的站点，不能据此判断其他同名服务。 |
| 快连VPN（LetsVPN） | R09 | E1 | 3 | https://letsvpn.world/blog/c130bd | 官方域名为 letsvpn.world。部分第三方把该事件写作“倒闭”或列入“跑路”名单，与官方公告不符。 |
| NiceCloud 耐思云 | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/137 | 至少三组同名或近名对象，其中一个使用 NiceCloud 名称的服务曾声明与耐思云无关。本记录对应域名 niceclou… |
| SAC Cloud | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/133 | “SAC”是常见缩写，应按域名 189.cam、189.lol、sacyun.top 识别。 |
| 倾城极速 QCJS | R02 | E3 | 2 | https://t.me/qcjs_channel/1418 | 官方频道为 @qcjs_channel；另有标题相似的频道，官方性未确认。 |
| AiFun 爱翻 | R02 | E2 | 2 | https://github.com/limbopro/Paolujichang/issues/104 | 原域名 afun.la 现由另一品牌使用，不能视为 AiFun 的延续；另有名称相近的不同条目。 |
| 快帆云 | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/81 | 名称与千帆云、蓝帆云、扬帆云等相近，属不同品牌；应按域名 kfyun.uk、kfcloud.store 识别。 |
| FCCloud | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/76 | 社区常把 FCCloud、SFCloud、EFCloud 并称为同一运营方，此说法未经证实；另有名称相近的 FSClou… |
| ACA 学园都市机场 | R02 | E3 | 3 | https://github.com/limbopro/Paolujichang/issues/68 | “ACA”是常见缩写，应以中文名、频道 @ACA_Channel 和域名 acaisbest.com 等识别。 |
| EFCloud | R07 | E2 | 2 | https://github.com/limbopro/Paolujichang/issues/70 | 与 FCCloud、SFCloud 被社区并称为同一运营方，未经证实。 |
| DuangCloud | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/44 | 用户报告有冒充的机器人和疑似钓鱼的域名；自称原团队的新品牌与原服务的关系无法核实。 |
| BoomCloud | R02 | E3 | 2 | https://github.com/limbopro/Paolujichang/issues/13 | 名称含“Boom”的服务不止一家，应以域名 boomssz.com 识别。 |
| 萌喵加速 Nirvana | R02 | E3 | 3 | https://github.com/limbopro/Paolujichang/issues/14 | “Nirvana”可译作“涅槃”，2026 年出现的“涅槃云”是另一站点，没有来源显示两者有关。 |

## 与候选名单不一致的地方

- 快连VPN：官方措辞是“终止面向中国大陆的业务运营”，品牌在其他地区继续运营，记为 R09，不是停运。
- 魔法喵：用户报告约一周维护后恢复并获补偿，只有单一来源，记为 R08，不认定为停运。
- FastLink、一元机场：恢复与不可用报告交替，没有停运公告，记为 R03 运营异常观察；两者都有多个同名站点。
- iNetS：事件发生不足两周，只有单一报告，记为 R08。
- 极连云／果冻云：核查时只有一条单一来源的用户报告，第三方称 9 月底官网仍在售，“果冻云”别名没有其他来源。站长 2026-12-12 决定不列入风险档案，极连云作为普通品牌保留在资料库；原核查结果保存在 source-materials/risk/risk-research.json，不公开。
- EFCloud：迁移通知以运营者“朋友”名义发出，记为 R07 品牌迁移、E2。

## 无法访问的来源

linux.do 讨论帖（403）、inets.io（403）、mofacga.top（空内容）、若干 Telegram 频道公开页无可见帖子（sacyun、teacat1、EzYunCloud、duang_cloud、linghunyun、qcjs1、aifun_cloud）。这些来源没有被引用。

## 未公开的线索

另有 16 条线索尚未完成核实或证据不足，暂不公开名称。名单（仅内部）：飞鸟云、速蜂 swift-bee、天行DPN、随便云、全球通、蜜雪冰城、蟒蛇机场、TNTCloud、万达云、龙猫云、泡芙云、星云机场、流量光、一云梯、奈云（咕嘎云）。
