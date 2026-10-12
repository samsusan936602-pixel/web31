import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync, appendFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import type { Address, Line, Totals } from './core.ts';

export type Order = {
  id:string; reference:string; session:string; requestId:string; email:string;
  billTo:Address; shipTo:Address; lines:Line[]; totals:Totals;
  state:string; transactionId:string|null; created:number; expires:number; checked:number;
};
export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const randomId=()=>randomBytes(16).toString('hex');
let database: DatabaseSync | undefined;
export function db() {
  if(database) return database;
  const file=process.env.PAYMENT_DATABASE_PATH;
  if(!file) throw new Error('Payment storage is not configured');
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  database=new DatabaseSync(file);
  chmodSync(file,0o600);
  database.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, reference TEXT UNIQUE NOT NULL, session TEXT NOT NULL, requestId TEXT NOT NULL,
      data TEXT NOT NULL, state TEXT NOT NULL, transactionId TEXT UNIQUE, created INTEGER NOT NULL, expires INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0,
      UNIQUE(session,requestId));
    CREATE TABLE IF NOT EXISTS nonces(hash TEXT PRIMARY KEY, orderId TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS inbox(id TEXT PRIMARY KEY, eventType TEXT NOT NULL, transactionId TEXT NOT NULL, created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0, nextTry INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY, orderId TEXT NOT NULL, state TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS refunds(id TEXT PRIMARY KEY, orderId TEXT NOT NULL, amount INTEGER NOT NULL, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS charge_states(orderId TEXT PRIMARY KEY, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS feedback(orderId TEXT PRIMARY KEY,state TEXT NOT NULL,reason TEXT,source TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated INTEGER NOT NULL,responseCode TEXT,reasonCode TEXT,avs TEXT,cvv TEXT);
  `);
  return database;
}
function decode(row: unknown): Order|null {
  if(!row) return null;
  const r=row as Record<string,unknown>;
  return {...JSON.parse(String(r.data)),state:r.state,transactionId:r.transactionId,checked:r.checked} as Order;
}
export function getOrder(id:string) { return decode(db().prepare('SELECT * FROM orders WHERE id=?').get(id)); }
export function byReference(ref:string) { return decode(db().prepare('SELECT * FROM orders WHERE reference=?').get(ref)); }
export function byTransaction(id:string) { return decode(db().prepare('SELECT * FROM orders WHERE transactionId=?').get(id)); }
export function findRequest(session:string,requestId:string) {return decode(db().prepare('SELECT * FROM orders WHERE session=? AND requestId=?').get(session,requestId));}
export function insertOrder(order:Order) {
  db().prepare('INSERT INTO orders(id,reference,session,requestId,data,state,transactionId,created,expires,checked) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(order.id,order.reference,order.session,order.requestId,JSON.stringify(order),order.state,order.transactionId,order.created,order.expires,order.checked);
}
export function claimPayment(id:string,nonce:string) {
  const conn=db(); conn.exec('BEGIN IMMEDIATE');
  try {
    const order=getOrder(id);
    if(!order||order.state!=='pending'||order.expires<Date.now()) {conn.exec('ROLLBACK');return false;}
    const active=conn.prepare("SELECT id FROM orders WHERE session=? AND id!=? AND state IN ('submitting','unknown','approved_pending','held','authorizedPendingCapture','settlementReview') LIMIT 1").get(order.session,id);
    if(active){conn.exec('ROLLBACK');return false;}
    conn.prepare('INSERT INTO nonces(hash,orderId) VALUES(?,?)').run(hash(nonce),id);
    conn.prepare("UPDATE orders SET state='submitting' WHERE id=?").run(id);
    conn.prepare("UPDATE orders SET state='expired' WHERE session=? AND id!=? AND state='pending'").run(order.session,id);
    conn.exec('COMMIT');return true;
  } catch {conn.exec('ROLLBACK');return false;}
}
export function updateOrder(id:string,state:string,transactionId?:string,verified=false,refundAggregate=false) {
  // Terminal verified states cannot be overwritten by a late submission response.
  const old=getOrder(id); if(!old)return false;
  if(!verified&&['approved_pending','unknown','submitting','error','declined','held'].includes(state) && !['submitting','pending','unknown','approved_pending'].includes(old.state)) return false;
  if(old.state==='declined'&&state==='held'&&getFeedback(id)?.source.endsWith('_verified'))return false;
  const ranks:Record<string,number>={capturedPendingSettlement:1,settledSuccessfully:2,voided:3,partialRefundPendingSettlement:4,partiallyRefunded:4,refundPendingSettlement:5,refundSettledSuccessfully:6};
  if((ranks[old.state]||0)>(ranks[state]||0) && !(verified&&(state==='settlementReview'||refundAggregate)) && !['held','error','declined'].includes(old.state))return false;
  db().prepare('UPDATE orders SET state=?,transactionId=COALESCE(?,transactionId),checked=? WHERE id=?').run(state,transactionId||null,Date.now(),id);
  if(old.state!==state) db().prepare('INSERT OR IGNORE INTO notices(id,orderId,state) VALUES(?,?,?)').run(`${id}:${state}`,id,state);
  return true;
}
export type Feedback={orderId:string;state:string;reason:string|null;source:string;revision:number;updated:number};
export function getFeedback(id:string){return db().prepare('SELECT orderId,state,reason,source,revision,updated FROM feedback WHERE orderId=?').get(id) as Feedback|undefined;}
export function saveFeedback(id:string,reason:string|null,source:string,details:{responseCode?:unknown;reasonCode?:unknown;avs?:unknown;cvv?:unknown}={}) {
  const order=getOrder(id);if(!order)return;
  const old=getFeedback(id);
  if(old?.state===order.state&&old.reason&&(!reason||reason==='issuer_declined'))reason=old.reason;
  const safe=(value:unknown,pattern:RegExp)=>typeof value==='string'||typeof value==='number'?(pattern.test(String(value))?String(value):null):null;
  db().prepare(`INSERT INTO feedback(orderId,state,reason,source,revision,updated,responseCode,reasonCode,avs,cvv) VALUES(?,?,?,?,1,?,?,?,?,?)
    ON CONFLICT(orderId) DO UPDATE SET state=excluded.state,reason=excluded.reason,source=excluded.source,
    revision=feedback.revision+CASE WHEN feedback.state!=excluded.state OR COALESCE(feedback.reason,'')!=COALESCE(excluded.reason,'') THEN 1 ELSE 0 END,
    updated=excluded.updated,responseCode=COALESCE(excluded.responseCode,feedback.responseCode),reasonCode=COALESCE(excluded.reasonCode,feedback.reasonCode),avs=COALESCE(excluded.avs,feedback.avs),cvv=COALESCE(excluded.cvv,feedback.cvv)`)
    .run(id,order.state,reason,source,Date.now(),safe(details.responseCode,/^[1-4]$/),safe(details.reasonCode,/^\d{1,4}$/),safe(details.avs,/^[A-Z0-9]$/),safe(details.cvv,/^[A-Z]$/));
}
export function limit(key:string,max:number,windowMs:number) {
  const now=Date.now();
  db().prepare('DELETE FROM limits WHERE expires<?').run(now);
  db().prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1').run(key,now+windowMs);
  return Number((db().prepare('SELECT count FROM limits WHERE key=?').get(key) as {count:number}).count)<=max;
}
export function enqueue(id:string,eventType:string,transactionId:string) {
  return db().prepare('INSERT OR IGNORE INTO inbox(id,eventType,transactionId,created) VALUES(?,?,?,?)').run(id,eventType,transactionId,Date.now()).changes===1;
}
export function audit(eventType:string,order:Order|null,transactionId?:string,responseCode?:string) {
  const file=process.env.PAYMENT_EVENT_LOG_PATH;
  if(!file)throw new Error('Payment event path is not configured');
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  appendFileSync(file,JSON.stringify({receivedAt:new Date().toISOString(),eventType,transactionId:transactionId||order?.transactionId||null,merchantReference:order?.reference||null,responseCode:responseCode||null,amount:order?order.totals.total/100:null,status:order?.state||'unmatched',reason:order?getFeedback(order.id)?.reason||null:null})+'\n',{mode:0o600});
}
