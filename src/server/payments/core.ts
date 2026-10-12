import { createHmac, timingSafeEqual } from 'node:crypto';
import { safeReasonMessage } from '../../lib/payment-feedback.ts';

export class InputError extends Error { status = 400; }
export const STATES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP'.split(' '));
export type Address = { firstName: string; lastName: string; address: string; city: string; state: string; zip: string; country: string };
export type Line = { productId: string; name: string; quantity: number; unitPrice: number; variant: Record<string,string> };
export type Totals = { subtotal: number; shipping: number; tax: number; total: number; currency: string };
type Product = { id: string; title: string; price: number; variants?: { name: string; options: string[] }[] };

export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError('Please check the information entered.');
  return value as Record<string,unknown>;
}
function text(value: unknown, label: string, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max || /[\x00-\x1f<>]/.test(value)) throw new InputError(`Please enter a valid ${label}.`);
  return value.trim();
}
export function validateAddress(value: unknown, shipping: boolean): Address {
  const v=record(value), country=text(v.country,'country code',2).toUpperCase();
  if(!/^[A-Z]{2}$/.test(country)) throw new InputError('Use a two-letter country code.');
  if(shipping && country !== 'US') throw new InputError('Shipping address must be in the United States. Enter a separate US shipping address for international billing.');
  const state=text(v.state,'state / province',40).toUpperCase(), zip=text(v.zip,'ZIP / postal code',20);
  if(country==='US' && !STATES.has(state)) throw new InputError('US state must use a valid two-letter abbreviation.');
  if(country==='US' && (!/^\d{5}(-\d{4})?$/.test(zip) || /^000/.test(zip))) throw new InputError('Enter a valid US ZIP code (12345 or 12345-6789).');
  return { firstName:text(v.firstName,'first name',50), lastName:text(v.lastName,'last name',50), address:text(v.address,'street address',60), city:text(v.city,'city',40), state, zip, country };
}
export function validateEmail(value: unknown) {
  const email=text(value,'email address',255);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('Enter a valid email address.');
  return email;
}
export function quote(value: unknown, products: Product[]): { lines: Line[]; totals: Totals } {
  if(!Array.isArray(value) || value.length < 1 || value.length > 30) throw new InputError('Your cart must contain between 1 and 30 product lines.');
  const lines=value.map(raw=>{
    const item=record(raw), product=products.find(p=>p.id===item.productId);
    if(!product) throw new InputError('A product in your cart is unavailable. Please refresh your cart.');
    const quantity=item.quantity;
    if(typeof quantity!=='number' || !Number.isInteger(quantity) || quantity<1 || quantity>99) throw new InputError('Quantity must be a whole number between 1 and 99.');
    const variant: Record<string,string>={};
    const incoming=item.variant ? record(item.variant):{};
    for(const key of Object.keys(incoming)) if(!product.variants?.some(v=>v.name===key)) throw new InputError('Please select a valid product option.');
    for(const option of product.variants || []) {
      const choice=incoming[option.name] ?? option.options[0];
      if(typeof choice!=='string' || !option.options.includes(choice)) throw new InputError('Please select a valid product option.');
      variant[option.name]=choice;
    }
    const unitPrice=Math.round(product.price*100);
    if(!Number.isSafeInteger(unitPrice)||unitPrice<=0) throw new InputError('This product cannot be checked out. Please contact support.');
    return {productId:product.id,name:product.title,quantity,unitPrice,variant};
  });
  const subtotal=lines.reduce((sum,line)=>sum+line.unitPrice*line.quantity,0);
  if(subtotal>99999999) throw new InputError('Please contact support to arrange this large order.');
  const shipping=subtotal>=7000?0:500;
  return {lines,totals:{subtotal,shipping,tax:0,total:subtotal+shipping,currency:'USD'}};
}
export function verifySignature(body: Buffer, signature: string|null, key: string) {
  if(!/^[a-f\d]{128}$/i.test(key)||!signature||!/^sha512=[a-f\d]{128}$/i.test(signature)) return false;
  // Webhook delivery uses the literal hexadecimal key string as the HMAC key.
  // Verified against a real gateway ping; decoding hex (transaction-hash convention) fails.
  const digest=createHmac('sha512',Buffer.from(key,'utf8')).update(body).digest();
  return timingSafeEqual(digest,Buffer.from(signature.slice(7),'hex'));
}
export function safeStatus(state: string, reason?:string|null) {
  const messages: Record<string,string>={
    pending:'Your order is ready for payment.',
    submitting:'Your payment is being processed. Please do not submit another payment.',
    unknown:'We are checking your payment status. Please do not submit another payment. Contact support if this message persists.',
    settlementReview:'Your payment requires further verification. Please do not submit another payment. Contact support with your order reference.',
    approved_pending:'Payment approved. Your order confirmation is being verified.',
    declined:'Your bank did not approve the payment. Try another card or contact your bank.',
    error:'We could not process the payment. Check your card details and try again.',
    held:'Your payment is being reviewed. Please do not submit another payment.',
    authorizedPendingCapture:'Your payment has been authorized and is awaiting capture. Please do not submit another payment.',
    capturedPendingSettlement:'Your payment has been captured and your order is confirmed. Settlement is pending.',
    settledSuccessfully:'Your payment has settled and your order is confirmed.',
    voided:'Your payment has been voided. Please contact support if you need assistance.',
    refundPendingSettlement:'Your refund is being processed.',
    partialRefundPendingSettlement:'A partial refund is being processed. Contact support for the refund amount.',
    partiallyRefunded:'A partial refund has been processed. Contact support for the refund amount.',
    refundSettledSuccessfully:'Your refund has been processed. Your bank controls when it appears on your account.',
    expired:'This checkout session has expired. Start again from your cart.',
  };
  const failure=['declined','error','unknown','held','expired','settlementReview'].includes(state);
  return {state,message:(failure?safeReasonMessage(reason):undefined)||messages[state]||messages.unknown,confirmed:['capturedPendingSettlement','settledSuccessfully'].includes(state),canRetry:['declined','error','expired'].includes(state)&&!['contact_bank','review_declined','service_unavailable'].includes(reason||'')};
}
export function failureReason(state:string,reasonCode:unknown,cardCode?:string,status?:string) {
  if(status==='failedReview'||(state==='declined'&&['250','251','254'].includes(String(reasonCode))))return 'review_declined';
  if(state==='held')return 'security_review';
  if(!['declined','error','unknown'].includes(state))return null;
  const map:Record<string,string>={'6':'invalid_card','37':'invalid_card','7':'invalid_expiry','8':'expired_card','27':'billing_mismatch','28':'unsupported_card','78':'invalid_security_code','93':'invalid_billing_address','94':'invalid_shipping_address','95':'invalid_billing_address','111':'invalid_billing_address','112':'invalid_billing_address','4':'contact_bank','11':'duplicate_check'};
  if(map[String(reasonCode)])return map[String(reasonCode)];
  if(state==='declined'&&cardCode==='N'&&['44','45','65'].includes(String(reasonCode)))return 'security_code_mismatch';
  if(['13','17','30','31','32','33','34','35','38','39','43','56','67','85','87','114'].includes(String(reasonCode)))return 'service_unavailable';
  return state==='declined'?'issuer_declined':null;
}
export const money=(cents:number)=>(cents/100).toFixed(2);
