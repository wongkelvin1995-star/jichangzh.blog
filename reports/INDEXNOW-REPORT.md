# IndexNow 报告（INDEXNOW-REPORT）

> 由 `npm run reports` 生成于 2026-12-14。数据来自项目内的数据源与构建结果，可随时重新生成。

- 密钥文件：public/82a09b01f2d3a96e1824ffebd643bf78.txt（构建后位于站点根目录，上线后地址为 https://jichangzh.blog/82a09b01f2d3a96e1824ffebd643bf78.txt）。
- 脚本：scripts/indexnow.mjs。按页面标题、描述与正文文本的哈希比较，只提交新增、修改或删除的 URL；构建时间变化不算更新。提交前先确认密钥文件可公开访问；429 与网络错误最多重试 3 次，400/403/422 不重试；响应写入 reports/indexnow-log.json。
- 当前状态：**尚未提交**。站点还没有部署，密钥文件无法公开访问，提交必然失败；本次只做了预览（100 个 URL 待首次提交）。
- 提交日志：无。

上线后执行：`npm run build`，部署，确认密钥文件可以打开，再执行 `node scripts/indexnow.mjs --submit`。之后每次部署后执行同一命令，只会提交实际变化的 URL。IndexNow 只是通知搜索引擎有更新，不影响排名，也不保证收录。
