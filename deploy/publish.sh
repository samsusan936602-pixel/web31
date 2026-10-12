#!/usr/bin/env bash
set -euo pipefail
release=${1:?Usage: publish.sh RELEASE_ID}
[[ "$release" =~ ^[0-9]{8}-[0-9]{6}$ ]] || { echo 'Invalid release ID' >&2; exit 1; }
site=/var/www/zorvantrading.com
archive=/var/backups/zorvantrading.com/$release.tar.gz
destination=$site/releases/$release
test -f "$archive"
test ! -e "$destination"
mkdir -p "$destination"
tar -xzf "$archive" -C "$destination" --no-same-owner
test -s "$destination/index.html"
test -s "$destination/robots.txt"
test -s "$destination/sitemap.xml"
# Keep old hashed chunks reachable for shoppers with an already-open page.
if [ -d "$site/current/_next/static" ]; then
  cp -an "$site/current/_next/static/." "$destination/_next/static/"
fi
chmod -R u=rwX,go=rX "$destination"
if [ -L "$site/current" ]; then
  readlink "$site/current" > "/var/backups/zorvantrading.com/$release.previous"
fi
ln -s "$destination" "$site/current.next"
mv -Tf "$site/current.next" "$site/current"
echo "Published $destination"
