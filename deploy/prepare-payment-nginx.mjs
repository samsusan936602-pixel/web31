import fs from 'node:fs';
let config=fs.readFileSync(new URL('./nginx.conf',import.meta.url),'utf8');
config="log_format zorvan_webhook '$time_iso8601 $remote_addr $request_method $uri $status';\nlimit_req_zone $binary_remote_addr zone=zorvan_api:10m rate=5r/s;\n"+config;
config=config.replace('root /var/www/zorvantrading.com/current;','root /opt/zorvantrading/current/public;\n    client_max_body_size 64k;\n    include /etc/nginx/zorvan-cloudflare-realip.conf;');
config=config.replace('    error_page 404 /404.html;\n    location = /404.html { internal; }','');
config=config.replace('location /_next/static/ {','location /_next/static/ {\n        alias /opt/zorvantrading/current/.next/static/;').replace('        expires 1y;\n        try_files $uri =404;','        expires 1y;');
config=config.replace(/    location \/ \{\s*expires -1;\s*try_files \$uri \$uri\/ =404;\s*\}/,`    location /api/ {
        limit_req zone=zorvan_api burst=20 nodelay;
        limit_req_status 429;
        access_log off;
        proxy_pass http://127.0.0.1:3231;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 65s;
        proxy_buffering off;
    }
    location / {
        proxy_pass http://127.0.0.1:3231;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 65s;
    }`);
// Webhook bursts must not share the customer rate bucket; its own signature is mandatory.
config=config.replace('    location /api/ {',`    location = /api/payments/webhook {
        access_log /var/log/nginx/zorvan-webhook-access.log zorvan_webhook;
        proxy_pass http://127.0.0.1:3231;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 15s;
    }
    location /api/ {`);
fs.writeFileSync(new URL('./nginx-payments.conf',import.meta.url),config);
