#!/bin/bash
set -euo pipefail
destination=/var/backups/zorvantrading.com/payments
mkdir -p "$destination"
chmod 700 "$destination"
stamp=$(date -u +%Y%m%d-%H%M%S)
/usr/bin/sqlite3 /var/lib/zorvantrading/orders.sqlite ".backup '$destination/orders-$stamp.sqlite'"
if test -f /var/lib/zorvantrading/payment-events.ndjson; then cp /var/lib/zorvantrading/payment-events.ndjson "$destination/events-$stamp.ndjson"; fi
chmod 600 "$destination"/*
# Retention is deliberately non-destructive; archive/off-site retention is an operator decision.
