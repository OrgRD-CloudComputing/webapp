#!/bin/bash
set -e
echo "===== Installing Amazon CloudWatch Agent ====="

# Update system & install dependencies
sudo apt-get update -y
sudo apt-get install -y wget

# Download and install CloudWatch Agent
wget https://amazoncloudwatch-agent.s3.amazonaws.com/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i -E amazon-cloudwatch-agent.deb

# Create directory and copy config file placeholder
sudo mkdir -p /opt/aws/amazon-cloudwatch-agent/bin
sudo chown -R ubuntu:ubuntu /opt/aws/amazon-cloudwatch-agent

echo "CloudWatch Agent installation complete."
