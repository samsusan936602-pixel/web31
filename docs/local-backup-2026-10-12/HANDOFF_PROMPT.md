# The Royal Board — 新会话提示词

复制下方内容作为新对话的第一条消息：

---

我在维护一个高端棋类 D2C 独立站，工作目录为 `E:\web\web31`。请先完整阅读 `HANDOFF.md`，再查看相关代码；以该文档的**当前状态和约束**为准，不要沿用旧对话中的产品数量、政策或支付结论。

项目：The Royal Board（Luxury Strategy Games & Accessories For Modern Collectors）

技术栈：Next.js 16.2.12（App Router）+ TypeScript + Tailwind CSS v4 + Framer Motion；静态导出 `output: 'export'`，`trailingSlash: true`。

开始工作前请：

1. 阅读 `AGENTS.md`；涉及 Next.js 行为时先阅读 `node_modules/next/dist/docs/` 内相关文档。
2. 阅读 `HANDOFF.md` 和将要改动的源文件。
3. 保留当前未跟踪工作树；不得执行破坏性 Git 或批量删除操作。
4. 改动完成后运行 `npm test` 与 `npm run build`。

不可违反的约束：

- 图片必须是本地文件，不能使用远程图片 URL；产品图片不得复用，不能使用 SVG 宣传占位图。
- 不使用 `lucide-react`；用 `src/components/ui/Icons.tsx` 的自建 SVG。
- 不使用 `next/font/google`；字体继续走 CSS `@import`。
- 当前是预览模式：不展示未真正接入的支付品牌，不暗示支付、订单、表单、账户、追踪或 newsletter 已可用。
- 退换货政策始终为 7 天；公司地址固定为 The Royal Board LLC, 1234 Pearl Street, Denver, CO 80203, USA。
- 静态导出动态路由必须有 `generateStaticParams` 和 `dynamicParams = false`；使用 `public/sitemap.xml`、`public/robots.txt`，不要增加 `sitemap.ts`/`robots.ts`。
- 产品卡片必须完整显示图片与标题：保留 `object-contain`，不要重新添加图片裁切、hover 放大裁切或 `line-clamp`。
- 商品筛选价格上限必须由实际产品数据动态得出，不能回退为固定 `$1,000`。

当前目录数据：87 条真实来源记录，78 件带独立本地图片并在列表展示；全站 90 张公共栅格图片 SHA-256 无复用，`public/` 无 SVG。9 个缺少合规本地图的 House of Staunton 条目保留详情页但不在列表中展示。近期已下架两本棋书，不要重新上架。

如果任务涉及扩充商品：仅接受真实实体棋具/配件、可核验官方来源、可下载的独立官方本地图；除了哈希去重，还要避免同一设计家族的颜色/木材变体式重复。

现在请先告诉我你已读完交接文档，并用简短计划说明下一步；在任务需要修改文件时直接执行并验证，不要反复询问已在交接文档中明确的事项。

---
