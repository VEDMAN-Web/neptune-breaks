#!/bin/bash
# Test server on one DigitalOcean droplet (Ubuntu): MongoDB + the site in Docker, demo data seeded,
# Stripe in test mode, sign-in codes shown on screen. Run as root, or as the droplet's user-data:
#   curl -fsSL https://raw.githubusercontent.com/VEDMAN-Web/neptune-breaks/build/phase-5/deploy/droplet.sh | bash
# Run it again to update to the latest code (demo data is kept; add RESEED=1 to reset it).
set -eux
exec >> /var/log/neptune-setup.log 2>&1
BRANCH=${BRANCH:-build/phase-5}
[ -f /swapfile ] || { fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; }
command -v docker || { apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io git; }
IP=$(curl -s http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)
FIRST=0
if [ ! -d /opt/neptune ]; then git clone -b "$BRANCH" https://github.com/VEDMAN-Web/neptune-breaks /opt/neptune; FIRST=1; fi
cd /opt/neptune && git fetch origin "$BRANCH" && git reset --hard "origin/$BRANCH"
docker network inspect nb >/dev/null 2>&1 || docker network create nb
docker ps -a --format '{{.Names}}' | grep -qx mongo || docker run -d --name mongo --network nb --restart unless-stopped -v /opt/mongo:/data/db mongo:8
docker build --target build -t nb-build .
docker build -t nb .
DB="-e MONGODB_URI=mongodb://mongo:27017 -e MONGODB_DB=neptune"
if [ "$FIRST" = 1 ] || [ "${RESEED:-0}" = 1 ]; then sleep 5; docker run --rm --network nb $DB nb-build npx tsx scripts/seed.ts; fi
docker rm -f app 2>/dev/null || true
docker run -d --name app --network nb --restart unless-stopped -p 80:8080 -v /opt/uploads:/app/data/uploads \
  $DB -e PUBLIC_URL="http://$IP" -e SHOW_TEST_CODES=1 nb
echo "Neptune Breaks is up at http://$IP"
