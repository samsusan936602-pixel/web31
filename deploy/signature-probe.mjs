// Temporary diagnostic: memory-only request body; logs boolean comparisons, never data or keys.
import http from 'node:http';
import {createHmac,timingSafeEqual} from 'node:crypto';
const key=process.env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY||'';
http.createServer((request,response)=>{
  const chunks=[];let size=0;
  request.on('data',chunk=>{size+=chunk.length;if(size>65536)request.destroy();else chunks.push(chunk);});
  request.on('end',()=>{
    const raw=Buffer.concat(chunks),signature=String(request.headers['x-anet-signature']||'');
    const match=keyBytes=>{
      if(!/^sha512=[a-f0-9]{128}$/i.test(signature))return false;
      return timingSafeEqual(createHmac('sha512',keyBytes).update(raw).digest(),Buffer.from(signature.slice(7),'hex'));
    };
    console.log(JSON.stringify({bytes:raw.length,signatureFormat:/^sha512=[a-f0-9]{128}$/i.test(signature),hexBytesMatch:match(Buffer.from(key,'hex')),literalKeyMatch:match(Buffer.from(key,'utf8'))}));
    response.writeHead(200,{'Content-Type':'application/json'});response.end('{"diagnostic":true}');
  });
}).listen(3233,'127.0.0.1');
