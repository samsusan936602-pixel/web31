import { NextRequest } from 'next/server';
import { session, json, failure, rate } from '@/server/payments/http';
import { owned, publicOrder } from '@/server/payments/service';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  try {rate(request,'status',180);return json(publicOrder(owned((await params).id,session(request))));}
  catch(e){return failure(e);}
}
