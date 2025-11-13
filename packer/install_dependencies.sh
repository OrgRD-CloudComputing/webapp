#!/bin/bash
set -e

echo "=============================="
echo "[INSTALL] Starting dependency installation..."
echo "=============================="

# ------------------------------------------
# 1. System update & essential packages
# ------------------------------------------
echo "Updating packages..."
sudo apt update -y
sudo apt install -y ca-certificates curl gnupg lsb-release unzip

# ------------------------------------------
# 1.5 Install AWS CLI v2   
# ------------------------------------------
echo "Installing AWS CLI v2..."
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
aws --version

# ------------------------------------------
# 2. Install Node.js 20 LTS
# ------------------------------------------
echo "Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# ------------------------------------------
# 3. Install PostgreSQL
# ------------------------------------------
echo "Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

# ------------------------------------------
# 4. Reconfigure PostgreSQL to run on port 5433
# ------------------------------------------
PG_VERSION=$(pg_lsclusters | awk 'NR==2 {print $1}')
PG_CONF="/etc/postgresql/${PG_VERSION}/main/postgresql.conf"

if [ -f "$PG_CONF" ]; then
  echo "Changing PostgreSQL port to 5433 in $PG_CONF ..."
  sudo sed -i 's/^#\?port = .*/port = 5433/' "$PG_CONF"
  sudo systemctl restart postgresql@${PG_VERSION}-main
fi

# ------------------------------------------
# 5. Create non-login system user for the app
# ------------------------------------------
if ! id -u csye6225 >/dev/null 2>&1; then
  echo "Creating system user 'csye6225'..."
  sudo groupadd csye6225
  sudo useradd -r -g csye6225 -s /usr/sbin/nologin csye6225
else
  echo "ℹ️ User 'csye6225' already exists"
fi

# ------------------------------------------
# 6. Enable and start PostgreSQL service
# ------------------------------------------
echo "Enabling and starting PostgreSQL service..."
sudo systemctl enable postgresql
sudo systemctl start postgresql

# ------------------------------------------
# 7. DB setup using Packer env vars
# ------------------------------------------
echo "=============================="
echo "[DB CONFIG - DEBUG] Injected environment variables:"
echo "DB_USER:      '${DB_USER}'"
echo "DB_PASSWORD:  '${DB_PASSWORD}'"
echo "DB_NAME:      '${DB_NAME}'"
echo "=============================="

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

# ------------------------------------------
# 8. Remove Git to comply with assignment
# ------------------------------------------
if command -v git >/dev/null 2>&1; then
  echo "Removing Git from the AMI..."
  sudo apt-get remove -y git
  sudo apt-get autoremove -y
fi

echo "=============================="
echo "[INSTALL] Dependency installation complete!"
echo "=============================="
