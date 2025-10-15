#!/bin/bash
set -e

SERVICE_FILE="/tmp/app/csye6225.service"
SYSTEMD_PATH="/etc/systemd/system/csye6225.service"

echo "---- Setting up systemd service ----"

if [ -f "$SERVICE_FILE" ]; then
  sudo mv "$SERVICE_FILE" "$SYSTEMD_PATH"
  sudo systemctl daemon-reload
  sudo systemctl enable csye6225.service
else
  echo "No service file found at $SERVICE_FILE — skipping systemd setup."
fi
