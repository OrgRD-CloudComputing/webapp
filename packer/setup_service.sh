#!/bin/bash
set -e

SERVICE_FILE="/tmp/app/csye6225.service"

if [ -f "$SERVICE_FILE" ]; then
  echo "Setting up systemd service..."
  sudo cp "$SERVICE_FILE" /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable csye6225.service
else
  echo "No service file found at $SERVICE_FILE — skipping service setup for local test."
fi
