#!/bin/bash
set -e

echo "---- Installing dependencies ----"

# Update packages and install essentials
sudo apt update -y
sudo apt install -y ca-certificates curl gnupg lsb-release unzip

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL locally
sudo apt install -y postgresql postgresql-contrib

# Create non-login user for the application
if ! id -u csye6225 >/dev/null 2>&1; then
  sudo groupadd csye6225
  sudo useradd -r -g csye6225 -s /usr/sbin/nologin csye6225
fi

# Enable and start PostgreSQL
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Read DB credentials from environment (injected by GitHub Actions)
DB_USER="${POSTGRES_USER}"
DB_PASSWORD="${POSTGRES_PASSWORD}"
DB_NAME="${POSTGRES_DB}"

echo "---- Configuring PostgreSQL ----"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};"
