import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { quote, validateAddress, verifySignature, safeStatus, InputError } from '../src/server/payments/core.ts';
import { allowedCheckoutOrigin } from '../src/server/payments/origin.ts';

const products = [{ id: 'a', title: 'Piece', price: 69.99, variants: [] }, { id: 'b', title: 'Set', price: 70, variants: [] }];
test('shipping threshold and authoritative prices in cents', () => {
  assert.deepEqual(quote([{ productId: 'a', quantity: 1, price: 0.01 }], products).totals, { subtotal: 6999, shipping: 500, tax: 0, total: 7499, currency: 'USD' });
  assert.equal(quote([{ productId: 'b', quantity: 1 }], products).totals.shipping, 0);
  assert.equal(quote([{ productId: 'a', quantity: 2 }], products).totals.total, 13998);
});
test('scan alias accepts only its explicitly configured HTTPS same-host Origin',()=>{
  const main='https://zorvantrading.com',scan='https://scan.zorvantrading.com';
  assert.equal(allowedCheckoutOrigin(main,'zorvantrading.com',main),true);
  assert.equal(allowedCheckoutOrigin(scan,'scan.zorvantrading.com',main),false);
  assert.equal(allowedCheckoutOrigin(scan,'scan.zorvantrading.com',main,scan),true);
  assert.equal(allowedCheckoutOrigin(scan,'zorvantrading.com',main,scan),false);
  assert.equal(allowedCheckoutOrigin(main,'scan.zorvantrading.com',main,scan),false);
  assert.equal(allowedCheckoutOrigin('https://evil.example','scan.zorvantrading.com',main,scan),false);
  assert.equal(allowedCheckoutOrigin('http://scan.zorvantrading.com','scan.zorvantrading.com',main,'http://scan.zorvantrading.com'),false);
  assert.equal(allowedCheckoutOrigin(null,'scan.zorvantrading.com',main,scan),false);
});
test('reject invalid product, quantity, excessive cart and invalid variant', () => {
  for (const items of [[], [{productId:'missing',quantity:1}], [{productId:'a',quantity:-1}], [{productId:'a',quantity:1.2}], [{productId:'a',quantity:1000}], [{productId:'a',quantity:1,variant:{Edition:'fake'}}]]) assert.throws(()=>quote(items, products), InputError);
});
const address = { firstName: 'Test', lastName: 'User', address: '123 Example St', city: 'Salt Lake City', state: 'UT', zip: '84101', country: 'US' };
test('address errors are specific; US shipping independent from foreign billing', () => {
  assert.equal(validateAddress(address, true).state, 'UT');
  assert.throws(()=>validateAddress({...address,state:'Utah'},true), /two-letter/);
  assert.throws(()=>validateAddress({...address,zip:'00000'},true), /ZIP/);
  assert.throws(()=>validateAddress({...address,country:'CA'},true), /United States/);
  assert.equal(validateAddress({...address,country:'CA',state:'ON',zip:'M5V 2T6'},false).country,'CA');
});
test('webhook HMAC uses raw body and literal hex key text; rejects decoded-key convention', () => {
  const key='a1'.repeat(64), body=Buffer.from('{"notificationId":"test"}');
  const sig='sha512='+createHmac('sha512',Buffer.from(key,'utf8')).update(body).digest('hex');
  const wrongConvention='sha512='+createHmac('sha512',Buffer.from(key,'hex')).update(body).digest('hex');
  assert.equal(verifySignature(body,sig,key),true);
  assert.equal(verifySignature(body,wrongConvention,key),false);
  assert.equal(verifySignature(Buffer.from(body+' '),sig,key),false);
  assert.equal(verifySignature(body,'sha512=no',key),false);
  assert.equal(verifySignature(body,sig,'bad'),false);
});
test('status messages never conflate capture, settlement and funds received', () => {
  assert.match(safeStatus('approved_pending').message,/being verified/);
  assert.match(safeStatus('capturedPendingSettlement').message,/confirmed/);
  assert.equal(safeStatus('capturedPendingSettlement').state,'capturedPendingSettlement');
  assert.equal(safeStatus('settledSuccessfully').state,'settledSuccessfully');
  assert.match(safeStatus('held').message,/do not submit another/i);
  assert.match(safeStatus('unknown').message,/do not submit another/i);
});

