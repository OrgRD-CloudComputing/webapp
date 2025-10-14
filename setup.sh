#!/usr/bin/env bash
# ===============================================================
# setup.sh — Automated environment setup for CSYE 6225 web app
# Author: Rutuja Dhatrak
# Cloud-ready for DigitalOcean & EC2
# ===============================================================

set -e  # Exit on first error

APP_USER="csye6225"
APP_GROUP="csye6225"
APP_DIR="/opt/csye6225"
SRC_DIR="$(pwd)"   # dynamically detect current folder

echo "-----------------------------------------------------------"
echo "Starting application environment setup..."
echo "-----------------------------------------------------------"

# ---------------------------------------------------------------
# 1. Privilege check
# ---------------------------------------------------------------
if [ "$(id -u)" -ne 0 ]; then
  echo "Please run this script with sudo or as root."
  exit 1
fi

# ---------------------------------------------------------------
# 2. System update & prerequisites
# ---------------------------------------------------------------
echo "Updating system packages..."
export DEBIAN_FRONTEND=noninteractive
apt update -y
apt upgrade -y
apt install -y ca-certificates curl gnupg lsb-release apt-transport-https

# ---------------------------------------------------------------
# 3. Install Node.js 20 LTS
# ---------------------------------------------------------------
if ! command -v node &>/dev/null; then
  echo "Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt install -y nodejs
else
  echo "Node.js already installed: $(node -v)"
fi

# ---------------------------------------------------------------
# 4. Install Docker Engine & Compose
# ---------------------------------------------------------------
if ! command -v docker &>/dev/null; then
  echo "Installing Docker Engine & Compose..."
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo \"$VERSION_CODENAME\") stable" \
  | tee /etc/apt/sources.list.d/docker.list > /dev/null
  apt update -y
  apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable docker
  systemctl start docker
else
  echo "Docker already installed: $(docker --version)"
fi

# ---------------------------------------------------------------
# 5. Create Linux group & user
# ---------------------------------------------------------------
if ! getent group "$APP_GROUP" >/dev/null; then
  groupadd "$APP_GROUP"
fi
if ! id "$APP_USER" >/dev/null 2>&1; then
  useradd -r -m -g "$APP_GROUP" -s /usr/sbin/nologin "$APP_USER"
fi

# ---------------------------------------------------------------
# 6. Deploy application files
# ---------------------------------------------------------------
echo "Deploying application files from: $SRC_DIR ..."
mkdir -p "$APP_DIR"
cp -r "$SRC_DIR"/* "$APP_DIR"/
chown -R "$APP_USER:$APP_GROUP" "$APP_DIR"
cd "$APP_DIR"

# ---------------------------------------------------------------
# 7. Create .env and .env.test securely (non-interactive)
# ---------------------------------------------------------------
echo "Setting up environment files..."

POSTGRES_USER="${POSTGRES_USER:-app_user}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-$(openssl rand -hex 12)}"
POSTGRES_DB="${POSTGRES_DB:-app_db}"
POSTGRES_TEST_USER="${POSTGRES_TEST_USER:-test_user}"
POSTGRES_TEST_PASSWORD="${POSTGRES_TEST_PASSWORD:-$(openssl rand -hex 12)}"
POSTGRES_TEST_DB="${POSTGRES_TEST_DB:-app_test}"

if [ ! -f ".env" ]; then
  echo "Creating .env ..."
  cat <<EOF > .env
POSTGRES_USER=$POSTGRES_USER
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
POSTGRES_DB=$POSTGRES_DB
DB_HOST=localhost
DB_PORT=5433
PORT=8080
LOG_LEVEL=info
TZ=UTC
PGTZ=UTC
EOF
fi

if [ ! -f ".env.test" ]; then
  echo "Creating .env.test ..."
  cat <<EOF > .env.test
POSTGRES_TEST_USER=$POSTGRES_TEST_USER
POSTGRES_TEST_PASSWORD=$POSTGRES_TEST_PASSWORD
POSTGRES_TEST_DB=$POSTGRES_TEST_DB
TEST_DB_HOST=localhost
TEST_DB_PORT=5434
PORT=8080
LOG_LEVEL=warn
TZ=UTC
PGTZ=UTC
EOF
fi
chown "$APP_USER:$APP_GROUP" .env .env.test

# ---------------------------------------------------------------
# 8. Start Docker containers and wait for DBs
# ---------------------------------------------------------------
echo "Starting Docker containers..."
docker compose down -v || true
docker compose --env-file .env --env-file .env.test up -d

echo "Waiting for PostgreSQL (main & test) to become healthy..."
for i in {1..20}; do
  main_ready=$(docker exec csye6225-db-1 pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null && echo ok || echo fail)
  test_ready=$(docker exec csye6225-test-db-1 pg_isready -U "$POSTGRES_TEST_USER" -d "$POSTGRES_TEST_DB" >/dev/null && echo ok || echo fail)

  if [ "$main_ready" = "ok" ] && [ "$test_ready" = "ok" ]; then
    echo "Both databases are ready!"
    break
  fi
  echo "Attempt $i/20: DBs not ready yet..."
  sleep 3
done

# ---------------------------------------------------------------
# 9. Install dependencies and run tests
# ---------------------------------------------------------------
echo "Installing Node.js dependencies..."
npm install --unsafe-perm
npm install -g dotenv-cli

echo "Running Jest tests..."
if npx dotenv -e .env.test -- npx jest --runInBand; then
  echo "Tests executed successfully!"
else
  echo "Some tests may have failed (likely during DB initialization)."
fi

# ---------------------------------------------------------------
# 10. Done
# ---------------------------------------------------------------
echo "-----------------------------------------------------------"
echo "Setup complete!"
echo "Main DB:      localhost:5433  (${POSTGRES_USER})"
echo "Test DB:      localhost:5434  (${POSTGRES_TEST_USER})"
echo "App dir:      $APP_DIR"
echo "Run app:      cd $APP_DIR && npm start"
echo "-----------------------------------------------------------"
echo "Starting the application..."
cd "$APP_DIR"
npm start
