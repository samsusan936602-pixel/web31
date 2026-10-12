import products from '../../data/products.json' with { type: 'json' };
import { InputError, record, quote, validateAddress, validateEmail, safeStatus, verifySignature, failureReason } from './core.ts';
import { db, getOrder, byReference, byTransaction, insertOrder, findRequest, claimPayment, updateOrder, audit, enqueue, hash, randomId, limit, getFeedback, saveFeedback } from './store.ts';
import type { Order } from './store.ts';
import { gateway, transactionRequest } from './gateway.ts';
import type { Transaction } from './gateway.ts';

export function publicOrder(order:Order) {
  const refund=db().prepare("SELECT COALESCE(SUM(amount),0) AS amount FROM refunds WHERE orderId=? AND state IN ('refundPendingSettlement','refundSettledSuccessfully')").get(order.id) as {amount:number};
  const feedback=getFeedback(order.id);
  return {id:order.id,reference:order.reference,expires:order.expires,serverTime:Date.now(),lines:order.lines,totals:order.totals,refundAmount:refund.amount,revision:feedback?.revision||0,statusSource:feedback?.source||'checkout',...safeStatus(order.state,feedback?.state===order.state?feedback.reason:null)};
}
export function owned(id:string,session:string) {
  if(!/^[a-f0-9]{32}$/.test(id))throw new InputError('Order not found.');
  const order=getOrder(id);
  if(!order||order.session!==hash(session))throw new InputError('Order not found.');
  return order;
}
export function createOrder(value:unknown,session:string):Order {
  const v=record(value);
  if(typeof v.requestId!=='string'||!/^[a-zA-Z0-9-]{16,64}$/.test(v.requestId))throw new InputError('Please start checkout again.');
  const sessionHash=hash(session), previous=findRequest(sessionHash,v.requestId);
  if(previous)return previous;
  // Reloads or a new idempotency key must not allow a retry of an uncertain charge.
  const active=db().prepare("SELECT id FROM orders WHERE session=? AND state IN ('submitting','unknown','approved_pending','held','authorizedPendingCapture','settlementReview') ORDER BY created DESC LIMIT 1").get(sessionHash) as {id:string}|undefined;
  if(active)return getOrder(active.id)!;
  const billTo=validateAddress(v.billTo,false),shipTo=validateAddress(v.shipTo,true),email=validateEmail(v.email);
  const priced=quote(v.items,products);
  const order:Order={id:randomId(),reference:'ZV'+randomId().slice(0,18),session:sessionHash,requestId:v.requestId,email,billTo,shipTo,...priced,state:'pending',transactionId:null,created:Date.now(),expires:Date.now()+15*60000,checked:0};
  insertOrder(order);
  return order;
}

