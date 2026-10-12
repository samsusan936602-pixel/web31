"""Run only on the server. Never prints credentials, raw transaction data or signatures."""
import base64
import json
import pathlib
import sys
import urllib.request

env = dict(line.strip().split('=', 1) for line in pathlib.Path('/etc/zorvantrading/payment.env').read_text().splitlines() if '=' in line)
auth = base64.b64encode((env['AUTHORIZENET_API_LOGIN_ID'] + ':' + env['AUTHORIZENET_TRANSACTION_KEY']).encode()).decode()
url = 'https://zorvantrading.com/api/payments/webhook'
events = ['net.authorize.payment.authcapture.created', 'net.authorize.payment.void.created', 'net.authorize.payment.refund.created', 'net.authorize.payment.fraud.held', 'net.authorize.payment.fraud.approved', 'net.authorize.payment.fraud.declined']

def call(path, method='GET', body=None):
    req = urllib.request.Request('https://api.authorize.net/rest/v1/' + path, method=method,
        headers={'Authorization': 'Basic ' + auth, 'Content-Type': 'application/json'},
        data=json.dumps(body).encode() if body is not None else (b'' if method == 'POST' else None))
    with urllib.request.urlopen(req, timeout=30) as res:
        raw = res.read()
        return json.loads(raw) if raw else {}

action = sys.argv[1]
hooks = call('webhooks')
matches = [h for h in hooks if h.get('url') == url]
if action == 'create':
    if matches:
        hook = matches[0]
    else:
        hook = call('webhooks', 'POST', {'name': 'ZORVAN order payment events', 'url': url, 'status': 'inactive', 'eventTypes': events})
    pathlib.Path('/etc/zorvantrading/webhook-id').write_text(hook['webhookId'])
    print(json.dumps({'webhookId': hook['webhookId'], 'status': hook.get('status'), 'url': url}))
elif action == 'ping':
    if len(matches) != 1 or matches[0].get('status') != 'inactive':
        raise SystemExit('Expected exactly one inactive site webhook')
    result = call('webhooks/' + matches[0]['webhookId'] + '/pings', 'POST')
    print(json.dumps({'pingResult': result}))
elif action == 'activate':
    if len(matches) != 1:
        raise SystemExit('Expected exactly one site webhook')
    hook = call('webhooks/' + matches[0]['webhookId'], 'PUT', {'status': 'active', 'eventTypes': events})
    print(json.dumps({'webhookId': hook.get('webhookId'), 'status': hook.get('status'), 'url': hook.get('url'), 'eventTypes': hook.get('eventTypes')}))
elif action == 'status':
    print(json.dumps([{'id': h['webhookId'], 'status': h['status'], 'url': h['url'], 'events': h['eventTypes']} for h in matches]))
else:
    raise SystemExit('Unknown action')
