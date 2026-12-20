#!/bin/bash
# Test copy of Neptune Breaks on an existing server that already runs other apps with pm2 + nginx.
# Leaves the other apps alone: own MongoDB (port 27021, small cache), own pm2 app, own port (8095).
# Stripe in test mode, sign-in codes shown on screen. Run as root. Run again to update to the latest code.
set -eux
APP=/opt/neptune-breaks; BRANCH=${BRANCH:-build/phase-5}; PORT=${PORT:-8095}
IP=$(curl -s http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)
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
printf 'MONGODB_URI=mongodb://127.0.0.1:27021\nMONGODB_DB=neptune\nPORT=%s\nPUBLIC_URL=http://%s:%s\nSHOW_TEST_CODES=1\n' $PORT $IP $PORT > .env
npm ci --no-audit --no-fund
npm run build
[ -f /var/lib/neptune/seeded ] || { npm run seed && touch /var/lib/neptune/seeded; }
pm2 delete neptune-breaks 2>/dev/null || true
pm2 start npm --name neptune-breaks -- start && pm2 save
ufw allow $PORT/tcp comment 'Neptune Breaks test'
echo "NEPTUNE READY: http://$IP:$PORT"
