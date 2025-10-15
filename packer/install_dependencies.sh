#!/bin/bash
set -e

sudo apt update -y
sudo apt install -y nodejs npm postgresql postgresql-contrib

# create non-login user for app
sudo useradd -r -s /usr/sbin/nologin csye6225

# enable PostgreSQL to start on boot
sudo systemctl enable postgresql