export function applyTransaction(order:Order,tx:Transaction,eventType='transaction.verified') {
  const txId=String(tx.transId||'');
  if(!/^\d+$/.test(txId)||txId==='0')return false;
  const isRefund=tx.transactionType==='refundTransaction';
  const noAuthorization=['declined','failedReview','FDSPendingReview','FDSAuthorizedPendingReview','underReview'].includes(String(tx.transactionStatus));
  const amount=Number(isRefund?tx.authAmount ?? tx.settleAmount:(noAuthorization&&!Number(tx.authAmount)?tx.requestedAmount:tx.authAmount));
  if(!Number.isFinite(amount)||amount<=0)return false;
  if(isRefund) {
    if(String(tx.refTransId)!==order.transactionId || Math.round(amount*100)>order.totals.total) return false;
  } else if(tx.order?.invoiceNumber!==order.reference || Math.round(amount*100)!==order.totals.total || (order.transactionId&&order.transactionId!==txId)) return false;
  if(tx.currencyCode && tx.currencyCode!=='USD')return false;
  const status=String(tx.transactionStatus);
  const statuses:Record<string,string>={
    capturedPendingSettlement:'capturedPendingSettlement',settledSuccessfully:'settledSuccessfully',authorizedPendingCapture:'authorizedPendingCapture',
    FDSAuthorizedPendingReview:'held',FDSPendingReview:'held',underReview:'held',declined:'declined',failedReview:'declined',voided:'voided',
    refundPendingSettlement:'refundPendingSettlement',refundSettledSuccessfully:'refundSettledSuccessfully',settlementError:'settlementReview',generalError:'settlementReview',couldNotVoid:'settlementReview',
  };
  let state=statuses[status]; if(!state)return false;
  if(['capturedPendingSettlement','settledSuccessfully','authorizedPendingCapture'].includes(state) && String(tx.responseCode)!=='1')return false;
  if(isRefund) {
    if(!['refundPendingSettlement','refundSettledSuccessfully','voided'].includes(state))return false;
    db().prepare("INSERT INTO refunds(id,orderId,amount,state) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=CASE WHEN refunds.state IN ('refundSettledSuccessfully','voided') THEN refunds.state ELSE excluded.state END").run(txId,order.id,Math.round(amount*100),state);
    const sums=db().prepare("SELECT COALESCE(SUM(CASE WHEN state IN ('refundPendingSettlement','refundSettledSuccessfully') THEN amount ELSE 0 END),0) AS total,COALESCE(SUM(CASE WHEN state='refundSettledSuccessfully' THEN amount ELSE 0 END),0) AS settled FROM refunds WHERE orderId=?").get(order.id) as {total:number;settled:number};
    if(sums.total===0)state=(db().prepare('SELECT state FROM charge_states WHERE orderId=?').get(order.id) as {state:string}|undefined)?.state||'settlementReview';
    else state=sums.total>=order.totals.total?(sums.settled>=order.totals.total?'refundSettledSuccessfully':'refundPendingSettlement'):(sums.settled===sums.total?'partiallyRefunded':'partialRefundPendingSettlement');
  } else {
    db().prepare("INSERT INTO charge_states(orderId,state) VALUES(?,?) ON CONFLICT(orderId) DO UPDATE SET state=CASE WHEN charge_states.state='settledSuccessfully' AND excluded.state='capturedPendingSettlement' THEN charge_states.state WHEN charge_states.state='voided' THEN charge_states.state ELSE excluded.state END").run(order.id,state);
  }
  const accepted=updateOrder(order.id,state,isRefund?undefined:txId,true,isRefund);
  if(accepted)saveFeedback(order.id,failureReason(state,tx.responseReasonCode,tx.cardCodeResponse,status),eventType.startsWith('net.authorize.')?'webhook_verified':'transaction_verified',{responseCode:tx.responseCode,reasonCode:tx.responseReasonCode,avs:tx.AVSResponse,cvv:tx.cardCodeResponse});
  audit(eventType,getOrder(order.id),txId,String(tx.responseCode??''));
  return true;
}
export async function verifyTransaction(id:string,eventType='transaction.verified') {
  const response=await gateway('getTransactionDetailsRequest',{transId:id});
  if(response.messages?.resultCode!=='Ok'||!response.transaction)return false;
  const tx=response.transaction;
  if(String(tx.transId)!==id)return false;
  const order=byTransaction(id)|| (tx.refTransId?byTransaction(String(tx.refTransId)):null) || (tx.order?.invoiceNumber?byReference(tx.order.invoiceNumber):null);
  if(!order)return true; // Other sites' legitimate events never create orders here.
  return applyTransaction(order,tx,eventType);
}
export async function submitOrder(id:string,value:unknown,session:string):Promise<Order> {
  let order=owned(id,session);
  if(order.state!=='pending')return order;
  if(order.expires<Date.now()){updateOrder(id,'expired');saveFeedback(id,null,'checkout');return getOrder(id)!;}
  const v=record(value);
  if(Object.keys(v).some(k=>!['opaqueData'].includes(k)))throw new InputError('Only a secure payment token can be submitted.');
  const opaque=record(v.opaqueData);
  if(Object.keys(opaque).some(k=>!['dataDescriptor','dataValue'].includes(k)) || opaque.dataDescriptor!=='COMMON.ACCEPT.INAPP.PAYMENT' || typeof opaque.dataValue!=='string' || opaque.dataValue.length<20 || opaque.dataValue.length>8192 || !/^[a-zA-Z0-9+/=_-]+$/.test(opaque.dataValue))throw new InputError('Payment details expired or are invalid. Please enter them again.');
  if(!limit(`charge:${order.session}`,5,3600000))throw new InputError('Too many payment attempts. Please contact support before trying again.');
  if(!claimPayment(id,opaque.dataValue)) {
    const current=getOrder(id)!;
    if(current.state==='pending')throw new InputError('Another payment is being checked, or this payment token was already used. Check your payment status before trying again.');
    return current;
  }
  try {
    const response=await gateway('createTransactionRequest',{refId:order.reference,transactionRequest:transactionRequest(order,{dataDescriptor:opaque.dataDescriptor as string,dataValue:opaque.dataValue})});
    const tx=response.transactionResponse,code=String(tx?.responseCode||''),transId=String(tx?.transId||'');
    const validId=/^[1-9]\d+$/.test(transId)?transId:undefined;
    const duplicate=tx?.errors?.some(e=>e.errorCode==='11');
    const rejectedBeforeTransaction=!tx&&response.messages?.resultCode==='Error'&&response.messages.message?.some(m=>['E00003','E00005','E00006','E00007','E00008','E00009','E00010','E00011','E00013','E00014','E00015','E00016'].includes(m.code));
    const state=duplicate?'unknown':code==='1'?'approved_pending':code==='2'?'declined':code==='3'?'error':code==='4'?'held':rejectedBeforeTransaction?'error':'unknown';
    if(updateOrder(id,state,validId))saveFeedback(id,rejectedBeforeTransaction?'service_unavailable':failureReason(state,tx?.errors?.[0]?.errorCode,tx?.cvvResultCode),'gateway_response',{responseCode:code,reasonCode:tx?.errors?.[0]?.errorCode,avs:tx?.avsResultCode,cvv:tx?.cvvResultCode});
    order=getOrder(id)!;
    audit('payment.response',order,validId,code);
    if(validId) { try {await verifyTransaction(validId);} catch {/* Durable worker retries. */} }
  } catch {
    if(updateOrder(id,'unknown'))saveFeedback(id,null,'connection_interrupted');
    audit('payment.response_unknown',getOrder(id));
  }
  return getOrder(id)!;
}
const events=new Set(['net.authorize.payment.authcapture.created','net.authorize.payment.void.created','net.authorize.payment.refund.created','net.authorize.payment.fraud.held','net.authorize.payment.fraud.approved','net.authorize.payment.fraud.declined']);
export function receiveWebhook(raw:Buffer,signature:string|null) {
  if(!verifySignature(raw,signature,process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY||''))return 401;
  let v:Record<string,unknown>;
  try {v=record(JSON.parse(raw.toString('utf8')));}catch{return 400;}
  if(typeof v.eventType!=='string'||!events.has(v.eventType))return 200;
  const payload=v.payload && typeof v.payload==='object'?v.payload as Record<string,unknown>:{};
  const transId=String(payload.id||'');
  if(!/^[1-9]\d{0,30}$/.test(transId)||typeof v.notificationId!=='string'||!/^[-a-zA-Z0-9]{1,100}$/.test(v.notificationId))return 400;
  if(enqueue(v.notificationId,v.eventType,transId))audit(v.eventType,byTransaction(transId),transId);
  return 200;
}

