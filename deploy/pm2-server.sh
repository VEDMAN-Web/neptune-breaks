#!/bin/bash
# Test copy of Neptune Breaks on an existing server that already runs other apps with pm2 + nginx.
# Leaves the other apps alone: own MongoDB (port 27021, small cache), own pm2 app on 127.0.0.1:8095,
# own nginx site at https://neptunebreaks.<ip-with-dashes>.sslip.io (free certificate from certbot).
# Stripe in test mode, sign-in codes shown on screen. Run as root. Run again to update to the latest code.
set -eux
APP=/opt/neptune-breaks; BRANCH=${BRANCH:-build/phase-6-ui}; PORT=${PORT:-8095}
IP=$(curl -s http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)
DOMAIN=${DOMAIN:-neptunebreaks.${IP//./-}.sslip.io}
[ -d $APP ] || git clone -b $BRANCH https://github.com/VEDMAN-Web/neptune-breaks $APP
cd $APP && git fetch origin $BRANCH && git reset --hard origin/$BRANCH
mkdir -p /var/lib/neptune/db
cat > /etc/systemd/system/neptune-mongo.service <<UNIT
[Unit]
Description=MongoDB for Neptune Breaks (test)
After=network.target
[Service]
ExecStart=/usr/bin/mongod --dbpath /var/lib/neptune/db --port 27021 --bind_ip 127.0.0.1 --wiredTigerCacheSizeGB 0.25 --quiet
Restart=always
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now neptune-mongo
printf 'MONGODB_URI=mongodb://127.0.0.1:27021\nMONGODB_DB=neptune\nPORT=%s\nPUBLIC_URL=https://%s\nSHOW_TEST_CODES=1\nDEMO=1\nSITE_URL=https://%s\n' $PORT $DOMAIN $DOMAIN > .env
npm ci --no-audit --no-fund
# Build beside the running copy, then swap, so visitors never hit a half-built site.
rm -rf .next-build && NEXT_DIST=.next-build npm run build
rm -rf .next-old; [ -d .next ] && mv .next .next-old; mv .next-build .next
[ -f /var/lib/neptune/seeded ] || { npm run seed && touch /var/lib/neptune/seeded; }
if pm2 describe neptune-breaks >/dev/null 2>&1; then pm2 restart neptune-breaks --update-env; else pm2 start npm --name neptune-breaks -- start; fi; pm2 save
ufw delete allow $PORT/tcp 2>/dev/null || true
if [ ! -f /etc/nginx/sites-available/neptune-breaks ]; then
cat > /etc/nginx/sites-available/neptune-breaks <<NG
server {
  listen 80; listen [::]:80;
  server_name $DOMAIN;
  client_max_body_size 20m;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 3600s;
  }
}
NG
ln -sf /etc/nginx/sites-available/neptune-breaks /etc/nginx/sites-enabled/neptune-breaks
nginx -t && systemctl reload nginx
certbot --nginx -d $DOMAIN --non-interactive --redirect
fi
echo "NEPTUNE READY: https://$DOMAIN"
