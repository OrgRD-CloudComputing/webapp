#!/bin/bash
set -e
echo "===== Installing and Configuring Amazon CloudWatch Agent ====="

# 1️⃣ Update and install prerequisites
sudo apt-get update -y
sudo apt-get install -y wget

# 2️⃣ Download and install the CloudWatch Agent package
wget https://amazoncloudwatch-agent.s3.amazonaws.com/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i -E amazon-cloudwatch-agent.deb

# 3️⃣ Ensure the configuration directory exists
sudo mkdir -p /opt/aws/amazon-cloudwatch-agent/etc

# 4️⃣ Copy your TOML configuration file from your app directory
# (this file must exist in the AMI at /opt/csye6225/amazon-cloudwatch-agent.toml)
sudo cp /opt/csye6225/amazon-cloudwatch-agent.toml /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.toml

# 5️⃣ Fix ownership and permissions (agent must read it as root)
sudo chown root:root /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.toml
sudo chmod 644 /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.toml

# 6️⃣ Start CloudWatch Agent explicitly using the TOML file
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
    -a fetch-config -m ec2 \
    -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.toml \
    -s

# 7️⃣ Enable the service to start on every reboot
sudo systemctl enable amazon-cloudwatch-agent

echo "===== CloudWatch Agent setup complete and running ====="
