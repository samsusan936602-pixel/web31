# ASV 预检与预防性修复记录 — 2026-10-12

## 结论与报告边界

扫描入口 `https://scan.zorvantrading.com` 已恢复，可以真实访问同一生产应用。按本次给出的严格四选一标准，结论为 **C：仍有公网暴露，不建议在未确认管理端口处理要求前声称预检全部通过**。原因是公网 SSH 22 按商户明确要求保留，管理来源规则未收紧。此结论不表示已确认某个 SSH CVE，也不表示公开 SSH 一定会被 ASV 判为 PCI FAIL。

尚无正式完整 ASV PDF/CSV。本次无法统计 `PCI Compliant? = FAIL` 的实际条数，不能填成 0，也无法按漏洞/CVE/端口/主机去重。PASS 的潜在问题、Special Notes、范围发现和 attestation 均待正式报告及平台流程核对。没有批准的 AoSC，不能宣称 PCI 通过。

## 修复前归因

| 项目 | 实测事实 | 分类 |
|---|---|---|
| 扫描子域名 | `scan.zorvantrading.com` 在 Google/Cloudflare 公共 DNS 返回 NXDOMAIN；无虚拟主机、无对应证书 | 扫描目标未配置，是截图“not scanned”的直接可复现问题 |
| Nginx | 系统 RPM `nginx-1.24.0-3.0.1.2.al8.1`，80/443 同属 `/usr/sbin/nginx` | 旧软件预防性升级，未冒充 ASV 已确认的 CVE |
| HTTPS 主站 | 正常访问；TLS 1.0/1.1 拒绝，TLS 1.2/1.3 成功 | 不把管理端口问题归因于 TLS |
| Next.js | 正式服务在 `127.0.0.1:3231`，其他网站在本机 3209/3232 | 非公网应用监听 |
| 管理端口 | SSH 22 对 IPv4/IPv6 监听，外部多个节点连接成功 | 按商户要求保留；不是自动 out of scope |
| SSH 认证 | `passwordauthentication no`，`pubkeyauthentication yes`，`permitrootlogin yes` | 仅密钥认证；本次未改 SSH 配置 |
| 本机防火墙 | firewalld 未运行，nft/iptables INPUT 默认 ACCEPT | 如实记录，未改规则 |
| 非必要端口 | 多个独立外部节点无法连接 3000/3231/3389/3306/5432/9090，结果为超时 | 仅这些端口的公网连通性证据，不能推断全端口均安全 |
| IPv6 | 扫描子域无 AAAA；主域 AAAA 是 Cloudflare 代理地址 | 未发现 scan IPv6 指向另一个源站 |
| MX | 保留 route1/2/3.mx.cloudflare.net | 合法 Cloudflare Email Routing 依赖，不删除 |
| www | 实测 301 canonical redirect 到主域，保留路径 | redirect-only alias 的事实依据，最终范围仍由 ASV 接受 |

## 备份

备份目录：`/var/backups/zorvantrading.com/asv-20261012-110220/`，目录权限 0700。

- `nginx-config.tar.gz`：修改前的 Nginx 配置；排除 `.key` / `.pem`，不复制私钥。
- `nginx-previous-binary`：升级前 Nginx 二进制，用于故障调查；正式包回滚应使用受验证 RPM/包管理器。
- `yum.repos.d/`、`packages-before.txt`、`nginx-build-before.txt`、`listeners-before.txt`。
- `scan-http-before-tls.conf`：新建扫描 HTTP 配置在加入 HTTPS 前的副本。
- `scan-before-logformat-fix.conf`：中间配置副本；该版本被 `nginx -t` 拒绝，未 reload 为运行配置。
- `nginx-conf-before-http2-syntax.tar.gz`：升级后的旧 HTTP/2 语法配置副本。
- `zorvantrading.service-before-scan-origin`：应用服务配置副本，不含环境文件里的密钥值。
- 应用发布保留旧 release；支付数据备份继续使用既有 `zorvan-payment-backup.service`，未把新订单数据库回滚到旧快照。
- DNS 修改前的公共记录快照：本机 `C:\Users\app\AppData\Local\ZorvanOps\dns-before-asv-20261012.json`，不含 API Token。

## 已执行修改、文件与命令

### DNS

Cloudflare 新建 A：`scan.zorvantrading.com → 47.253.4.131`，`proxied=false`，TTL 300。API Token 仅用于对 Cloudflare 的认证请求，未写入本次源代码、配置或报告。

未删除或改动邮件 MX。主域/www 保留 Cloudflare 代理。没有创建假的扫描范围或空白页面。

### Nginx 实际升级

