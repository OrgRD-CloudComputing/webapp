#!/bin/bash
set -e

APP_DIR="/opt/csye6225/app"

echo "---- Copying application artifact ----"
sudo mkdir -p $APP_DIR

if [ -d /tmp/app ]; then
  echo "Copying files from /tmp/app to $APP_DIR..."
  sudo cp -r /tmp/app/* $APP_DIR/
else
  echo "No /tmp/app found — skipping artifact copy."
fi

# Set correct ownership
sudo chown -R csye6225:csye6225 /opt/csye6225

# Install production dependencies
if [ -f "$APP_DIR/package.json" ]; then
  cd $APP_DIR
  sudo -u csye6225 npm ci --omit=dev
fi
