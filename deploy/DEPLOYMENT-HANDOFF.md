# ZORVAN TRADING 部署与邮件交接

日期：2026-09-20。正式站点：https://zorvantrading.com/

## 已部署内容

- 公司：ZORVAN TRADING LLC。
- 企业地址：460 W 50 N STE 100, SALT LAKE CITY, UT 84101, USA。
- 注册日期按美国日期格式展示为 September 10, 2026。
- 唯一公开客服邮箱：support@zorvantrading.com。未填写未提供的电话。
- 未发布个人身份信息、个人住址、SSN、出生日期、EIN 或任何密钥。
- 正式目录 87 件商品全部在列表、分类、搜索及独立详情页可用，并保留加入购物车入口。
- 补回 7 件商品的来源图片；2 件原始链接返回 404，仍上架并显示图片待补：
  - RB-A-S013：IMPERFECT - 3.0" Imperial Collector - GENUINE EBONY / BOXWOOD - Wood Chess Pieces。
  - RB-D-S001：IMPERFECT - 2.25" - GREEN GLOSS - STANDARD Traditional Chessboard。
- 支付标识、购物车、结账信息和支付步骤均保留。遵照最新要求，未接入收款，不创建订单或扣款。
- 登录及注册页面保留；真实账户服务未接入，表单不接收密码，不模拟登录成功。
- 清理旧公司联系信息、测试预览文案、硬编码税额、虚假成功回退及首页模板评价。

## 服务器部署

| 项目 | 实际配置 |
|---|---|
| 服务器 | 47.253.4.131，Alibaba Cloud Linux 3，2 vCPU / 2 GiB |
| 应用 | Next.js 16.2.12 静态导出，由 Nginx 托管 |
| 本地源码 | E:\web\web31 |
| 当前发布目录 | /var/www/zorvantrading.com/releases/20260920-184016 |
| 当前软链接 | /var/www/zorvantrading.com/current |
| 发布包与回滚资料 | /var/backups/zorvantrading.com/ |
| 站点配置 | /etc/nginx/conf.d/zorvantrading.com.conf |
| 未匹配域名处理 | /etc/nginx/conf.d/00-default-deny.conf |
| 日志 | /var/log/nginx/zorvantrading.com.access.log、zorvantrading.com.error.log |
| 证书 | /etc/letsencrypt/live/zorvantrading.com/ |
| 当前证书有效期至 | 2026-12-19，自动续期已配置 |
| 续期任务 | zorvan-cert-renew.timer，每天两次检查并随机错峰 |
| Cloudflare SSL | Full (strict)，最低 TLS 1.2 |
| 重定向 | HTTP、www 均重定向到 https://zorvantrading.com/ |

当前发布包 SHA-256：

```text
3415aea20c1d51f801274d6791669e36a3016e1d3e3f97373656a274f7cb7164
```

仅上传 `out/` 中的静态产物，不上传源码、node_modules、测试脚本、API 凭证或 SSH 私钥。Nginx 以 nginx 用户提供文件服务，发布目录由 root 持有。HTML 要求重新验证，带哈希的 Next.js 静态资源长缓存，图片缓存 7 天。

未来其他网站应使用独立 `/var/www/新域名/` 目录、独立 Nginx server_name 和证书；若运行动态服务，使用独立 systemd 服务、用户和本机端口，再由 Nginx 转发。本项目未占用 3000 等应用端口，也未配置通配域名。新增配置后先运行 `nginx -t`，再 reload，勿覆盖现有站点文件。

## DNS 最终清单

完整值（含 Cloudflare DKIM 公钥）见同目录 `dns-records.json` 和 `dns-records.csv`。下表中的 @ 为 zorvantrading.com，TTL 均为 Cloudflare Auto。

