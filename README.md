## Cloud-Native Web Application

This project implements a cloud-native web application with RESTful APIs for User and Product management.
It is built using Node.js, Express, Sequelize, PostgreSQL (or MySQL/SQLite), and follows the requirements for Assignments 1 & 2.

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
DB_PORT=5432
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

Health Check
GET /healthz → Returns 200 OK if DB is healthy, 503 Service Unavailable if DB down.
User APIs
POST /v1/user → Create user.
GET /v1/user/self → Get user info (Basic Auth required).
PUT /v1/user/self → Update user info (Basic Auth required).
Product APIs
POST /v1/product → Create product (Basic Auth required).
GET /v1/product/:product_id → Get product by ID (public).
PUT /v1/product/:product_id → Update product (owner only).
PATCH /v1/product/:product_id → Partial update (owner only).
DELETE /v1/product/:product_id → Delete product (owner only).

## Testing

Use Postman or curl to test APIs.
Example — Create User
curl -X POST http://localhost:8080/v1/user \
 -H "Content-Type: application/json" \
 -d '{
"first_name": "Jane",
"last_name": "Doe",
"password": "secret123",
"username": "jane.doe@example.com"
}'
Example — Get Product by ID
curl -X GET http://localhost:8080/v1/product/<product_id>
Example — Update Product
curl -X PUT http://localhost:8080/v1/product/<product_id> \
 -u jane.doe@example.com:secret123 \
 -H "Content-Type: application/json" \
 -d '{"name": "Updated Name", "quantity": 5}'

## Notes

All request/response payloads are JSON only (Content-Type: application/json).
Passwords are stored securely using bcrypt hashing.
Authenticated endpoints require Basic Auth (username = email, password = user’s password).
sku is unique per product and cannot be updated after creation.
quantity must be ≥ 0.
