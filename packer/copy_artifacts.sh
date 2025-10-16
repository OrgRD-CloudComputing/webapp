#!/bin/bash
set -e

APP_USER="csye6225"
APP_GROUP="csye6225"
APP_DIR="/opt/csye6225/app"
APP_CACHE="/home/$APP_USER/.npm"

echo "=============================="
echo "[COPY] Copying application artifact"
echo "=============================="

# Ensure app dir exists
sudo mkdir -p $APP_DIR

# Copy built artifact from /tmp/app
if [ -d /tmp/app ]; then
  echo "Copying files from /tmp/app to $APP_DIR..."
  sudo cp -r /tmp/app/* $APP_DIR/
else
  echo "No /tmp/app found — skipping artifact copy."
fi

# Fix ownership for app directory
sudo chown -R $APP_USER:$APP_GROUP /opt/csye6225

# --- FIX 1: Ensure /home/csye6225 exists with correct permissions ---
if [ ! -d "/home/$APP_USER" ]; then
  echo "Creating /home/$APP_USER..."
  sudo mkdir -p /home/$APP_USER
  sudo chown $APP_USER:$APP_GROUP /home/$APP_USER
  sudo chmod 755 /home/$APP_USER
fi

# --- FIX 2: Clean up any node_modules copied with artifact ---
if [ -d "$APP_DIR/node_modules" ]; then
  echo "Removing existing node_modules before fresh install..."
  sudo rm -rf "$APP_DIR/node_modules"
fi

# Create npm cache directory (optional but avoids writing to /home)
sudo mkdir -p $APP_CACHE
sudo chown -R $APP_USER:$APP_GROUP $APP_CACHE

# Install production dependencies
if [ -f "$APP_DIR/package.json" ]; then
  echo "Installing production npm dependencies..."
  cd $APP_DIR
  sudo -u $APP_USER npm ci --omit=dev --cache $APP_CACHE
fi

# Create .env file with database variables
ENV_FILE="$APP_DIR/.env"
echo "Creating .env file at $ENV_FILE ..."
cat <<EOF | sudo tee $ENV_FILE > /dev/null
POSTGRES_USER=${DB_USER}
POSTGRES_PASSWORD=${DB_PASSWORD}
POSTGRES_DB=${DB_NAME}
DB_HOST=localhost
DB_PORT=5433
PORT=8080
LOG_LEVEL=info
TZ=UTC
PGTZ=UTC
EOF

# Secure env file
sudo chown $APP_USER:$APP_GROUP $ENV_FILE
sudo chmod 600 $ENV_FILE

# ------------------------------------------
# Run Sequelize migrations
# ------------------------------------------
echo "=============================="
echo "[MIGRATIONS] Running Sequelize migrations..."
echo "=============================="
cd $APP_DIR
sudo -u $APP_USER npx sequelize-cli db:migrate
echo "[MIGRATIONS] Completed!"


echo "=============================="
echo "[COPY] Artifact + .env setup complete!"
echo "=============================="
