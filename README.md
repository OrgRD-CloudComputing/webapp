## Cloud-Native Web Application

This project implements a cloud-native web application with RESTful APIs for User and Product management.
It is built using Node.js, Express, Sequelize, PostgreSQL, and follows the requirements for Assignments 1 & 2.

## Prerequisites

Before you begin, ensure you have the following installed:
Node.js v18+
npm v9+
Docker & Docker Compose
PostgreSQL (or compatible DB, depending on your .env config)

## Environment Variables

Create a .env file in the project root with the following variables:
PORT=8080
DB_HOST=localhost
DB_PORT=5433
DB_NAME=cloudapp
DB_USER=yourusername
DB_PASS=yourpassword
LOG_LEVEL=info

## Setup & Build Instructions

Clone the repository
git clone <repo-url>
cd <repo-folder>
Install dependencies
npm install
Setup the database
Start DB with Docker Compose:
docker compose up -d db
Run migrations
npx sequelize-cli db:migrate
Start the application
npm start
App runs at:
http://localhost:8080

## API Endpoints

## User APIs

POST /v1/user → Create user
GET /v1/user/self → Get current user (Basic Auth required)
PUT /v1/user/self → Update user (Basic Auth required)
PATCH /v1/user/self → Update user (Basic Auth required)

## Product APIs

POST /v1/product → Create product (Basic Auth required)
GET /v1/product/:product_id → Get product by ID (public)
PUT /v1/product/:product_id → Update product (owner only, Basic Auth required)
PATCH /v1/product/:product_id → Update product (owner only, Basic Auth required)
DELETE /v1/product/:product_id → Delete product (owner only, Basic Auth required)

## Health Check

GET /healthz → Returns 200 if DB is reachable, 503 if not.

## Error Handling

400 Bad Request → Invalid/missing fields, validation errors, duplicate email/SKU
401 Unauthorized → Missing/invalid Basic Auth credentials
403 Forbidden → Valid auth but not resource owner
404 Not Found → Resource doesn’t exist
415 Unsupported Media Type → Missing or invalid Content-Type: application/json
503 Service Unavailable → Database unreachable
500 Internal Server Error → Unexpected issues

## Global error handling is implemented via middleware/errorHandler.js.

## Notes

Passwords are hashed with bcrypt.
All responses exclude password fields.
Database IDs use UUIDs.
Only owners can update/delete their products.
All request/response payloads must be JSON.
