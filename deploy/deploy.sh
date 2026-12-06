#!/bin/sh
# Publish the portfolio on the VPS: build, upload dist/ to /var/www/ps5, (re)install the Caddy site block, reload.
# Usage: sh deploy/deploy.sh            (host from ~/.ssh/config, default `mmc`; override with DEPLOY_HOST=...)
# The Caddy block lives between markers in /etc/caddy/Caddyfile: only that block is replaced, the rest is kept.
# The Caddyfile is backed up first, the new one is validated, and the backup is restored if validation fails.
set -eu
cd "$(dirname "$0")/.."
HOST=${DEPLOY_HOST:-mmc}
DIR=/var/www/ps5
NODE=${NODE:-node}

echo "== build"
"$NODE" node_modules/astro/bin/astro.mjs build >/dev/null
CSP=$(sed -n 's/.*Content-Security-Policy "\([^"]*\)".*/\1/p' dist/.htaccess | head -1)
[ -n "$CSP" ] || { echo "No CSP found in dist/.htaccess"; exit 1; }
BLOCK=$(mktemp)
sed "s|__CSP__|$CSP|" deploy/Caddyfile.ps5 > "$BLOCK"

echo "== upload to $HOST:$DIR"
ssh "$HOST" "sudo mkdir -p $DIR && sudo chown \$(whoami): $DIR"
rsync -az --delete --exclude '.htaccess' --exclude '.DS_Store' --exclude '/telechargements/' dist/ "$HOST:$DIR/"
# The wallpaper downloads (hundreds of MB, kept out of the repo): only the archives the built pages link to, taken from
# DOWNLOADS (default: the « telechargements » folder next to the project). --delete above never touches them.
DOWNLOADS=${DOWNLOADS:-../telechargements}
LIST=$(mktemp)
grep -rhoE '/telechargements/[A-Za-z0-9._-]+' dist | sed 's#^/telechargements/##' | sort -u > "$LIST"
if [ -s "$LIST" ]; then
  while read -r f; do [ -f "$DOWNLOADS/$f" ] || { echo "Missing download: $DOWNLOADS/$f"; exit 1; }; done < "$LIST"
  echo "== downloads: $(tr '\n' ' ' < "$LIST")"
  ssh "$HOST" "mkdir -p $DIR/telechargements"
  rsync -az --files-from="$LIST" "$DOWNLOADS/" "$HOST:$DIR/telechargements/"
fi
rm -f "$LIST"
scp -q "$BLOCK" "$HOST:/tmp/ps5.caddy"
rm -f "$BLOCK"

echo "== caddy"
ssh "$HOST" 'set -eu
F=/etc/caddy/Caddyfile
BAK=/etc/caddy/Caddyfile.bak-$(date +%Y%m%d-%H%M%S)-ps5
sudo cp -p "$F" "$BAK"
# Drop the previous ps5 block (between the markers), then append the new one.
sudo awk "/^# >>> ps5 portfolio/{skip=1} !skip{print} /^# <<< ps5 portfolio/{skip=0}" "$BAK" | sudo tee "$F.new" >/dev/null
printf "\n" | sudo tee -a "$F.new" >/dev/null
sudo tee -a "$F.new" < /tmp/ps5.caddy >/dev/null
if sudo caddy validate --config "$F.new" --adapter caddyfile >/tmp/ps5-validate.log 2>&1; then
  sudo mv "$F.new" "$F"
  sudo systemctl reload caddy
  echo "Caddy reloaded (backup: $BAK)"
else
  sudo rm -f "$F.new"
  echo "Caddy config invalid, nothing changed:"; tail -5 /tmp/ps5-validate.log; exit 1
fi
rm -f /tmp/ps5.caddy'
echo "== done: https://mohamedmelekchtourou.com (www and ps5 redirect to it; each name gets its certificate once its DNS points to the VPS)"
