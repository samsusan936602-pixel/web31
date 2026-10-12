import { money } from './core.ts';
import type { Order } from './store.ts';

export type Transaction = { transId?:string; refTransId?:string; transactionType?:string; transactionStatus?:string; responseCode?:number|string; responseReasonCode?:number|string; cardCodeResponse?:string; AVSResponse?:string; requestedAmount?:number|string; authAmount?:number|string; settleAmount?:number|string; currencyCode?:string; order?:{invoiceNumber?:string}; submitTimeUTC?:string };
type GatewayResult = {messages?:{resultCode?:string;message?:{code:string;text:string}[]}; transactionResponse?:{responseCode?:string;transId?:string;cvvResultCode?:string;avsResultCode?:string;errors?:{errorCode:string}[]}; transaction?:Transaction; transactions?:Transaction[]; batchList?:{batchId:string}[]; totalNumInResultSet?:number; isTestMode?:boolean; currencies?:string[]; paymentMethods?:string[]; publicClientKey?:string; processors?:unknown[]};
export async function gateway(name:string,body:Record<string,unknown>={}):Promise<GatewayResult> {
  const login=process.env.AUTHORIZENET_API_LOGIN_ID,key=process.env.AUTHORIZENET_TRANSACTION_KEY;
  if(!login||!key)throw new Error('Payment configuration unavailable');
  const response=await fetch('https://api.authorize.net/xml/v1/request.api',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(25000),
    body:JSON.stringify({[name]:{merchantAuthentication:{name:login,transactionKey:key},...body}}),
  });
  if(!response.ok)throw new Error('Payment service unavailable');
  return JSON.parse((await response.text()).replace(/^\uFEFF/,'')) as GatewayResult;
}
export function transactionRequest(order:Order,opaqueData:{dataDescriptor:string;dataValue:string}) {
  const address=(a:Order['billTo'])=>({firstName:a.firstName,lastName:a.lastName,address:a.address,city:a.city,state:a.state,zip:a.zip,country:a.country});
  return {transactionType:'authCaptureTransaction',amount:money(order.totals.total),currencyCode:'USD',payment:{opaqueData},
    order:{invoiceNumber:order.reference,description:'ZORVAN TRADING order'},
    lineItems:{lineItem:order.lines.map((line,i)=>({itemId:String(i+1),name:line.name.slice(0,31),description:line.productId.slice(0,255),quantity:line.quantity,unitPrice:money(line.unitPrice),taxable:false}))},
    tax:{amount:'0.00',name:'Tax'},shipping:{amount:money(order.totals.shipping),name:'Standard shipping'},
    customer:{email:order.email},billTo:address(order.billTo),shipTo:address(order.shipTo),
    transactionSettings:{setting:[{settingName:'duplicateWindow',settingValue:'120'}]},
  };
}
