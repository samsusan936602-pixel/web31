import { NextRequest, NextResponse } from 'next/server';
export function proxy(request:NextRequest) {
  const nonce=Buffer.from(crypto.randomUUID()).toString('base64');
  const csp=[
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://js.authorize.net${process.env.NODE_ENV==='development'?" 'unsafe-eval'":''}`,
    "connect-src 'self' https://api2.authorize.net https://api.authorize.net https://js.authorize.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:",
    "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "frame-src https://js.authorize.net", "form-action 'none'",
  ].join('; ');
  const headers=new Headers(request.headers);headers.set('x-nonce',nonce);headers.set('Content-Security-Policy',csp);
  const response=NextResponse.next({request:{headers}});response.headers.set('Content-Security-Policy',csp);response.headers.set('Cache-Control','no-store');response.headers.set('Referrer-Policy','no-referrer');
  return response;
}
export const config={matcher:['/checkout/:path*']};
