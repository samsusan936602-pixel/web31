# ZORVAN payment handoff — 2026-10-08

## Architecture and approved business rules

- Production domain: https://zorvantrading.com
- Custom payment form uses Accept.js directly from the payment service. No iframe and no Hosted Payment token.
- Browser sends card data directly to the tokenization endpoint. The merchant server receives only opaque one-use payment data, addresses, email and catalogue selections.
- Backend uses authCaptureTransaction, authoritative catalogue prices and a unique invoice reference.
- USD; standard US delivery $5, free when product subtotal >= $70; tax charged $0.
- All 87 catalogue products remain available. Non-US billing requires a separate US shipping address.
- Supported merchant cards reported by API: Visa, Mastercard, American Express, Discover. Other retained marketing logos do not mean those payment methods are enabled.
- Client-visible status and errors do not display processor names or raw gateway errors. Browser resource/network URLs necessarily identify third-party services.
- Existing credentials retained as explicitly requested. No credential values belong in this document, source or build output. API Login ID and Public Client Key are public tokenization identifiers; Transaction Key, webhook key and email key stay server-side. ZEN API key is not sent to Authorize.net or used as an extra payment request.

## Service and persistence

- Dedicated user/service: `zorvantrading` / `zorvantrading.service`.
- Runtime: `/opt/zorvantrading/node/bin/node`; loopback `127.0.0.1:3231`.
- Application releases: `/opt/zorvantrading/releases/`; current symlink `/opt/zorvantrading/current`.
- Environment: `/etc/zorvantrading/payment.env`, root:zorvantrading 0640. Checkout availability controlled by `PAYMENTS_ENABLED`.
- Database: `/var/lib/zorvantrading/orders.sqlite`, mode 0600, directory 0700. Contains private order contact/shipping details, catalogue snapshot, state, transaction IDs and durable webhook inbox; no raw card details or payment tokens.
- Minimal events: `/var/lib/zorvantrading/payment-events.ndjson`. Only time, event type, transaction ID, reference, response code, amount and status.
- Worker: `zorvan-payments-reconcile.timer`; verifies queued events and pending transactions every minute. Unknown outcomes search unsettled and bounded settled batches; they are never automatically charged again. Transactions older than 31 days or beyond reporting scan limits require operator reconciliation.
- Daily backup: `zorvan-payment-backup.timer`, SQLite consistent backups under `/var/backups/zorvantrading.com/payments/`, restricted permissions. This is an on-server backup, not off-site disaster recovery.
- Optional merchant order notices: Brevo API → support@zorvantrading.com. Notice delivery is retried and cannot block payment. It can be duplicated if a worker dies after sending but before recording delivery; fulfillment must use order reference and current verified status, not email count.
- Unsubmitted abandoned addresses expire from active order storage after one day. Copies in historical backups require operator retention management.

## Endpoints and safeguards

- GET `/api/health`
- GET `/api/payments/session`: sets essential HttpOnly, Secure, SameSite=Strict cookie and returns public SDK identifiers.
- POST `/api/payments/orders`: quote and pending order; server recomputes amounts.
- GET `/api/payments/orders/{id}`: session-bound status; no-cache.
- POST `/api/payments/orders/{id}/pay`: accepts only opaque token; one submission per order; persistent nonce replay prevention. Claiming payment invalidates pre-created sibling pending tabs. Unknown/held states block another payment attempt for that session.
- POST `/api/payments/webhook`: raw-body HMAC-SHA512 verification with the literal hexadecimal key text. A real gateway ping proved literal text matches while hex-decoding the key does not. Invalid signature → 401; accepted event → durable minimal inbox before 200. Worker retrieves authoritative details and checks reference, amount, currency and transaction ID before updating an order.
- `/api/stripe/webhook` and obsolete `/api/orders` are not implemented.
- Checkout uses full-document navigation so its nonce CSP applies. Card inputs have no merchant form field names. API bodies/checkout credentials are not logged. Nginx overwrites client-IP headers and trusts only published Cloudflare ranges for real IP, with site-specific API request limits.

Webhook subscriptions: authcapture.created, void.created, refund.created, fraud.held, fraud.approved, fraud.declined (all under `net.authorize.payment.`).

State meanings:

| State | Meaning |
|---|---|
| pending | Order quoted; no charge request |
| submitting / unknown | Request in progress or outcome unresolved; do not retry |
| approved_pending | Gateway approved; detailed confirmation still pending |
| held / authorizedPendingCapture | Review / authorization only; not confirmed captured |
| capturedPendingSettlement | Capture verified; order confirmed; settlement pending |
| settledSuccessfully | Gateway settlement verified; not evidence of bank payout |
| settlementReview | Gateway settlement problem; no confirmed success claim |
| declined / error | Definite response; explicit new attempt may be offered |
| voided | Charge voided |
| partialRefundPendingSettlement / partiallyRefunded | Partial refund with separately tracked refund amount |
| refundPendingSettlement / refundSettledSuccessfully | Full refund pending / settled |

## Validation scope

Verified deployment results:

- `/checkout` HTTP 200, nonce CSP present; `/api/health` HTTP 200.
- `/api/stripe/webhook` and obsolete `/api/orders` HTTP 404.
- Synthetic correct signature HTTP 200; invalid signature HTTP 401. Gateway-generated real webhook ping succeeded after the signature representation correction, then subscription was activated for all six required event types.
- Actual API quote: $12 catalogue item + $5 shipping + $0 tax = $17 even when a fake lower client price was supplied. A $749 item received free shipping. Repeated request ID returned the same order.
- Invalid US state text returns a specific 400 validation message. An anonymous request cannot read another checkout. A request containing a raw card field is rejected before gateway submission.
- Isolated Playwright browser followed product → cart → address → card form. SDK ready, custom card inputs enabled, no iframe, Pay $17.00 displayed, no processor name in main visible copy. Desktop 1365×1000 and mobile 390px checked; mobile content width was 390px.
- Expected browser console 400 belongs to the deliberate invalid-state test, not an application exception. No card data was entered; recorded charge-request count was zero.
- 15 payment regression tests pass. Production build/typecheck pass; production dependency audit reports zero known vulnerabilities with Next.js 16.4.0.
- Reconciliation service exited successfully; daily backup was created. Other site services and Nginx remained active. Three initial unsubmitted diagnostic orders were removed by exact ID, email and pending/no-transaction checks; no business transaction was deleted.

Payment proof levels:

| Check | Result |
|---|---|
| Hosted Payment token | Not applicable: custom Accept.js form selected |
| Accept.js payment nonce | Not generated; requires card submission |
| Payment form/SDK | Loaded and ready |
| Real transaction authorized | Not tested |
| capturedPendingSettlement | Not observed in a real transaction |
| settled | Not observed in a real transaction |
| Funds received | Not verified |

Non-financial account checks passed: authenticateTestRequest, Live mode (`isTestMode=false`), USD, processor configured, supported cards, matching Public Client Key. Brevo account API is available.

Automated payment tests cover server pricing, thresholds, invalid input, address-specific errors, raw-byte HMAC, same-order replay, cross-tab stale order prevention, request timeouts, forged/mismatched events, status regression, partial refund tracking and refund cancellation. Production build and typecheck are required before deployment; no real card is used by these tests.

Accept.js tokens require card data. This deployment deliberately does not generate a real-card token or submit an actual charge as a test. A successful script/form load is not a successful authorization. Authorization, capture, settlement and funds received must be recorded separately after an authorized merchant-led transaction.

Merchant-interface settings not exposed by the available API—required fields, Transaction Processing Mode, card-not-present/ecommerce permissions and AFDS policy—must be checked by the merchant. Issuer decline across multiple cards needs processor investigation, not fabricated website success.

## Operations and rollback

1. Build locally with `npm test`, `npx tsc --noEmit`, `npm run build`.
2. Package with `deploy/package-payments.ps1`; verify SHA-256 after upload.
3. Activate only this application's release using `deploy/activate-payments.sh`; its loopback health check must pass before the public Nginx switch.
4. Run `nginx -t` before reloading. Existing other website configurations and services must not be changed.
5. For code rollback, switch `/opt/zorvantrading/current` to the recorded prior payment release, restart only `zorvantrading`, and verify health. Never roll back the order database over newer live transactions.
6. To suspend new payments: set `PAYMENTS_ENABLED=false` in the server environment and restart the site service. Keep webhook and reconciliation running for existing payments.
7. For emergency rollback to static storefront, restore `/var/backups/zorvantrading.com/nginx-before-payments.conf` after disabling checkout. Existing callbacks still need a proxy route to the payment service until all outstanding transactions are resolved; do not blindly remove webhook routing.
8. Inspect minimal events and private order records over authorized server access. API credentials and raw gateway/payment responses must not be printed into logs or support tickets.