- 官方仓库：`/etc/yum.repos.d/zorvan-nginx-stable.repo`；固定使用 EL8-compatible 官方稳定包源。
- 已验证官方签名公钥包含指纹 `573BFD6B3D8FBC641079A6ABABF5BD827BD9BF62`。
- 先执行 `dnf install nginx-1.30.5-1.el8.ngx --assumeno` 查看事务；确认只升级 Nginx。
- 实际执行：`dnf install -y nginx-1.30.5-1.el8.ngx`。
- 然后 `nginx -t`、`systemctl restart nginx`、`systemctl is-active nginx`、`nginx -v`、`rpm -q nginx`。
- 结果为 `nginx/1.30.5` / `nginx-1:1.30.5-1.el8.ngx.x86_64`。
- `server_tokens off` 保持；外部响应为 `Server: nginx`，没有用隐藏版本代替升级。
- 升级后的旧 `listen ... http2` 语法迁移为 `listen ... ssl; http2 on;`。修改文件：`00-default-deny.conf`、`zorvantrading.com.conf`、`anhzorvena.com.conf`、`johnvarelix.com.conf`。修改前再次保存配置，`nginx -t` 后 reload。
- 最终 `nginx -t` 无错误；所有现有网站 HTTPS 返回 200。

### 真实扫描站点与证书

- Nginx：`/etc/nginx/conf.d/scan.zorvantrading.com.conf`；维护源文件为本仓库 `deploy/asv-scan.conf`。
- HTTP 80 除 ACME 验证路径外 301 到同一 scan 主机的 HTTPS。
- HTTPS 443 指向相同 `/opt/zorvantrading/current` 静态资源及 `127.0.0.1:3231` 生产应用，不跳去 Cloudflare 主站，也不返回假的空白页。
- 保留正常应用安全控制和 API 限速，不提供无鉴权支付或 blanket 扫描绕过。
- 配置 TLS 1.2/1.3、ECDHE+AES-GCM/ChaCha20、关闭会话票据。
- 签发命令：`/opt/certbot/bin/certbot certonly --webroot -w /var/www/zorvantrading.com/acme --cert-name scan.zorvantrading.com -d scan.zorvantrading.com --non-interactive`。
- 证书目录：`/etc/letsencrypt/live/scan.zorvantrading.com/`；有效期至 2027-01-10。未输出或复制私钥内容。
- 续期：`/etc/systemd/system/zorvan-scan-cert-renew.service` 和 `.timer`，每天两次检查；已 enable。
- 续期演练：`certbot renew --cert-name scan.zorvantrading.com --dry-run` 成功。

### 支付应用同源一致性

- `src/server/payments/origin.ts`、`src/server/payments/http.ts`：只接受配置中明确允许、且 Origin 与请求 Host 相符的域名。
- 服务 drop-in：`/etc/systemd/system/zorvantrading.service.d/asv-scan-origin.conf`，只包含非敏感配置 `CHECKOUT_ADDITIONAL_ORIGIN=https://scan.zorvantrading.com`。
- 主域和扫描域分别核验有效报价，外站 Origin 均返回 400。没有关闭 CSRF 或开放任意 CORS。
- 19 项支付测试、TypeScript 和 production build 通过；应用继续只监听 127.0.0.1:3231。
- 发布：`payments-20261012-191358`，SHA-256 `d34ae37bb3f8bb8ddc946c29e45298d8bba8700b336746aada9a2b7f134a2617`；旧发布仍保留。
- 浏览器实际验证 scan 商品页 $79、加入购物车、创建相同服务器报价、加载空白卡号输入框及 SDK Ready；未填写卡数据、未发出付款请求、无页面运行错误。4 个预检用未付款订单按精确 ID、测试邮箱、pending 且无交易号条件清理。

### 外部资源与变更审查

- 清单：`deploy/payment-asset-inventory.json`。
- 校验：`node scripts/verify-payment-assets.mjs`；两条支付脚本匹配本次审查 SHA-256。
- `deploy/package-payments.ps1` 在打包前执行该校验；脚本改变或不可获取时停止打包并要求人工审查，不自动替换供应商脚本。
- 商品图片本地、支付品牌图标 inline SVG。Google Fonts 的 CSS/字体是 HTTPS 展示资源，不承载卡表单。
- Accept.js / AcceptCore.js 是外部支付令牌化脚本，会直接处理浏览器中的卡数据并传给支付服务。不得将它们套用成“完全不处理持卡人数据”的字体/图片声明。
- 付款页已有 nonce CSP，允许明确的脚本/连接源，拒绝对象嵌入和任意表单提交。没有在前端放 Transaction Key/Signature Key。
- 当前做的是基线清单和部署前变更检查，不能替代完整 PCI 支付页脚本监测、组织流程或 ASV 人员审核。

## 外部验证证据

本机网络存在代理/TUN，初始简单 TCP 测试错误地显示所有端口可连接，已明确排除为证据。真正的端口证据来自独立外部 Check-Host 节点；TLS 使用外部 Windows 客户端真实握手并校验证书，不是源站 loopback 测试。

