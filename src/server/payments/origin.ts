/** Exact configured aliases only; an alias cannot borrow another host's Origin. */
export function allowedCheckoutOrigin(origin:string|null,host:string|null,canonical:string,additional?:string) {
  if(!origin||!host)return false;
  try {
    const allowed=[new URL(canonical).origin];
    if(additional){const alias=new URL(additional);if(alias.protocol==='https:'&&!alias.username&&!alias.password)allowed.push(alias.origin);}
    return allowed.includes(origin)&&new URL(origin).host.toLowerCase()===host.toLowerCase();
  }catch{return false;}
}
