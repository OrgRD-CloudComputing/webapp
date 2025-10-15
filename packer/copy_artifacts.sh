#!/bin/bash
set -e

sudo mkdir -p /opt/csye6225

# If app files exist in /tmp/app, copy them — otherwise skip gracefully
if [ -d /tmp/app ]; then
  echo "📦 Copying app artifacts from /tmp/app to /opt/csye6225..."
  sudo cp -r /tmp/app/* /opt/csye6225/
else
  echo "⚠️ No /tmp/app directory found — skipping app artifact copy for local test."
fi

sudo chown -R csye6225:csye6225 /opt/csye6225

# Optional: install dependencies if package.json exists
if [ -f /opt/csye6225/package.json ]; then
  cd /opt/csye6225
  npm install
fi