export async function processInbox() {
  const rows=db().prepare('SELECT * FROM inbox WHERE done=0 AND nextTry<=? ORDER BY created LIMIT 20').all(Date.now()) as {id:string;eventType:string;transactionId:string;attempts:number}[];
  for(const row of rows) {
    try {
      if(await verifyTransaction(row.transactionId,row.eventType)) {db().prepare('UPDATE inbox SET done=1 WHERE id=?').run(row.id);continue;}
    }catch{/* Never persist raw gateway errors. */}
    db().prepare('UPDATE inbox SET attempts=attempts+1,nextTry=? WHERE id=?').run(Date.now()+Math.min(3600000,30000*2**Math.min(row.attempts,7)),row.id);
  }
}
export async function reconcile() {
  const refunds=db().prepare("SELECT id FROM refunds WHERE state='refundPendingSettlement' LIMIT 20").all() as {id:string}[];
  for(const refund of refunds){try{await verifyTransaction(refund.id);}catch{}}
  const orders=db().prepare("SELECT id FROM orders WHERE state IN ('submitting','unknown','approved_pending','held','authorizedPendingCapture','capturedPendingSettlement','refundPendingSettlement','settlementReview') AND created>? AND checked<? ORDER BY checked LIMIT 20").all(Date.now()-31*86400000,Date.now()-60000) as {id:string}[];
  for(const row of orders) {
    const order=getOrder(row.id)!;
    if(Date.now()-order.created<60000)continue;
    if(order.transactionId){try{await verifyTransaction(order.transactionId);}catch{} }
    else {
      // Unknown outcomes are never automatically retried. Match gateway invoice first.
      try {
        let found=false;
        for(let offset=1;offset<=1001;offset+=100) {
          const res=await gateway('getUnsettledTransactionListRequest',{paging:{limit:100,offset}});
          const tx=res.transactions?.find(t=>t.order?.invoiceNumber===order.reference || (t as Transaction & {invoiceNumber?:string}).invoiceNumber===order.reference);
          if(tx?.transId){found=await verifyTransaction(String(tx.transId));break;}
          if(!res.transactions?.length||res.transactions.length<100)break;
        }
        if(!found && Date.now()-order.created>3600000) {
          const batches=await gateway('getSettledBatchListRequest',{includeStatistics:false,firstSettlementDate:new Date(Math.max(order.created-86400000,Date.now()-30*86400000)).toISOString().replace(/\.\d{3}Z$/,'Z'),lastSettlementDate:new Date().toISOString().replace(/\.\d{3}Z$/,'Z')});
          if(batches.messages?.resultCode!=='Ok')throw new Error('Settlement report unavailable');
          for(const batch of (batches.batchList||[]).slice(-40).reverse()) {
            for(let offset=1;offset<=1001;offset+=100) {
              const result=await gateway('getTransactionListRequest',{batchId:batch.batchId,paging:{limit:100,offset}});
              const tx=result.transactions?.find(t=>t.order?.invoiceNumber===order.reference || (t as Transaction & {invoiceNumber?:string}).invoiceNumber===order.reference);
              if(tx?.transId){found=await verifyTransaction(String(tx.transId));break;}
              if(!result.transactions?.length||result.transactions.length<100)break;
            }
            if(found)break;
          }
        }
      }catch{}
    }
    db().prepare('UPDATE orders SET checked=? WHERE id=?').run(Date.now(),order.id);
  }
  // Remove abandoned, unsubmitted addresses after one day. Financial records remain.
  db().prepare("DELETE FROM orders WHERE state IN ('pending','expired') AND created<?").run(Date.now()-86400000);
  await processInbox();
  await sendNotices();
}

