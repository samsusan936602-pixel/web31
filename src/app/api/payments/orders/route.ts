import { NextRequest } from 'next/server';
import { session, json, failure, requireOrigin, input, enabled, rate } from '@/server/payments/http';
import { createOrder, publicOrder } from '@/server/payments/service';
export const runtime='nodejs';
export async function POST(request:NextRequest) {
  try {requireOrigin(request);enabled();rate(request,'quote',20);return json(publicOrder(createOrder(await input(request),session(request))));}
  catch(e){return failure(e);}
}
