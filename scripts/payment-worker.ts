import { reconcile } from '../src/server/payments/service.ts';
try { await reconcile(); } catch { console.error('Payment reconciliation failed; next scheduled run will retry.'); process.exitCode=1; }
