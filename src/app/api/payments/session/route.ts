import { NextRequest } from 'next/server';
import { COOKIE, session, json, failure, rate } from '@/server/payments/http';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export function GET(request:NextRequest) {
  try {
    rate(request,'session',60);
    const token=session(request,true);
    const response=json({enabled:process.env.PAYMENTS_ENABLED==='true',apiLoginID:process.env.AUTHORIZENET_API_LOGIN_ID,clientKey:process.env.AUTHORIZENET_PUBLIC_CLIENT_KEY});
    response.cookies.set(COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:86400});
    return response;
  }catch(e){return failure(e);}
}
