import { NextRequest } from 'next/server';
import { session, json, failure, requireOrigin, input, enabled, rate } from '@/server/payments/http';
import { submitOrder, publicOrder } from '@/server/payments/service';
export const runtime='nodejs';
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  try {requireOrigin(request);enabled();rate(request,'pay',8);return json(publicOrder(await submitOrder((await params).id,await input(request),session(request))));}
  catch(e){return failure(e);}
}
