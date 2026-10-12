import { after } from 'next/server';
import { receiveWebhook, processInbox } from '@/server/payments/service';
import { readBody, json, failure } from '@/server/payments/http';
export const runtime='nodejs';
export async function POST(request:Request) {
  try {
    const code=receiveWebhook(await readBody(request,65536),request.headers.get('x-anet-signature'));
    if(code===200)after(async()=>{try{await processInbox();}catch{/* Durable timer retries. */}});
    return json({received:code===200},code);
  }catch(e){return failure(e);}
}
