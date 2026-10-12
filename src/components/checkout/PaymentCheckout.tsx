"use client";

import Script from 'next/script';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCart } from '@/lib/cart-context';
import { formatPrice } from '@/lib/utils';
import { tokenizationMessage } from '@/lib/payment-feedback';

type Address={firstName:string;lastName:string;address:string;city:string;state:string;zip:string;country:string};
type Totals={subtotal:number;shipping:number;tax:number;total:number;currency:string};
type Order={id:string;reference:string;expires:number;state:string;message:string;confirmed:boolean;canRetry?:boolean;revision?:number;statusSource?:string;refundAmount?:number;totals:Totals;lines:{productId:string;name:string;quantity:number;unitPrice:number;variant:Record<string,string>}[]};
type Config={enabled:boolean;apiLoginID:string;clientKey:string};
type Opaque={dataDescriptor:string;dataValue:string};
type AcceptResult={messages?:{resultCode?:string;message?:{code:string;text:string}[]};opaqueData?:Opaque};
declare global {interface Window { isReady?:boolean; Accept?:{dispatchData:(data:{authData:{apiLoginID:string;clientKey:string};cardData:{cardNumber:string;month:string;year:string;cardCode:string;fullName:string;zip:string}},callback:(result:AcceptResult)=>void)=>void}; }}

