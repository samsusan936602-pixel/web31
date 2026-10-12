#!/bin/bash
set -euo pipefail
stamp=$(date -u +%Y%m%d-%H%M%S)
backup=/var/backups/zorvantrading.com/asv-$stamp
install -d -m 700 "$backup"
tar --exclude='*.key' --exclude='*.pem' -czf "$backup/nginx-config.tar.gz" -C / etc/nginx
cp -a /etc/yum.repos.d "$backup/yum.repos.d"
cp -a /usr/sbin/nginx "$backup/nginx-previous-binary"
rpm -qa | sort > "$backup/packages-before.txt"
nginx -V > "$backup/nginx-build-before.txt" 2>&1
ss -lntp > "$backup/listeners-before.txt"
printf '%s\n' "$backup" > /var/backups/zorvantrading.com/asv-current-backup-path
chmod 600 "$backup"/*.txt "$backup"/*.tar.gz
printf 'Backup directory: %s\n' "$backup"
