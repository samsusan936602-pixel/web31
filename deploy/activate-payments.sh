#!/bin/bash
set -euo pipefail
release=${1:?release required}
expected=${2:?SHA256 required}
[[ "$release" =~ ^payments-[0-9]{8}-[0-9]{6}$ ]] || exit 1
[[ "$expected" =~ ^[a-f0-9]{64}$ ]] || exit 1
archive=/var/backups/zorvantrading.com/$release.tar.gz
echo "$expected  $archive" | sha256sum --check -
destination=/opt/zorvantrading/releases/$release
test ! -e "$destination"
mkdir -p "$destination"
tar -xzf "$archive" -C "$destination" --no-same-owner
test -s "$destination/server.js"
if test ! -d "$destination/node_modules"; then
  test -d /opt/zorvantrading/current/node_modules
  # A delta is only valid for the same dependency manifest.
  cmp "$destination/package.json" /opt/zorvantrading/current/package.json
  cp -a /opt/zorvantrading/current/node_modules "$destination/node_modules"
fi
if test ! -d "$destination/public"; then
  test -d /opt/zorvantrading/current/public
  cp -a /opt/zorvantrading/current/public "$destination/public"
fi
if test -d /opt/zorvantrading/current/.next/static; then
  cp -an /opt/zorvantrading/current/.next/static/. "$destination/.next/static/"
fi
cp -an /var/www/zorvantrading.com/current/_next/static/. "$destination/.next/static/"
chmod -R u=rwX,go=rX "$destination"
if test -L /opt/zorvantrading/current; then readlink /opt/zorvantrading/current > "/var/backups/zorvantrading.com/$release.previous"; fi
ln -s "$destination" /opt/zorvantrading/current.next
mv -Tf /opt/zorvantrading/current.next /opt/zorvantrading/current
systemctl daemon-reload
systemctl restart zorvantrading
for attempt in $(seq 1 15); do
  if curl --fail --silent http://127.0.0.1:3231/api/health; then echo; exit 0; fi
  sleep 1
done
echo 'Health check failed. Public Nginx switch must not proceed.' >&2
exit 1