const dir=mkdtempSync(join(tmpdir(),'zorvan-payments-'));
process.env.PAYMENT_DATABASE_PATH=join(dir,'orders.sqlite');
process.env.PAYMENT_EVENT_LOG_PATH=join(dir,'events.ndjson');
process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY='a1'.repeat(64);
process.env.AUTHORIZENET_API_LOGIN_ID='test-only';
process.env.AUTHORIZENET_TRANSACTION_KEY='test-only';
const store=await import('../src/server/payments/store.ts');
const service=await import('../src/server/payments/service.ts');
const catalogue=(await import('../src/data/products.json',{with:{type:'json'}})).default;
function payload(){return {requestId:crypto.randomUUID(),email:'qa@example.com',billTo:address,shipTo:address,items:[{productId:catalogue[0].id,quantity:1}]};}
test('order creation is idempotent and session ownership is enforced',()=>{
  const request=payload(), order=service.createOrder(request,'session-a');
  assert.equal(service.createOrder(request,'session-a').id,order.id);
  assert.throws(()=>service.owned(order.id,'other-session'),/not found/);
});
test('simultaneous submissions call charge API only once and use server totals',async()=>{
  const order=service.createOrder(payload(),'session-b');let charges=0;
  const original=globalThis.fetch;
  globalThis.fetch=async(_url,options)=>{
    const body=JSON.parse(String(options?.body));
    if(body.createTransactionRequest){charges++;assert.equal(body.createTransactionRequest.transactionRequest.amount,(order.totals.total/100).toFixed(2));return Response.json({transactionResponse:{responseCode:'1',transId:'123456789'}});}
    return Response.json({messages:{resultCode:'Ok'},transaction:{transId:'123456789',transactionType:'authCaptureTransaction',transactionStatus:'capturedPendingSettlement',responseCode:1,authAmount:order.totals.total/100,order:{invoiceNumber:order.reference}}});
  };
  try {
    const data={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'test-token-'.repeat(5)}};
    await Promise.all([service.submitOrder(order.id,data,'session-b'),service.submitOrder(order.id,data,'session-b')]);
    assert.equal(charges,1);assert.equal(store.getOrder(order.id)?.state,'capturedPendingSettlement');
    const content=readFileSync(process.env.PAYMENT_EVENT_LOG_PATH!,'utf8');assert.ok(!content.includes('test-token-'));
  } finally {globalThis.fetch=original;}
});
test('uncertain request blocks automatic retry and new checkout for same session',async()=>{
  const order=service.createOrder(payload(),'session-c');const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async()=>{calls++;throw new Error('private gateway error');};
  try {
    const data={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'timeout-token-'.repeat(5)}};
    assert.equal((await service.submitOrder(order.id,data,'session-c')).state,'unknown');
    await service.submitOrder(order.id,data,'session-c');assert.equal(calls,1);
    assert.equal(service.createOrder(payload(),'session-c').id,order.id);
    assert.ok(!readFileSync(process.env.PAYMENT_EVENT_LOG_PATH!,'utf8').includes('private gateway error'));
  }finally{globalThis.fetch=original;}
});
test('forged/stale/mismatched notifications cannot confirm orders; valid event stays queued durably',async()=>{
  const order=service.createOrder(payload(),'session-d');
  assert.equal(service.applyTransaction(order,{transId:'2222',authAmount:0.01,responseCode:1,transactionStatus:'settledSuccessfully',order:{invoiceNumber:order.reference}}),false);
  assert.equal(service.applyTransaction(order,{transId:'2222',authAmount:order.totals.total/100,responseCode:1,transactionStatus:'settledSuccessfully',order:{invoiceNumber:'other'}}),false);
  const raw=Buffer.from(JSON.stringify({notificationId:'event-001',eventType:'net.authorize.payment.authcapture.created',payload:{id:'2222',cardNumber:'DO-NOT-STORE'}}));
  const sig='sha512='+createHmac('sha512',Buffer.from(process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY!,'utf8')).update(raw).digest('hex');
  assert.equal(service.receiveWebhook(raw,'sha512='+'0'.repeat(128)),401);
  assert.equal(service.receiveWebhook(raw,sig),200);assert.equal(service.receiveWebhook(raw,sig),200);
  assert.equal((store.db().prepare('SELECT COUNT(*) AS n FROM inbox').get() as {n:number}).n,1);
  assert.equal(store.getOrder(order.id)?.state,'pending');
  assert.ok(!readFileSync(process.env.PAYMENT_EVENT_LOG_PATH!,'utf8').includes('DO-NOT-STORE'));
  const tx={transId:'2222',authAmount:order.totals.total/100,responseCode:1,transactionStatus:'settledSuccessfully',order:{invoiceNumber:order.reference}};
  assert.equal(service.applyTransaction(order,tx),true);
  service.applyTransaction(store.getOrder(order.id)!,{...tx,transactionStatus:'capturedPendingSettlement'});
  assert.equal(store.getOrder(order.id)?.state,'settledSuccessfully');
});
test('claim expires pre-created sibling tabs so they cannot charge a stale order',()=>{
  const first=service.createOrder(payload(),'same-tabs'),second=service.createOrder(payload(),'same-tabs');
  assert.equal(store.claimPayment(first.id,'unique-token-tabs'),true);
  assert.equal(store.getOrder(second.id)?.state,'expired');
  store.updateOrder(first.id,'capturedPendingSettlement','54321');
  assert.equal(store.claimPayment(second.id,'another-token-tabs'),false);
});
test('refund IDs and partial amounts survive creation and later settlement',()=>{
  const order=service.createOrder(payload(),'refund-session');
  const charged={transId:'901',responseCode:1,authAmount:order.totals.total/100,transactionType:'authCaptureTransaction',transactionStatus:'settledSuccessfully',order:{invoiceNumber:order.reference}};
  assert.equal(service.applyTransaction(order,charged),true);
  const refund={transId:'902',refTransId:'901',responseCode:1,authAmount:1,transactionType:'refundTransaction',transactionStatus:'refundPendingSettlement'};
  assert.equal(service.applyTransaction(store.getOrder(order.id)!,refund),true);
  assert.equal(store.getOrder(order.id)?.state,'partialRefundPendingSettlement');
  assert.equal(service.publicOrder(store.getOrder(order.id)!).refundAmount,100);
  assert.equal(service.applyTransaction(store.getOrder(order.id)!,{...refund,transactionStatus:'refundSettledSuccessfully'}),true);
  assert.equal(store.getOrder(order.id)?.state,'partiallyRefunded');
  assert.equal((store.db().prepare('SELECT state FROM refunds WHERE id=?').get('902') as {state:string}).state,'refundSettledSuccessfully');
});
test('verified settlement failure revokes stale confirmation, late API response cannot reverse it',()=>{
  const order=service.createOrder(payload(),'settlement-failure');
  const tx={transId:'991',responseCode:1,authAmount:order.totals.total/100,transactionType:'authCaptureTransaction',transactionStatus:'capturedPendingSettlement',order:{invoiceNumber:order.reference}};
  service.applyTransaction(order,tx);
  service.applyTransaction(store.getOrder(order.id)!,{...tx,transactionStatus:'settlementError'});
  assert.equal(store.getOrder(order.id)?.state,'settlementReview');
  assert.equal(service.publicOrder(store.getOrder(order.id)!).confirmed,false);
  store.updateOrder(order.id,'approved_pending','991');
  assert.equal(store.getOrder(order.id)?.state,'settlementReview');
});
test('voided pending refund restores original charge state instead of stale refund promise',()=>{
  const order=service.createOrder(payload(),'refund-void');
  service.applyTransaction(order,{transId:'701',responseCode:1,authAmount:order.totals.total/100,transactionType:'authCaptureTransaction',transactionStatus:'settledSuccessfully',order:{invoiceNumber:order.reference}});
  const refund={transId:'702',refTransId:'701',responseCode:1,authAmount:order.totals.total/100,transactionType:'refundTransaction',transactionStatus:'refundPendingSettlement'};
  service.applyTransaction(store.getOrder(order.id)!,refund);
  service.applyTransaction(store.getOrder(order.id)!,{...refund,transactionStatus:'voided'});
  assert.equal(store.getOrder(order.id)?.state,'settledSuccessfully');
  assert.equal(service.publicOrder(store.getOrder(order.id)!).refundAmount,0);
  service.applyTransaction(store.getOrder(order.id)!,refund);
  assert.equal(store.getOrder(order.id)?.state,'settledSuccessfully');
  assert.equal(service.publicOrder(store.getOrder(order.id)!).refundAmount,0);
});
test('decline, processing error and review responses remain distinct without raw errors',async()=>{
  const original=globalThis.fetch;
  try {
    for(const [code,state] of [['2','declined'],['3','error'],['4','held']]) {
      const session='response-'+code,order=service.createOrder(payload(),session);
      globalThis.fetch=async()=>Response.json({transactionResponse:{responseCode:code,transId:'0',errors:[{errorCode:'PRIVATE-CODE',errorText:'PRIVATE-RAW-ERROR'}]}});
      const result=await service.submitOrder(order.id,{opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:('response-token-'+code).repeat(5)}},session);
      assert.equal(result.state,state);assert.equal(service.publicOrder(result).confirmed,false);
      assert.ok(!JSON.stringify(service.publicOrder(result)).includes('PRIVATE'));
    }
  }finally{globalThis.fetch=original;}
});
test('raw card fields are rejected before any gateway call',async()=>{
  const order=service.createOrder(payload(),'raw-field-test');let requests=0;const original=globalThis.fetch;
  globalThis.fetch=async()=>{requests++;throw new Error('must not run');};
  try{await assert.rejects(service.submitOrder(order.id,{cardNumber:'do-not-submit'},'raw-field-test'),/Only a secure payment token/);assert.equal(requests,0);}finally{globalThis.fetch=original;}
});
test('verified risk rejection can leave held state and reach customer status',()=>{
  const order=service.createOrder(payload(),'held-then-rejected');
  const tx={transId:'881',responseCode:4,authAmount:order.totals.total/100,transactionType:'authCaptureTransaction',transactionStatus:'FDSPendingReview',order:{invoiceNumber:order.reference}};
  service.applyTransaction(order,tx);
  assert.equal(store.getOrder(order.id)?.state,'held');
  service.applyTransaction(store.getOrder(order.id)!,{...tx,responseCode:2,transactionStatus:'failedReview'},'net.authorize.payment.fraud.declined');
  assert.equal(store.getOrder(order.id)?.state,'declined');
  assert.match(service.publicOrder(store.getOrder(order.id)!).message,/security review/i);
  store.updateOrder(order.id,'held','881');
  assert.equal(store.getOrder(order.id)?.state,'declined');
  service.applyTransaction(store.getOrder(order.id)!,tx);
  assert.equal(store.getOrder(order.id)?.state,'declined');
});
test('specific safe decline reason survives transaction verification and webhook replay',async()=>{
  const order=service.createOrder(payload(),'avs-specific');const original=globalThis.fetch;
  globalThis.fetch=async(_url,options)=>{
    const body=JSON.parse(String(options?.body));
    if(body.createTransactionRequest)return Response.json({transactionResponse:{responseCode:'2',transId:'882',errors:[{errorCode:'27',errorText:'RAW PRIVATE MESSAGE'}]}});
    return Response.json({messages:{resultCode:'Ok'},transaction:{transId:'882',responseCode:2,responseReasonCode:27,authAmount:order.totals.total/100,transactionType:'authCaptureTransaction',transactionStatus:'declined',order:{invoiceNumber:order.reference}}});
  };
  try {
    await service.submitOrder(order.id,{opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'avs-token-'.repeat(6)}},'avs-specific');
    const result=service.publicOrder(store.getOrder(order.id)!);
    assert.match(result.message,/billing address/i);assert.ok(!JSON.stringify(result).includes('RAW PRIVATE'));
    const before=(result as typeof result & {revision:number}).revision;
    await service.verifyTransaction('882','net.authorize.payment.authcapture.created');
    assert.equal((service.publicOrder(store.getOrder(order.id)!) as typeof result & {revision:number}).revision,before);
  }finally{globalThis.fetch=original;}
});
test('signed webhook inbox verifies details and updates held order and safe explanation',async()=>{
  const order=service.createOrder(payload(),'webhook-dialog');
  service.applyTransaction(order,{transId:'883',responseCode:4,requestedAmount:order.totals.total/100,authAmount:0,transactionType:'authCaptureTransaction',transactionStatus:'FDSPendingReview',order:{invoiceNumber:order.reference}});
  const raw=Buffer.from(JSON.stringify({notificationId:'review-rejected-event',eventType:'net.authorize.payment.fraud.declined',payload:{id:'883'}}));
  const sig='sha512='+createHmac('sha512',process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY!).update(raw).digest('hex');
  assert.equal(service.receiveWebhook(raw,sig),200);
  const original=globalThis.fetch;
  globalThis.fetch=async(_url,options)=>{
    const req=JSON.parse(String(options?.body));
    const id=req.getTransactionDetailsRequest?.transId;
    if(id!=='883')return Response.json({messages:{resultCode:'Error'}});
    return Response.json({messages:{resultCode:'Ok'},transaction:{transId:'883',responseCode:2,responseReasonCode:250,requestedAmount:order.totals.total/100,authAmount:0,transactionType:'authCaptureTransaction',transactionStatus:'failedReview',order:{invoiceNumber:order.reference}}});
  };
  try {
    await service.processInbox();
    const result=service.publicOrder(store.getOrder(order.id)!);
    assert.equal(result.state,'declined');assert.equal(result.statusSource,'webhook_verified');assert.equal(result.canRetry,false);
    assert.match(result.message,/security review/);
    assert.equal((store.db().prepare('SELECT done FROM inbox WHERE id=?').get('review-rejected-event') as {done:number}).done,1);
  }finally{globalThis.fetch=original;}
});
