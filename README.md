## Project: Health Check API – Assignment 1

## Overview

This assignment implements a backend-only RESTful API with automated database bootstrapping and a health check endpoint.
It uses PostgreSQL + Sequelize ORM + Express.js.

/healthz endpoint verifies DB connectivity.
Each request inserts a record into the health_checks table.
Proper status codes are returned (200, 400, 405, 503).
Fully automated: no manual SQL needed.

## Prerequisites

Docker
Node.js (v18 or later recommended)
npm (comes with Node.js)

## Setup Instructions

1. Clone or unzip the project
   cd rutuja_dhatrak_002314623_01
2. Configure environment variables
   Create a .env file in the project root (example):

   POSTGRES_USER=app_user
   POSTGRES_PASSWORD=app_pass
   POSTGRES_DB=app_db
   DB_HOST=localhost
   DB_PORT=5433
   PORT=8080
   LOG_LEVEL=info
   TZ=UTC
   PGTZ=UTC

3. Start the database with Docker
   docker compose up -d
   Check if running:
   docker ps
4. Install dependencies
   npm install
5. Start the application
   npm start
   This will:
   Run migrations automatically (npx sequelize-cli db:migrate)
   Start the API server on http://localhost:8080

## Usage

Health Check Endpoint
Path: GET /healthz
Test Cases
Case 1: Healthy DB
curl -i http://localhost:8080/healthz
200 OK
Cache-Control: no-cache
Empty body
Case 2: Unsupported Method
curl -i -X POST http://localhost:8080/healthz
405 Method Not Allowed
Case 3: GET with Payload
curl -i -X GET http://localhost:8080/healthz -d '{"foo":"bar"}'
400 Bad Request
Case 4: DB Failure Simulation
Stop DB:
docker compose stop db
Then:
curl -i http://localhost:8080/healthz
503 Service Unavailable
Restart DB:
docker compose start db
Then:
curl -i http://localhost:8080/healthz
200 OK again (without restarting app)

## Database Verification

View the health_checks table:
docker exec -it rutuja_dhatrak_002314623_01-db-1 psql -U app_user -d app_db -c "SELECT \* FROM health_checks ORDER BY check_id DESC LIMIT 10;"
Each /healthz call adds a new row with an auto-incremented ID and UTC timestamp.

Resetting Database (Optional)
If you want a fresh DB with no rows:
docker compose down -v
docker compose up -d
npm start

## status codes

Case - Example Request - Expected Response
Healthy - GET /healthz - 200 OK
Database Down - GET /healthz (with DB stopped) - 503 Service Unavailable
Wrong Method - POST /healthz - 405 Method Not Allowed
Request Body Present - GET /healthz with JSON body - 400 Bad Request
Query Params Present - GET /healthz?id=1 - 400 Bad Request
Wrong Path - GET /healthz/123 - 404 Not Found
