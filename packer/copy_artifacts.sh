#!/bin/bash
set -e

APP_DIR="/opt/csye6225/app"

echo "=============================="
echo "[COPY] Copying application artifact"
echo "=============================="

sudo mkdir -p $APP_DIR

if [ -d /tmp/app ]; then
  echo "Copying files from /tmp/app to $APP_DIR..."
  sudo cp -r /tmp/app/* $APP_DIR/
else
  echo "No /tmp/app found — skipping artifact copy."
fi

# Fix ownership
sudo chown -R csye6225:csye6225 /opt/csye6225

# Install dependencies
if [ -f "$APP_DIR/package.json" ]; then
  echo "Installing production npm dependencies..."
  cd $APP_DIR
  sudo -u csye6225 npm ci --omit=dev
fi

# Create .env file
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

sudo chown csye6225:csye6225 $ENV_FILE
sudo chmod 600 $ENV_FILE

echo "=============================="
echo "[COPY] Artifact + .env setup complete!"
echo "=============================="
