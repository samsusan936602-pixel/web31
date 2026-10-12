"""Non-financial smoke checks only. This script never sends card data or charges."""
import hashlib, hmac, json, pathlib, urllib.request, urllib.error, sys

v = dict(line.strip().split('=',1) for line in pathlib.Path('/etc/zorvantrading/payment.env').read_text().splitlines() if '=' in line)
base='http://127.0.0.1:3231' if '--local' in sys.argv else 'https://zorvantrading.com'
def request(path, body=None, headers=None):
    req=urllib.request.Request(base+path,data=body,headers={'User-Agent':'ZorvanDeploymentCheck/1.0',**(headers or {})})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:return r.status,r.read(),dict(r.headers)
    except urllib.error.HTTPError as e:return e.code,e.read(),dict(e.headers)

for path in ['/checkout','/api/health','/api/stripe/webhook','/api/orders']:
    code,_,headers=request(path)
    print(json.dumps({'path':path,'httpStatus':code,'cspPresent':'Content-Security-Policy' in headers or 'content-security-policy' in headers}))
raw=b'{"eventType":"deployment.healthcheck"}'
signature='sha512='+hmac.new(v['AUTHORIZENET_WEBHOOK_SIGNATURE_KEY'].encode(),raw,hashlib.sha512).hexdigest()
for label,sig in [('valid',signature),('invalid','sha512='+'0'*128)]:
    code,_,_=request('/api/payments/webhook',raw,{'Content-Type':'application/json','X-ANET-Signature':sig})
    print(json.dumps({'webhookSignature':label,'httpStatus':code}))