| 验证 | 结果 | 来源 |
|---|---|---|
| scan A | 47.253.4.131，DNS only | Cloudflare API 配置、Google DNS |
| scan AAAA | 无记录 | Google DNS |
| SSH 22 | 外部连接成功 | 德国、乌克兰、伊朗节点 |
| HTTP 80 | 外部连接成功、scan 返回 301 | 独立 TCP 节点；塞浦路斯、印尼、荷兰 HTTP 节点 |
| HTTPS 443 | 外部连接成功 | 葡萄牙、乌克兰、伊朗节点 |
| scan HTTPS 首页 | HTTP 200，实际源站 IP 47.253.4.131 | 美国 Dallas、荷兰、伊朗 HTTP 节点 |
| 3000/3231/3389/3306/5432/9090 | 各 3 节点 Connection timed out，未连接 | 独立外部 TCP 节点；仅说明这些端口未连通 |
| scan TLS 1.0 / 1.1 | 服务端 protocol-version alert，拒绝 | 外部 TLS 客户端 |
| scan TLS 1.2 | 成功、ECDHE-ECDSA-AES128-GCM-SHA256，证书校验成功 | 外部 TLS 客户端 |
| scan TLS 1.3 | 成功、TLS_AES_256_GCM_SHA384，证书校验成功 | 外部 TLS 客户端 |
| 主域 TLS 1.0/1.1 vs 1.2/1.3 | 前者拒绝，后者成功 | 外部 TLS 客户端，Cloudflare 边缘 |
| www canonical | 301 到 `https://zorvantrading.com/checkout`，保留路径 | 外部 HTTP 客户端 |
| scan 付款页面 | 200、有 CSP、与正式应用相同 | 外部 HTTP、应用检查 |

外部报告链接：

- SSH：[507accc9kc02](https://check-host.net/check-report/507accc9kc02)
- 80：[507acd6bk334](https://check-host.net/check-report/507acd6bk334)
- 443：[507b28a0k720](https://check-host.net/check-report/507b28a0k720)
- scan HTTPS：[507b28d4kafa](https://check-host.net/check-report/507b28d4kafa)
- scan HTTP redirect：[507b669ck3ed](https://check-host.net/check-report/507b669ck3ed)
- 3000：[507ace31k796](https://check-host.net/check-report/507ace31k796)
- 3231：[507acea3k149](https://check-host.net/check-report/507acea3k149)
- 3389：[507acf1ak619](https://check-host.net/check-report/507acf1ak619)
- 3306：[507ad029kf9e](https://check-host.net/check-report/507ad029kf9e)
- 5432：[507ad0d6k414](https://check-host.net/check-report/507ad0d6k414)
- 9090：[507ad179k214](https://check-host.net/check-report/507ad179k214)

机器没有可用外部 Nmap 执行环境，本次没有冒称跑过 `nmap -Pn -sV` 或全端口扫描。独立 TCP/HTTP 结果是连通性预检，不是 ASV 漏洞扫描报告。

原始非敏感外部验证结果已保存于本仓库 `deploy/asv-evidence-20261012/`；没有保存认证 Token、支付密钥、SSH 私钥或真实持卡人资料。

## 尚未完成、需云控制台/平台确认

1. 22 端口及规则按商户明确指示保持，不限制管理来源。未验证 Workbench/跳板机备用登录，因此没有实施高风险管理通道变更。
2. 未持有并核验阿里云安全组控制台权限；没有声称已排查多个安全组、所有负载均衡或其他旧服务器。当前公共 DNS 与实例服务证据指向这个源站。
3. 正式 ASV PDF/CSV 未提供，不能确认 FAIL 数、CVE 根因或是否需要精确 PHP 路径 410 修复。本次没有凭名称屏蔽 PHP 路径。
4. ASV 扫描 IP/CIDR 未提供，未做扫描器定向放行。API 限速仍真实生效；如报告 Scan Interference，应先核对官方扫描来源和日志，再设计有范围、有时限的例外。
5. Scope Validation 应如实描述主域、scan、www redirect、同源公网 SSH，以及 Cloudflare 管理的外部 MX。不能靠“只填写一个域名”自动排除同 IP 的服务。
6. Special Notes 需按资源实际用途声明；不选择 Disabled/Removed，除非资源确实移除。支付 SDK 与字体/图标要区分。
7. Vulnerability Dispute、平台声明、Final Approval 及最终 AoSC 下载均未完成；没有现有可核验平台工作流，未替商户签署 attestation。

来源：[Nginx 官方安装与签名](https://nginx.org/en/linux_packages.html)、[Nginx 稳定版本](https://nginx.org/en/download.html)、[Cloudflare PCI 分层扫描说明](https://developers.cloudflare.com/ssl/reference/compliance-and-vulnerabilities/)、[Check-Host API](https://check-host.net/about/api)。
