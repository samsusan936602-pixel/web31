# The Royal Board — 项目交接（2026-08-03）

## 1. 先读此处

- 工作目录：`E:\web\web31`
- 品牌：**The Royal Board**
- 定位：Luxury Strategy Games & Accessories For Modern Collectors
- 公司：The Royal Board LLC, 1234 Pearl Street, Denver, CO 80203, USA
- Slogan：Timeless Games. Crafted For Generations.
- 当前状态：静态、可浏览的店铺预览；**未上线真实订单、支付、账户或表单提交**。

## 2. 技术与构建

- Next.js `16.2.12`（App Router）+ React `19.2.4` + TypeScript + Tailwind CSS v4 + Framer Motion。
- `next.config.ts` 使用 `output: "export"`、`images.unoptimized: true`、`trailingSlash: true`。
- 动态产品页为 SSG；新增产品必须保证 `src/app/product/[slug]/page.tsx` 的静态参数可覆盖，并在改动后执行构建。
- 字体以 `src/app/globals.css` 的 CSS `@import` 加载 Cormorant Garamond 与 Inter；**不要使用 `next/font/google`**。
- 常用命令：

```powershell
npm test
npm run build
npx serve out -l 4173
```

- 2026-08-03 已验证：`npm test`、`npm run build` 均通过；构建生成 **119** 个静态页面，其中 **87** 个产品页。
- 本地预览：`http://localhost:4173`。`npx serve` 下 Next 16 的 RSC 预取可能产生内部 `.txt` 404 控制台噪音，但直接访问和点击产品页已验证可用；若准备部署，请在目标静态主机上做完整导航回归。

## 3. 目录、产品和图片现状

### 产品数据

- 数据文件：`src/data/products.json`
- 原始采集缓存：`src/data/scraped-products.json`
- 产品记录：**87**，全部带可核验来源 URL；不存在 curated/filler 商品。
- 具备本地产品图、会在商品列表展示的实体商品：**78**。
- 其余 9 个 House of Staunton 条目暂缺合规本地图，详情静态页仍存在，但 `hasProductMedia()` 会将它们排除在商品列表之外。

| 已展示分类 | 数量 |
|---|---:|
| Chess Sets | 37 |
| Accessories | 20 |
| Game Room | 15 |
| Strategy Games | 5 |
| Gifts | 1 |
| 合计 | 78 |

来源站点（全部 87 条）：ChessBazaar 16、ChessHouse 13、House of Staunton 9、Staunton Castle 49。最近增加的 24 件使用 Staunton Castle 官方商品 JSON 与官方主图，并且每个设计家族只选一个款式。

### 图片约束与核验

- 全部产品图片位于 `public/images/products/`；页面运行时不得引入远程图片。
- 当前 `public/` 有 **90** 张栅格图片：78 张商品图 + 12 张营销/展示图。
- SHA-256 精确检查结果：产品图片路径不复用、图片内容不复用；所有公共栅格图片内容也不复用。
- `public/` 当前没有 `.svg` 文件，故不存在 SVG 宣传占位图。
- 已移除两本棋书及封面：Caro-Kann 与 Pan Inspector。不要重新上架书籍。

相关脚本：

```powershell
node scripts/verify-product-media.mjs
node scripts/verify-public-media.mjs
node scripts/expand-verified-catalogue.mjs          # 仅 dry run
node scripts/expand-verified-catalogue.mjs --write  # 会下载并写入，谨慎使用
node scripts/remove-nonphysical-products.mjs --write
```

不要用“相近的同一款式不同木材/颜色”凑数量；新增产品必须是实体棋具、来源可核验、官方图片可下载、与 `public/` 现有图片的 SHA-256 不重复，并做视觉层面的家族去重。

## 4. 最近完成的前端修复

- `src/components/product/ProductCard.tsx`
  - 图片容器使用 `object-contain`，不再 `object-cover` 裁切，也没有 hover 放大裁切。
  - 标题移除了 `line-clamp`，完整显示且支持换行。
  - 卡片采用全高 flex，价格及“加入购物车”留在内容底部；同一网格行可对齐。