Existing SSH access was reused. No temporary firewall/cloud-security-group rule was added; shared SSH policy was not modified. Without verified cloud management authorization/configuration, no claim is made that a temporary cloud whitelist was created or revoked.

PCI scope: a custom Accept.js card form commonly corresponds to SAQ A-EP eligibility, subject to merchant/acquirer assessment and the rest of the environment. This implementation is not a PCI certification. Script authorization, integrity/change monitoring and operational compliance remain merchant responsibilities.

References: https://developer.authorize.net/api/reference/features/acceptjs.html ; https://developer.authorize.net/api/reference/features/webhooks.html

## Final release

Release: payments-20261008-205844

SHA-256: 365c980b3e9ccd80af41409cb88184b151e70ab091d80deb015113cd3f7eeb34

This release is a delta over the same dependency manifest; existing dependencies and public assets were copied into its own release directory. The previous payment release and original static release remain available. Countdown uses server-relative time; the server enforces the actual 15-minute order expiry.


Final rerun passed on payments-20261008-205844: SDK ready, no iframe, Pay USD 17 enabled, 15-minute display bound verified, mobile 390px without overflow, zero charge requests. The final additional unpaid diagnostic quote was removed using exact ID plus pending/no-transaction/email checks (four diagnostic quotes removed in total).

## Payment failure recheck — 2026-10-08

Release `payments-20261008-211702`, SHA-256 `0cf35de97ead67ea15822485a3adb8704917e73875a0373420d8e4d985831cb7`.

- Added safe persisted failure categories and revisions shared by immediate payment responses and verified webhook/transaction details. Only whitelisted descriptions reach customers; raw processor errors never do.
- Fixed held → verified risk-declined updates and protected verified rejection from stale held responses.
- Distinguish card/expiry/security-code validation, billing-address verification failure, unsupported card, security review rejection and generic issuer decline. A generic bank refusal does not imply insufficient funds or any unreported specific cause.
- Popups reopen for a real state/reason revision, not duplicate webhook delivery; unresolved states continue polling, including after the initial ten-minute window. Only definite eligible failures offer retry; uncertain payments remain blocked.
- 18 backend tests pass, including authenticated webhook inbox → authoritative transaction verification → safe customer explanation. Product/media/auth checks, typecheck and production build pass.
- Four isolated browser scenarios passed: specific billing rejection, held → webhook-verified rejection, approved → webhook-verified capture confirmation, and expired-card tokenization validation. SDK and payment endpoints were intercepted in the temporary browser: zero real external gateway requests; no production charges or test financial records were created. No browser runtime errors.
- Live health/checkout HTTP 200, old routes HTTP 404, correct/incorrect webhook signatures HTTP 200/401, enabled six-event subscription and successful reconciliation worker rechecked. Merchant authentication, Live mode, USD and public key matching rechecked without financial transactions.

Immediate issuer declines may not generate a webhook. Their authenticated synchronous response supplies the initial failure, while webhooks and detail queries update existing transaction statuses. The site must not wait indefinitely for a decline webhook that the gateway does not emit.


## Price update — 2026-10-09

- RB-SG-S003 — 10.5" Wooden Travel Chess and Backgammon Game: USD 35 → USD 79.
- RB-SG-S004 — Backgammon Dice Set - Marbled: USD 34 → USD 75.
- Other catalogue entries retained. Both single-item orders qualify for free shipping under the existing USD 70 threshold; tax remains USD 0.
- Product pages, cart-to-checkout UI, and authoritative live API quotes verified. Test client-supplied price was ignored; server totals were 7900 and 7500 cents. No payment requests submitted. The two exact unpaid diagnostic quotes were removed.
- Existing catalogue/payment tests, TypeScript and production build passed.
Release: payments-20261009-154220
SHA-256: e4e56727284b6f2f6b7bc21fbbbea142597aa67bf4a74f6f665d800672b3ed7c

