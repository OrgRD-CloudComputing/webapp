#!/bin/bash
set -e

echo "=============================="
echo "📦 [INSTALL] Starting dependency installation..."
echo "=============================="

# ------------------------------------------
# 1. System update & essential packages
# ------------------------------------------
echo "👉 Updating packages..."
sudo apt update -y
sudo apt install -y ca-certificates curl gnupg lsb-release unzip

# ------------------------------------------
# 2. Install Node.js 20 LTS
# ------------------------------------------
echo "👉 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# ------------------------------------------
# 3. Install PostgreSQL
# ------------------------------------------
echo "👉 Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

# ------------------------------------------
# 4. Create non-login system user
# ------------------------------------------
if ! id -u csye6225 >/dev/null 2>&1; then
  echo "👉 Creating system user 'csye6225'..."
  sudo groupadd csye6225
  sudo useradd -r -g csye6225 -s /usr/sbin/nologin csye6225
else
  echo "ℹ️ User 'csye6225' already exists"
fi

# ------------------------------------------
# 5. Start PostgreSQL service
# ------------------------------------------
echo "👉 Enabling and starting PostgreSQL service..."
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql --no-pager || true

# ------------------------------------------
# 6. DEBUG SECTION — just prints values (does not set)
# ------------------------------------------
# These values come from Packer `environment_vars` in template.pkr.hcl
echo "=============================="
echo "[DB CONFIG - DEBUG] Injected environment variables:"
echo "DB_USER:      '${DB_USER}'"
echo "DB_PASSWORD:  '${DB_PASSWORD}'"
echo "DB_NAME:      '${DB_NAME}'"
echo "=============================="

echo "Full DB_* environment dump:"
env | grep DB_ || true
echo "=============================="

# ------------------------------------------
# 7. ACTUAL DB CONFIG IMPLEMENTATION
# ------------------------------------------
if [ -z "$DB_USER" ] || [ -z "$DB_PASSWORD" ] || [ -z "$DB_NAME" ]; then
  echo "ERROR: One or more DB variables are missing. Aborting DB setup."
  exit 1
fi

echo "Creating PostgreSQL role and database..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};"

echo "[DB CONFIG] PostgreSQL configuration completed successfully"