async function sendNotices() {
  const apiKey=process.env.BREVO_API_KEY,recipient=process.env.ORDER_NOTIFICATION_EMAIL;
  if(!apiKey||!recipient)return;
  const notices=db().prepare('SELECT id,orderId,state FROM notices WHERE done=0 LIMIT 10').all() as {id:string;orderId:string;state:string}[];
  for(const notice of notices) {
    const order=getOrder(notice.orderId);if(!order)continue;
    try {
      const response=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'Content-Type':'application/json','api-key':apiKey},signal:AbortSignal.timeout(15000),body:JSON.stringify({sender:{email:'support@zorvantrading.com',name:'ZORVAN TRADING LLC'},to:[{email:recipient}],subject:`Order ${order.reference}: ${notice.state}`,textContent:`Order: ${order.reference}\nStatus: ${notice.state}\nAmount: USD ${(order.totals.total/100).toFixed(2)}\nTransaction: ${order.transactionId||'Pending verification'}\nCustomer: ${order.email}\nShipping: ${order.shipTo.firstName} ${order.shipTo.lastName}, ${order.shipTo.address}, ${order.shipTo.city}, ${order.shipTo.state} ${order.shipTo.zip}, US\nItems:\n${order.lines.map(line=>`${line.quantity} x ${line.name} (${line.productId}) ${JSON.stringify(line.variant)}`).join('\n')}\n\nVerify the current order status before fulfillment. Do not fulfill held, unknown, declined or voided payments.`})});
      if(response.ok)db().prepare('UPDATE notices SET done=1 WHERE id=?').run(notice.id);
    }catch{/* Optional notifications never block payment or reconciliation. */}
  }
}
