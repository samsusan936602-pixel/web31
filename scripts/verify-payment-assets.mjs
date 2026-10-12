import fs from 'node:fs';
import crypto from 'node:crypto';
const inventory=JSON.parse(fs.readFileSync(new URL('../deploy/payment-asset-inventory.json',import.meta.url),'utf8'));
let changed=false;
for(const asset of inventory.assets) {
  const url=new URL(asset.url);
  if(url.protocol!=='https:'||url.hostname!=='js.authorize.net')throw new Error('Unapproved payment script origin');
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error(`Asset unavailable: ${asset.id}`);
  const hash=crypto.createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
  if(hash!==asset.sha256){changed=true;console.error(`${asset.id}: changed — review provider changes before updating the approved inventory.`);}
  else console.log(`${asset.id}: matches reviewed SHA-256 baseline.`);
}
if(changed)process.exitCode=1;