| 类型 | 名称 | 内容 | 优先级 | 代理 |
|---|---|---|---|---|
| A | @ | 47.253.4.131 | — | 开启 |
| CNAME | www | zorvantrading.com | — | 开启 |
| MX | @ | route3.mx.cloudflare.net | 73 | 仅 DNS |
| MX | @ | route2.mx.cloudflare.net | 75 | 仅 DNS |
| MX | @ | route1.mx.cloudflare.net | 97 | 仅 DNS |
| TXT | @ | v=spf1 include:_spf.mx.cloudflare.net ~all | — | 仅 DNS |
| TXT | cf2024-1._domainkey | Cloudflare 自动生成的 DKIM 公钥，完整值见导出 | — | 仅 DNS |
| CNAME | brevo1._domainkey | b1.zorvantrading-com.dkim.brevo.com | — | 仅 DNS |
| CNAME | brevo2._domainkey | b2.zorvantrading-com.dkim.brevo.com | — | 仅 DNS |
| TXT | @ | brevo-code:d2614e17b0c3e3ad6dcfe1ae30647de3 | — | 仅 DNS |
| TXT | _dmarc | v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com | — | 仅 DNS |

权威 NS：denver.ns.cloudflare.com、kami.ns.cloudflare.com。

没有添加 Google MX；Gmail 是转寄终点。根域只有一条 SPF。Brevo 此账户采用默认共享发送基础设施，认证要求为验证 TXT、两条 DKIM CNAME 和 DMARC，没有要求额外根域 SPF。不要重复添加 `v=spf1`，也不要为 Brevo 发信替换 Cloudflare 收信 MX。

DMARC 当前为 `p=none` 监测策略，报告发送到 Brevo 指定地址。以后收紧为 quarantine/reject 前，应根据真实发送邮件的对齐结果决定。

## 收发信状态

收信：support@zorvantrading.com → Cloudflare Email Routing → lunajjkkooiiyytt@gmail.com。

- Gmail 目标已经本人点击验证，API 状态 verified。
- 唯一转寄规则为 support，enabled=true。
- Catch-all 关闭，其余任意前缀不转寄。
- Cloudflare Email Routing 状态 ready / enabled / synced。
- Brevo 域名 verified=true、authenticated=true；support 发件人 active=true。
- Brevo SMTP relay 已启用。当前账户为免费方案，API 显示发送配额 300/日，以后以 Brevo 控制台为准。

发信：Gmail 自定义发信别名 → Brevo SMTP → 收件人。Gmail 认证由本人完成，本次未访问 Gmail、未填写 SMTP 密钥，也未发送测试邮件。因此 DNS 与平台认证已核验，真实收发邮件及邮件头评级待以下步骤完成后验证。

## Gmail 设置

| 字段 | 填写值 |
|---|---|
| 显示名称 | ZORVAN TRADING LLC |
| 发信别名 | support@zorvantrading.com |
| SMTP 服务器 | smtp-relay.brevo.com |
| 端口 | 587 |
| 加密 | TLS / STARTTLS（Gmail 选择“使用 TLS 的安全连接”） |
| SMTP 用户名 | ba2aa6001@smtp-brevo.com |
| SMTP 密码 | 在 Brevo 的 SMTP 页面创建/取得的 SMTP key |
| 备用连接组合 | 465 + SSL，仅在 587/TLS 无法使用时 |

1. 登录 Brevo，进入 **SMTP & API → SMTP**，核对 SMTP login，创建专用于 Gmail 的 SMTP key。密码应为 SMTP key，不是 API Key、Brevo 登录密码或 Gmail 密码。
2. 登录 lunajjkkooiiyytt@gmail.com，在 Gmail 网页版进入 **设置 → 查看所有设置 → 账号和导入 → 用这个地址发送邮件 → 添加其他电子邮件地址**。
3. 填入显示名称和 support@zorvantrading.com，作为自己的发信地址可保留“视为别名”。
4. 填入上表服务器、587、用户名、SMTP key，选择 TLS 安全连接。
5. Gmail 会向 support@zorvantrading.com 发送验证邮件；它应由 Cloudflare 转寄回这个 Gmail。填写验证码或点击验证链接。
6. 可将 support 设为默认发信地址，并选择“回复邮件时使用收到邮件的地址”。检查回复地址也是 support@zorvantrading.com。
7. 从另一个邮箱发送到 support，确认到达 Gmail；再用 support 发给另一个邮箱并回复。不要仅用同一 Gmail 自发自收来判断转寄是否正常。
8. 在收到的发信测试邮件中选择“显示原始邮件”，检查 DKIM=PASS 且签名域为 zorvantrading.com、DMARC=PASS，检查 SPF 结果及实际 Return-Path。转寄邮件的 SPF 与直接发信不同，应结合 DKIM/ARC 判断。

