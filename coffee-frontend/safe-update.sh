#!/bin/bash
set -e
cd /var/www/html
if [ -d coffee-frontend ]; then
  sudo mv coffee-frontend coffee-frontend-backup-$(date +%Y%m%d-%H%M%S)
fi
sudo unzip -o /home/phally/coffee-frontend-working.zip -d /var/www/html/
sudo mv /var/www/html/coffee-frontend-working /var/www/html/coffee-frontend
sudo chown -R www-data:www-data /var/www/html/coffee-frontend
sudo chmod -R 755 /var/www/html/coffee-frontend
echo "Done. Open: http://192.168.243.1/coffee-frontend/"
