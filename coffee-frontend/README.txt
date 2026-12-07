Coffee Frontend Working Version

API Base:
http://192.168.243.1:3000/api

Fixed:
- Added missing Payment Status field.
- Payments page shows Pending and Paid.
- Mark Paid creates payment and makes table available again.
- Dashboard Existing Table shows free tables only.
- Receipt prints in a separate small receipt window.
- New Table manual fields are removed from Dashboard.

Install:
cd /var/www/html
sudo mv coffee-frontend coffee-frontend-backup-$(date +%Y%m%d-%H%M%S)
sudo unzip -o /home/phally/coffee-frontend-working.zip -d /var/www/html/
sudo mv /var/www/html/coffee-frontend-working /var/www/html/coffee-frontend
sudo chown -R www-data:www-data /var/www/html/coffee-frontend
sudo chmod -R 755 /var/www/html/coffee-frontend
