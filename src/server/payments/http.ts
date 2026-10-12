import { NextRequest, NextResponse } from 'next/server';
import { InputError } from './core.ts';
import { hash, limit, randomId } from './store.ts';
import { allowedCheckoutOrigin } from './origin.ts';
export const COOKIE='zorvan-checkout';
export function json(body:unknown,status=200) {return NextResponse.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
export function session(request:NextRequest,create=false) {
  const cookie=request.cookies.get(COOKIE)?.value;
  if(cookie&&/^[a-f0-9]{32}$/.test(cookie))return cookie;
  if(create)return randomId();
  throw new InputError('Your checkout session expired. Please start again.');
}
export function requireOrigin(request:NextRequest) {
  const expected=process.env.NEXT_PUBLIC_SITE_URL||'https://zorvantrading.com';
  if(!allowedCheckoutOrigin(request.headers.get('origin'),request.headers.get('host'),expected,process.env.CHECKOUT_ADDITIONAL_ORIGIN))throw new InputError('Please use the checkout page on our website.');
  if(!request.headers.get('content-type')?.startsWith('application/json'))throw new InputError('Invalid request format.');
}
export function enabled() {
  if(process.env.PAYMENTS_ENABLED!=='true')throw new InputError('Online payments are temporarily unavailable. Please contact support.');
}
export async function readBody(request:Request,max=16384) {
  if(Number(request.headers.get('content-length')||0)>max)throw new InputError('Request is too large.');
  const reader=request.body?.getReader();if(!reader)throw new InputError('Request is empty.');
  const chunks:Uint8Array[]=[];let total=0;
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw new InputError('Request is too large.');}chunks.push(value);}
  return Buffer.concat(chunks);
}
export async function input(request:Request) {try{return JSON.parse((await readBody(request)).toString('utf8'));}catch(e){if(e instanceof InputError)throw e;throw new InputError('Please check the information entered.');}}
export function rate(request:NextRequest,kind:string,max=20) {
  // Nginx overwrites X-Real-IP; this service listens on loopback only.
  const ip=request.headers.get('x-real-ip')||'local';
  if(!limit(`${kind}:${hash(ip)}`,max,600000))throw new InputError('Too many requests. Please wait before trying again.');
}
export function failure(error:unknown) {return json({message:error instanceof InputError?error.message:'We could not complete this request. Please try again or contact support.'},error instanceof InputError?400:503);}
