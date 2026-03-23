# 🐧 Linux Setup Guide — Spotify Analytics

Tested on **CentOS 7/8**, **Ubuntu 20.04/22.04**, **Debian 11/12**.

---

## Prerequisites

- A Linux server or local machine
- Root or sudo access
- A Spotify Developer account → [developer.spotify.com](https://developer.spotify.com/dashboard)

---

## Step 1: Install Dependencies

### Ubuntu / Debian

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git unzip software-properties-common
```

### CentOS / RHEL

```bash
sudo yum update -y
sudo yum install -y epel-release curl wget git unzip
```

---

## Step 2: Install PHP 8.3

### Ubuntu / Debian

```bash
sudo add-apt-repository ppa:ondrej/php -y
sudo apt update
sudo apt install -y php8.3 php8.3-cli php8.3-common \
    php8.3-openssl php8.3-pdo php8.3-pgsql \
    php8.3-mbstring php8.3-xml php8.3-curl
```

### CentOS / RHEL

```bash
sudo yum install -y https://rpms.remirepo.net/enterprise/remi-release-8.rpm
sudo yum install -y yum-utils
sudo yum-config-manager --enable remi-php83
sudo yum install -y php php-cli php-common \
    php-openssl php-pdo php-pgsql \
    php-mbstring php-xml php-curl
```

### Verify PHP

```bash
php -v
php -r "echo extension_loaded('openssl') ? 'openssl OK' : 'openssl FAIL';"
php -r "echo extension_loaded('pdo_pgsql') ? 'pgsql OK' : 'pgsql FAIL';"
```

---

## Step 3: Install PostgreSQL 16

### Ubuntu / Debian

```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable postgresql
sudo systemctl start postgresql
```

### CentOS / RHEL

```bash
sudo yum install -y https://download.postgresql.org/pub/repos/yum/reporpms/EL-8-x86_64/pgdg-redhat-repo-latest.noarch.rpm
sudo yum install -y postgresql16-server postgresql16
sudo /usr/pgsql-16/bin/postgresql-16-setup initdb
sudo systemctl enable postgresql-16
sudo systemctl start postgresql-16
```

### Configure PostgreSQL

```bash
# Set postgres password
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'your_db_password';"

# Create database
sudo -u postgres psql -c "CREATE DATABASE spotify_analytics;"

# Enable password authentication (CentOS only)
sudo nano /var/lib/pgsql/16/data/pg_hba.conf
# Change 'peer' and 'ident' to 'md5' for local connections
sudo systemctl restart postgresql-16
```

---

## Step 4: Install Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -   # Ubuntu/Debian
# OR
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -   # CentOS/RHEL

sudo apt install -y nodejs   # Ubuntu/Debian
# OR
sudo yum install -y nodejs   # CentOS/RHEL
```

### Verify Node

```bash
node -v
npm -v
```

---

## Step 5: Clone the Repository

```bash
cd /var/www
sudo git clone https://github.com/Fantosh/spotify-analytics.git
sudo chown -R $USER:$USER /var/www/spotify-analytics
cd /var/www/spotify-analytics
```

---

## Step 6: Setup Backend

```bash
cd /var/www/spotify-analytics/backend
```

### Create .env file

```bash
cp .env.example .env
nano .env
```

Fill in your values:

```env
SPOTIFY_CLIENT_ID=your_spotify_client_id_here
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret_here
SPOTIFY_REDIRECT_URI=http://your-server-ip:8000/api/auth/spotify_callback

DB_HOST=localhost
DB_PORT=5432
DB_NAME=spotify_analytics
DB_USER=postgres
DB_PASS=your_db_password

APP_ENV=development
FRONTEND_URL=http://your-server-ip:5173
```

### Apply Database Schema

```bash
PGPASSWORD=your_db_password psql -U postgres -d spotify_analytics -f schema.sql
```

You should see a list of `CREATE TABLE` statements — that means it worked.

---

## Step 7: Setup Frontend

```bash
cd /var/www/spotify-analytics/frontend
cp .env.example .env
nano .env
```

Set your backend URL:

```env
VITE_API_URL=http://your-server-ip:8000
```

Install dependencies and build:

```bash
npm install
npm run build
```

---

## Step 8: Run the App

### Terminal 1 — Start Backend

```bash
cd /var/www/spotify-analytics/backend
php -S 0.0.0.0:8000 router.php
```

### Terminal 2 — Start Frontend

```bash
cd /var/www/spotify-analytics/frontend
npm run preview -- --host 0.0.0.0 --port 5173
```

### Open in Browser

```
http://your-server-ip:5173
```

---

## Step 9: Open Firewall Ports

### Ubuntu (UFW)

```bash
sudo ufw allow 8000/tcp
sudo ufw allow 5173/tcp
sudo ufw reload
```

### CentOS (firewalld)

```bash
sudo firewall-cmd --permanent --add-port=8000/tcp
sudo firewall-cmd --permanent --add-port=5173/tcp
sudo firewall-cmd --reload
```

---

## Step 10: Update Spotify Dashboard

Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard):

1. Open your app → **Settings**
2. Add to **Redirect URIs**:
   ```
   http://your-server-ip:8000/api/auth/spotify_callback
   ```
3. Click **Save**

---

## Running as a Service (Optional)

To keep the backend running after closing the terminal, create a systemd service:

```bash
sudo nano /etc/systemd/system/spotify-analytics-backend.service
```

Paste:

```ini
[Unit]
Description=Spotify Analytics PHP Backend
After=network.target postgresql-16.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/spotify-analytics/backend
ExecStart=/usr/bin/php -S 0.0.0.0:8000 router.php
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable spotify-analytics-backend
sudo systemctl start spotify-analytics-backend
sudo systemctl status spotify-analytics-backend
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `openssl FAIL` | `sudo apt install php8.3-openssl` or check `php.ini` |
| `pgsql FAIL` | `sudo apt install php8.3-pgsql php8.3-pdo-pgsql` |
| DB connection refused | Check PostgreSQL is running: `sudo systemctl status postgresql` |
| Port already in use | `sudo lsof -i :8000` then kill the process |
| Spotify redirect error | Make sure redirect URI in Spotify Dashboard matches exactly |
| `.env` not loading | Check file exists: `ls -la /var/www/spotify-analytics/backend/.env` |

---

## Quick Verification Checklist

```bash
# PHP extensions
php -r "echo extension_loaded('openssl') ? 'openssl OK' : 'openssl FAIL';"
php -r "echo extension_loaded('pdo_pgsql') ? 'pgsql OK' : 'pgsql FAIL';"

# PostgreSQL running
sudo systemctl status postgresql

# Database exists
PGPASSWORD=your_db_password psql -U postgres -d spotify_analytics -c "\dt"

# Backend responding
curl http://localhost:8000/api/auth/debug
```

---

## Project Structure

```
spotify-analytics/
├── backend/
│   ├── api/              # PHP API endpoints
│   ├── config/           # App, DB, Spotify config
│   ├── middleware/       # Auth middleware
│   ├── services/         # Spotify & Uniqueness services
│   ├── .env.example      # Environment template
│   ├── router.php        # URL router
│   └── schema.sql        # Database schema
├── frontend/
│   ├── src/
│   │   ├── app/          # React components
│   │   └── api.js        # API client
│   ├── .env.example      # Frontend env template
│   └── package.json
├── centos-setup.sh       # Automated CentOS setup
└── LINUX_SETUP.md        # This file
```