- `src/components/product/ProductFilters.tsx`
  - 价格上限从错误的固定 `$1,000` 改为从当前商品集合动态计算。
  - Chess Sets 页现在默认显示全部 37 件，不再只显示其中 15 件。
- `scripts/verify-product-filter-defaults.mjs`
  - 回归检查，确保以后不会重新引入固定筛选上限。
- `package.json`
  - `npm test` 依次运行筛选、产品媒体、全站公共媒体三项检查。

## 5. 视觉系统与关键位置

配色在 `src/app/globals.css`：

| 角色 | 色值 |
|---|---|
| Dark Walnut | `#2A1810` |
| Espresso | `#1A0F0A` |
| Antique Gold | `#C9A961` |
| Bright Gold | `#E8D5A3` |
| Ivory | `#F5F0E1` |
| Black | `#0D0D0D` |

主要文件：

- 首页：`src/app/page.tsx`、`src/components/home/`
- 全局布局：`src/app/layout.tsx`、`src/components/layout/Header.tsx`、`Footer.tsx`
- 商品：`src/components/product/`、`src/app/shop/`、`src/app/product/[slug]/`
- 图标：`src/components/ui/Icons.tsx`（仅自建 SVG；**不要添加 lucide-react**）
- 支付品牌 SVG 源组件：`src/components/ui/PaymentIcons.tsx`。当前预览没有接入支付，因此不应在页脚、结账或营销区域宣传 Visa/PayPal 等可用支付方式。

## 6. 真实能力与政策文案

静态预览必须如实表达能力边界：

- Checkout、Payment Methods、Track Order、Login/Register、Contact、Newsletter 均不应假装处理真实数据或创建真实订单。
- 购物车与 mock 账户仅使用浏览器 localStorage；当前键：`royal-board-cart`、`royal-board-auth`。
- `src/services/` 保留 API 封装；未设置 `NEXT_PUBLIC_API_URL` 时会失败并降级到本地 mock 数据。接入后端前应同时审查静态导出与客户端 API 调用方案。
- 搜索为前端本地过滤。
- 隐私、Cookie、支付、结账、联系与追踪页面已重写为 preview-mode 真实表述。接入支付/分析/邮件/账户前，必须同步更新相关政策并进行法律审阅。
- 退换货政策统一为 **7 天**，不可写成 30 天。

## 7. 允许与禁止

### 必须保持

1. 所有图片本地化；不在 JSX/CSS/数据中加入远程图片 URL。
2. 不使用 `lucide-react`；需要图标时扩展 `Icons.tsx`。
3. 支付标识如未来启用，必须使用真实品牌 SVG，且只能在支付真实可用后展示。
4. 静态导出下，动态路由需 `generateStaticParams` 与 `dynamicParams = false`。
5. 使用 `public/sitemap.xml` 与 `public/robots.txt`，不添加 `sitemap.ts` 或 `robots.ts`。
6. 改动产品/图片/卡片后，至少运行 `npm test && npm run build`。

### 当前待办（按优先级）

1. 接入真实后端、真实账户与订单状态。
2. 接入真实支付（如 Stripe/PayPal）后，再显示相应支付品牌并更新政策。
3. 为 9 个无本地图的 House of Staunton 条目补齐可核验、独立的本地官方图；否则保持下架于列表。
4. 若要继续扩容，延续来源、实体、独立图片、非同系列变体四重规则。
5. 接入邮件服务、评论、愿望清单、实时库存与自定义 404，均需按真实能力更新文案。

## 8. 工作区注意事项

- 此仓库没有提交历史，当前工作树内容均未跟踪。不要执行 `git reset --hard`、`git checkout --` 或批量删除。
- 已有 `output/`、`.playwright-cli/` 等本地预览/测试产物；不要在未确认归属前清理。