const emptyAddress:Address={firstName:'',lastName:'',address:'',city:'',state:'',zip:'',country:'US'};
const fields:[keyof Address,string,string,number][]=[['firstName','First name','given-name',50],['lastName','Last name','family-name',50],['address','Street address','address-line1',60],['city','City','address-level2',40],['state','State / Province','address-level1',40],['zip','ZIP / Postal code','postal-code',20],['country','Country code (US, CA, GB…)','country',2]];
const pendingStates=new Set(['submitting','unknown','approved_pending','held','authorizedPendingCapture','capturedPendingSettlement','refundPendingSettlement','partialRefundPendingSettlement','settlementReview']);
const activeKey='zorvan-payment-order';
const inputClass='mt-2 w-full rounded border border-gold/25 bg-espresso px-3 py-3 text-ivory focus:outline-2 focus:outline-gold disabled:opacity-50';
class ApiError extends Error {status:number;constructor(message:string,status:number){super(message);this.status=status;}}
async function api<T>(path:string,body?:unknown):Promise<T> {
  const response=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'same-origin'});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new ApiError(typeof data.message==='string'?data.message:'We could not complete this request. Please wait and check your payment status before trying again.',response.status);
  // Display a server-relative deadline even if the shopper's computer clock differs.
  if(typeof data.expires==='number'&&typeof data.serverTime==='number')data.expires=Date.now()+Math.max(0,data.expires-data.serverTime);
  return data as T;
}
function AddressFields({label,value,onChange,disabled}:{label:string;value:Address;onChange:(value:Address)=>void;disabled:boolean}) {
  return <fieldset disabled={disabled} className="grid sm:grid-cols-2 gap-4"><legend className="text-xl font-serif text-gold mb-4">{label}</legend>
    {fields.map(([key,title,autoComplete,maxLength])=><label key={key} className={`block text-sm text-ivory/80 ${key==='address'?'sm:col-span-2':''}`}>{title}
      <input required maxLength={maxLength} autoComplete={`${label==='Billing address'?'billing':'shipping'} ${autoComplete}`} value={value[key]} onChange={e=>onChange({...value,[key]:key==='country'?e.target.value.toUpperCase():e.target.value})} className={inputClass}/>
    </label>)}
  </fieldset>;
}
export default function PaymentCheckout({nonce}:{nonce?:string}) {
  const {items,subtotal,clearCart}=useCart();
  const [config,setConfig]=useState<Config|null>(null),[ready,setReady]=useState(false),[scriptError,setScriptError]=useState(false);
  const [email,setEmail]=useState(''),[billTo,setBillTo]=useState<Address>({...emptyAddress}),[shipTo,setShipTo]=useState<Address>({...emptyAddress}),[same,setSame]=useState(true);
  const [order,setOrder]=useState<Order|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[modal,setModal]=useState(false),[now,setNow]=useState(Date.now());
  const [dialogError,setDialogError]=useState('');
  const card=useRef<HTMLInputElement>(null),month=useRef<HTMLInputElement>(null),year=useRef<HTMLInputElement>(null),cvv=useRef<HTMLInputElement>(null);
  const requestId=useRef(''),lock=useRef(false),dialog=useRef<HTMLDialogElement>(null),cleared=useRef(false);
  const lastStatus=useRef('');
  function wipeCard(){for(const ref of [card,month,year,cvv])if(ref.current)ref.current.value='';}
  function showError(message:string){setError(message);setDialogError(message);setModal(true);}

  useEffect(()=>{
    let alive=true;
    const sdkReady=()=>setReady(true);
    document.body.addEventListener('handshake',sdkReady);
    if(window.isReady)setReady(true);
    api<Config>('/api/payments/session').then(data=>{if(alive)setConfig(data);}).catch(()=>{if(alive)setError('Checkout is temporarily unavailable. Please reload or contact support.');});
    try {const id=sessionStorage.getItem(activeKey);if(id&&/^[a-f0-9]{32}$/.test(id))api<Order>(`/api/payments/orders/${id}`).then(data=>{if(alive&&data.state!=='pending'&&data.state!=='expired')setOrder(data);}).catch(()=>{});}catch{}
    return ()=>{alive=false;document.body.removeEventListener('handshake',sdkReady);};
  },[]);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(!order||!pendingStates.has(order.state))return;
    let active=true,working=false,lastCheck=0;const started=Date.now();
    const check=async()=>{if(working||document.visibilityState==='hidden'||Date.now()-lastCheck<(Date.now()-started>10*60000?30000:4500))return;working=true;lastCheck=Date.now();try{const result=await api<Order>(`/api/payments/orders/${order.id}`);if(active)setOrder(result);}catch{}finally{working=false;}};
    const timer=setInterval(check,5000);window.addEventListener('focus',check);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',check);};
  },[order?.id,order?.state]); // Status polling cannot initiate or repeat a charge.
  useEffect(()=>{
    if(!order){lastStatus.current='';return;}
    const signature=`${order.id}:${order.state}:${order.revision||0}`;
    if(lastStatus.current&&lastStatus.current!==signature&&!['pending','submitting'].includes(order.state)){setDialogError('');setModal(true);}
    lastStatus.current=signature;
  },[order?.id,order?.state,order?.revision]);
  useEffect(()=>{if(order?.confirmed&&!cleared.current){cleared.current=true;clearCart();}},[order?.confirmed,clearCart]);
  useEffect(()=>{if(modal&&!dialog.current?.open)dialog.current?.showModal();else if(!modal&&dialog.current?.open)dialog.current.close();},[modal]);

  async function startCheckout(event:FormEvent) {
    event.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');
    try {
      if(same&&billTo.country!=='US')throw new Error('Enter a separate US shipping address for international billing.');
      if(!requestId.current)requestId.current=crypto.randomUUID();
      const result=await api<Order>('/api/payments/orders',{requestId:requestId.current,email,billTo,shipTo:same?billTo:shipTo,items:items.map(item=>({productId:item.product.id,quantity:item.quantity,variant:item.selectedVariant}))});
      setOrder(result);try{sessionStorage.setItem(activeKey,result.id);}catch{}
    }catch(e){showError(e instanceof Error?e.message:'Please check your information.');requestId.current='';}
    finally{setBusy(false);lock.current=false;}
  }
  async function pay() {
    if(lock.current||!order||order.state!=='pending')return;
    if(now>=order.expires){showError('This checkout session has expired. Start again from your cart.');wipeCard();return;}
    if(!config?.enabled||!ready||!window.Accept){showError('Secure payment is unavailable. Please reload or contact support.');return;}
    const invalid=[[card,'Enter a valid card number.'],[month,'Enter an expiry month between 01 and 12.'],[year,'Enter the four-digit expiry year.'],[cvv,'Enter the 3- or 4-digit security code.']] as const;
    for(const [ref,message] of invalid)if(!ref.current?.checkValidity()){showError(message);return;}
    lock.current=true;setBusy(true);setError('');setDialogError('');
    let submitted=false;
    try {
      const opaque=await new Promise<Opaque>((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('Card validation timed out. No payment request was submitted. Please try again.')),30000);
        window.Accept!.dispatchData({authData:{apiLoginID:config.apiLoginID,clientKey:config.clientKey},cardData:{cardNumber:card.current!.value.replace(/\s/g,''),month:month.current!.value,year:year.current!.value,cardCode:cvv.current!.value,fullName:`${billTo.firstName} ${billTo.lastName}`,zip:billTo.zip}},result=>{
          clearTimeout(timer);
          if(result.messages?.resultCode==='Ok'&&result.opaqueData)resolve(result.opaqueData);
          else reject(new Error(tokenizationMessage(result.messages?.message?.map(m=>m.code)||[])));
        });
      });
      wipeCard();submitted=true;setModal(true);setOrder({...order,state:'submitting',message:'Your payment is being processed. Please do not submit another payment.'});
      const result=await api<Order>(`/api/payments/orders/${order.id}/pay`,{opaqueData:opaque});setOrder(result);
    }catch(e){
      wipeCard();
      if(submitted){
        if(e instanceof ApiError&&e.status>=400&&e.status<500){
          try{setOrder(await api<Order>(`/api/payments/orders/${order.id}`));showError(e.message);}
          catch{setOrder({...order,state:'unknown',message:'We are checking your payment status. Please do not submit another payment.'});setModal(true);}
        }else{setOrder({...order,state:'unknown',message:'We are checking your payment status. Please do not submit another payment. Contact support if this message persists.'});setModal(true);}
      }else showError(e instanceof Error?e.message:'We could not process the payment. Please try again.');
    }finally{setBusy(false);lock.current=false;}
  }
  function restart(){wipeCard();setOrder(null);setModal(false);setError('');setDialogError('');requestId.current='';cleared.current=false;try{sessionStorage.removeItem(activeKey);}catch{}}
  const total=order?.totals||{subtotal:Math.round(subtotal*100),shipping:subtotal>=70?0:500,tax:0,total:Math.round(subtotal*100)+(subtotal>=70?0:500),currency:'USD'};
  const displayLines=order?.lines||items.map(item=>({productId:item.product.id,name:item.product.title,quantity:item.quantity,unitPrice:Math.round(item.product.price*100),variant:item.selectedVariant||{}}));
  const expired=!!order&&now>=order.expires;
  const statusContent=<><p className="text-ivory/80 leading-relaxed" role="status">{order?.message}</p>{!!order?.refundAmount&&<p className="text-sm mt-3">Refund amount: {formatPrice(order.refundAmount/100)}</p>}<p className="text-xs text-ivory/60 mt-4">Reference: {order?.reference}</p><a className="block text-gold mt-4" href="mailto:support@zorvantrading.com">Contact support</a></>;

  return <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
    <Script src="https://js.authorize.net/v1/Accept.js" nonce={nonce} strategy="afterInteractive" onReady={()=>{if(window.isReady)setReady(true);}} onError={()=>setScriptError(true)}/>
    <h1 className="text-4xl font-serif text-ivory mb-3">Secure payment</h1>
    <p className="text-ivory/65 mb-8">Your payment details are encrypted and processed securely.</p>
    {error&&<p role="alert" className="mb-6 rounded border border-red-400/50 p-4 text-red-200">{error}</p>}
    {!items.length&&!order?<div className="py-12 text-center"><p className="mb-6">Your cart is empty.</p><Link href="/shop" className="btn-gold inline-block px-6 py-3 rounded">Explore the collection</Link></div>:<div className="grid lg:grid-cols-5 gap-8">
      <section className="lg:col-span-3 bg-walnut/30 border border-gold/10 rounded-lg p-6 sm:p-8">
        {!order?<form onSubmit={startCheckout}>
          <label className="block text-sm text-ivory/80 mb-6">Email address<input type="email" required maxLength={255} autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);requestId.current='';}} className={inputClass}/></label>
          <AddressFields label="Billing address" value={billTo} onChange={v=>{setBillTo(v);requestId.current='';if(v.country!=='US')setSame(false);}} disabled={busy}/>
          <label className="flex gap-3 my-6 text-sm"><input type="checkbox" checked={same} disabled={billTo.country!=='US'||busy} onChange={e=>{setSame(e.target.checked);requestId.current='';}}/>Ship to my billing address (United States only)</label>
          {!same&&<AddressFields label="Shipping address" value={shipTo} onChange={v=>{setShipTo(v);requestId.current='';}} disabled={busy}/>}
          <p className="text-xs text-ivory/60 mt-5">US states must use a two-letter abbreviation. Shipping is $5, free on orders of $70 or more. Tax: $0.</p>
          <button disabled={busy||!config?.enabled} type="submit" className="btn-gold w-full rounded py-3 mt-6 disabled:opacity-50">{busy?'Checking your order…':config&&!config.enabled?'Payments temporarily unavailable':'Continue to payment'}</button>
        </form>:order.state==='pending'?<section aria-label="Secure payment">
          <h2 className="text-2xl font-serif text-gold mb-3">Payment details</h2>
          <p className="text-xs text-ivory/60 mb-6">Visa · Mastercard · American Express · Discover</p>
          <p className="text-sm text-ivory/70 mb-5">{expired?'Checkout expired. Please start again.':`Complete payment within ${Math.min(15,Math.max(0,Math.ceil((order.expires-now)/60000)))} minutes.`}</p>
          {/* No card field has a name and no card data is included in a merchant form submission. */}
          <fieldset disabled={busy||expired||!ready||scriptError} className="space-y-4">
            <label className="block text-sm">Card number<input ref={card} inputMode="numeric" autoComplete="cc-number" required pattern="[0-9 ]{12,23}" maxLength={23} className={inputClass}/></label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-sm">Month<input ref={month} inputMode="numeric" autoComplete="cc-exp-month" placeholder="MM" pattern="0?[1-9]|1[0-2]" required maxLength={2} className={inputClass}/></label>
              <label className="block text-sm">Year<input ref={year} inputMode="numeric" autoComplete="cc-exp-year" placeholder="YYYY" pattern="20[0-9]{2}" required maxLength={4} className={inputClass}/></label>
              <label className="block text-sm">Security code<input ref={cvv} type="password" inputMode="numeric" autoComplete="cc-csc" required pattern="[0-9]{3,4}" maxLength={4} className={inputClass}/></label>
            </div>
            <button type="button" onClick={pay} className="btn-gold w-full rounded py-3 mt-6 disabled:opacity-50">{busy?'Processing…':`Pay ${formatPrice(total.total/100)}`}</button>
          </fieldset>
          {scriptError&&<p role="alert" className="text-red-200 text-sm mt-4">Secure payment could not load. Please reload this page.</p>}
          <button type="button" disabled={busy} onClick={restart} className="text-gold text-sm mt-6">{expired?'Start checkout again':'Edit contact or shipping details'}</button>
        </section>:<div><h2 className="text-2xl font-serif text-gold mb-5">{order.confirmed?'Order confirmed':'Payment status'}</h2>{statusContent}
          {order.canRetry&&<button type="button" onClick={restart} className="btn-gold rounded px-6 py-3 mt-6">Try payment again</button>}
          {['capturedPendingSettlement','settledSuccessfully','voided','refundSettledSuccessfully','partiallyRefunded'].includes(order.state)&&<a href="/shop" onClick={()=>{try{sessionStorage.removeItem(activeKey);}catch{}}} className="btn-gold inline-block rounded px-6 py-3 mt-6">Continue shopping</a>}
          {!['declined','error','expired'].includes(order.state)&&<button type="button" onClick={async()=>{try{setOrder(await api<Order>(`/api/payments/orders/${order.id}`));}catch{setError('Status is unavailable. Please contact support.');}}} className="text-gold text-sm mt-6">Refresh status</button>}
        </div>}
      </section>
      <aside className="lg:col-span-2 bg-walnut/30 border border-gold/10 rounded-lg p-6 h-fit">
        <h2 className="text-2xl font-serif text-gold mb-6">Order summary</h2>
        <ul className="space-y-5 mb-6">{displayLines.map((line,index)=><li key={`${line.productId}-${index}`} className="flex justify-between gap-4 text-sm"><div><p>{line.name}</p><p className="text-ivory/50 mt-1">Quantity: {line.quantity}</p>{Object.entries(line.variant).map(([key,value])=><p key={key} className="text-ivory/50 text-xs">{key}: {value}</p>)}</div><span className="whitespace-nowrap">{formatPrice(line.unitPrice*line.quantity/100)}</span></li>)}</ul>
        <dl className="space-y-3 text-sm border-t border-gold/15 pt-5">{[['Subtotal',total.subtotal],['Shipping',total.shipping],['Tax',total.tax],['Total (USD)',total.total]].map(([label,value])=><div key={label} className="flex justify-between"><dt>{label}</dt><dd className="text-gold">{formatPrice(Number(value)/100)}</dd></div>)}</dl>
        {!busy&&(!order||order.state==='pending')&&<Link href="/cart" className="block text-sm text-gold mt-6">Return to cart</Link>}
      </aside>
    </div>}
    <dialog ref={dialog} onCancel={()=>setModal(false)} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border border-gold/30 bg-espresso p-6 text-ivory backdrop:bg-black/70 sm:p-8" aria-labelledby="payment-status-title">
      <h2 id="payment-status-title" className="text-2xl font-serif text-gold mb-5">{dialogError?'Payment could not continue':'Payment status'}</h2>{dialogError?<><p role="alert" className="text-ivory/80 leading-relaxed">{dialogError}</p>{order&&<p className="text-xs text-ivory/60 mt-4">Reference: {order.reference}</p>}</>:statusContent}<button type="button" onClick={()=>{setModal(false);setDialogError('');}} className="btn-gold w-full rounded py-3 mt-6">Continue</button>
    </dialog>
  </div>;
}
