#!/usr/bin/env bash
# Setup database MySQL + route /php/ untuk SIMAGANG.
# Jalankan sekali sebagai root: sudo bash /var/www/simpkl/setup.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan dengan sudo: sudo bash $0"
  exit 1
fi

ROOT=/var/www/simpkl
DB_NAME=sim_pkl_kemenag
DB_USER=sim_pkl_user
DB_PASS='Prakom123*'

echo "[1/4] Membuat database dan user MySQL..."
mysql <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL

echo "[2/4] Mengimpor skema tabel..."
mysql < "${ROOT}/php_backend/schema.sql"
php "${ROOT}/php_backend/migrate.php"

echo "[3/4] Memasang konfigurasi nginx..."
STAMP=$(date +%Y%m%d%H%M%S)
if [ -f /etc/nginx/sites-available/simagang ]; then
  cp /etc/nginx/sites-available/simagang "/etc/nginx/sites-available/simagang.bak-${STAMP}"
fi
cp "${ROOT}/deploy/nginx-simagang.conf" /etc/nginx/sites-available/simagang
ln -sfn /etc/nginx/sites-available/simagang /etc/nginx/sites-enabled/simagang
nginx -t

echo "[4/4] Mengatur izin file dan reload nginx..."
chown -R prakom:www-data "${ROOT}/php_backend"
find "${ROOT}/php_backend" -type f -name '*.php' -exec chmod 640 {} \;
systemctl reload nginx

echo "Selesai. Buka https://simagang.kemenaglebak.com lalu login sekali;"
echo "data yang sudah ada di browser akan disalin ke MySQL otomatis."
