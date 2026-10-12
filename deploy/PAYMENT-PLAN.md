# Payment implementation — 2026-10-08

Approved: custom Accept.js form, existing credentials, USD, shipping $5 below $70 and free at $70+, tax $0, US shipping. No automated real-card submissions or financial transactions.

1. Replace static export with a dedicated Node service behind this domain's existing Nginx virtual host. Keep other virtual hosts/services untouched. Back up current release and Nginx before switch.
2. Validate addresses/cart on server and reprice all line items from catalogue. Create private session-bound orders in SQLite outside releases. One irreversible payment submission per order, durable submission state and unique invoice, unknown outcomes block recharging.
3. Custom card inputs send data directly to Accept.js. Only opaque single-use data reaches the server. No raw-card fields, sensitive gateway response bodies or secrets logged/persisted.
4. Signed webhook validates raw bytes using the literal hexadecimal signature key text (confirmed by the gateway's actual ping; hex-decoding failed); persist a minimal durable inbox then acknowledge. Independent worker retries verification and transaction reconciliation; order status requires matching invoice, currency and amount. Settlement/refund/void/review are separate states.
5. Test money thresholds, invalid addresses/cart, idempotency, signatures, replay, retries and out-of-order notifications. Build, typecheck, review, then deploy and verify without entering card data.
6. Live credential/merchant probe already passed (USD, Live mode, card methods and processor configured). API evidence cannot confirm merchant portal form-required-field settings, ecommerce permissions, issuer acceptance or funds received.
7. Existing credentials retained at user's explicit request; do not rotate. ZEN API key is not used for direct Authorize.net requests. No Alibaba Cloud API credentials supplied; do not invent successful cloud-security-group changes or alter shared SSH access.