参考：[Brevo SMTP 参数](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)、[SMTP key 管理](https://help.brevo.com/hc/en-us/articles/7959631848850-Create-and-manage-your-SMTP-keys)、[Gmail 发信别名](https://support.google.com/mail/answer/22370?hl=en)、[Brevo 域名认证](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC)。

## 爬虫与验证

- Bot Fight Mode=false。
- AI bots、crawler protection、AI training/search/user 拦截均 disabled；Cloudflare 托管 robots=false。
- 无自定义爬虫拦截规则；保留基础 DDoS 防护。
- robots.txt 为 `User-agent: *` / `Allow: /`，并指向新域名 sitemap.xml。
- 站点地图包含全部 87 件商品及 23 个内容页面。
- 1.1.1.1 和 8.8.8.8 的 MX、SPF、DKIM CNAME、DMARC 解析均匹配。
- npm test、TypeScript 与生产构建通过；新增测试确认无照片商品也不能被默认列表隐藏，API 失败不会返回假登录或假订单。
- 浏览器验证商品列表为 87 件、商品可加入购物车、信息步骤可进入支付步骤、付款按钮禁用；刷新清除结账信息；移动端无横向溢出，相关控制台无报错。
- HTTP、www 重定向及 HTTPS 正常；Nginx 配置检查通过；Certbot 自动续期 dry-run 成功。
- 公网请求确认 87 个详情页为 HTTP 200，并具有加入购物车控件；Googlebot、bingbot、GPTBot、ClaudeBot、PerplexityBot User-Agent 请求可取得站点 HTML。这不等同于搜索平台已经收录。
- DNS 认证不等于投递信誉评分；尚未执行真实发信邮件头测试，未声称获得某个投递评分。

## 更新、回滚与后续接入

1. 本地执行 `npm test`、`npm run build`。
2. 将 `out/` 打包为 `YYYYMMDD-HHMMSS.tar.gz`，上传到 `/var/backups/zorvantrading.com/`，核对两端 SHA-256。
3. 服务器运行 `bash /var/backups/zorvantrading.com/publish.sh YYYYMMDD-HHMMSS`。脚本只处理本域名目录，保留旧版本，以软链接原子切换。
4. 执行 `node scripts/verify-deployment.mjs` 并检查浏览器。静态产物更新无需重启 Node 服务。
5. 若需回滚，先核对 `/var/backups/zorvantrading.com/新版本.previous` 记录的旧版本路径，确认位于本域名 releases 目录，再创建临时软链接并原子替换 current。首个版本不包含“全部产品显示”的最终修复，回滚它会暂时恢复旧行为。
6. 修改 Nginx 时先 `nginx -t` 后 `systemctl reload nginx`；不要删除其他域名配置。

后续真正开放购买需接入收款渠道、服务端订单验证/持久化、支付回调、配送及税额计算。当前没有真实订单数据库。真实客户登录需要单独接入账户后台。

现有条款中的 Colorado 适用法律/仲裁约定，以及商品规格、评价数据、运费、退货和保修承诺来自原项目。本次没有替商户决定这些商业或法律条款；正式接受订单前应由商户核定。企业注册地址没有被当作默认退货仓库地址。

本次没有变更 SSH 密码或安全组；22 端口仍沿用实例原有开放范围。API 凭证不在代码及服务器站点产物中。聊天中已出现的 API 凭证和服务器密码可在交接后由账户持有人轮换。
