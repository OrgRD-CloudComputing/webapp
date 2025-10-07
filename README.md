## Cloud-Native Web Application

This project implements a cloud-native web application with RESTful APIs for User and Product management.
It is built using Node.js, Express, Sequelize, PostgreSQL, and follows requirements from Assignments 1, 2, and 3.
Assignment 1 → User APIs
Assignment 2 → Product APIs + Health check + Error handling
Assignment 3 → Integration tests with Jest + SuperTest, and CI/CD with GitHub Actions

## Prerequisites

Before you begin, ensure you have the following installed locally:
Node.js v20.x (tested on v20.19.5)
npm v9+
Docker & Docker Compose
PostgreSQL (or run via Docker, depending on .env config)
Environment Variables
Create a .env file in the project root with the following variables:

# Database (dev)

DB_HOST=localhost
DB_PORT=5433
DB_NAME=cloudapp
DB_USER=yourusername
DB_PASS=yourpassword

# Database (test)

POSTGRES_TEST_USER= test_user_name
POSTGRES_TEST_PASSWORD= test_password
POSTGRES_TEST_DB=app_test
TEST_DB_HOST=localhost
TEST_DB_PORT=5434

## Setup & Build Instructions

Clone the repository
git clone <repo-url>
cd <repo-folder>
Install dependencies
npm install
Start the database with Docker Compose
docker compose up -d db
Run migrations
npx sequelize-cli db:migrate
Start the application
npm start
App runs at
http://localhost:8080

## Running Tests

Integration tests are written with Jest + SuperTest.
They run against a PostgreSQL test DB (.env.test config).
Run tests locally:

npm test
Continuous Integration (Assignment 3)
This repo includes a GitHub Actions workflow (.github/workflows/ci.yml) that automatically:
Spins up a PostgreSQL test database (via GitHub Actions service containers).
Installs dependencies.
Runs migrations.
Executes all Jest + SuperTest integration tests.
Marks the PR done if tests pass, or fail if tests fail.
Workflow is triggered on:
on:
pull_request:
branches: [ "main" ]
Secrets used for test DB (configured in Settings → Secrets and variables → Actions):
POSTGRES_TEST_USER
POSTGRES_TEST_PASSWORD
POSTGRES_TEST_DB

## API Endpoints

👤 User APIs
POST /v1/user → Create user
GET /v1/user/self → Get current user (Basic Auth)
PUT /v1/user/self → Update user (Basic Auth)
PATCH /v1/user/self → Update user (Basic Auth)

## Product APIs

POST /v1/product → Create product (Basic Auth)
GET /v1/product/:product_id → Get product by ID (public)
PUT /v1/product/:product_id → Update product (owner only)
PATCH /v1/product/:product_id → Partial update (owner only)
DELETE /v1/product/:product_id → Delete product (owner only)

## Health Check

GET /healthz → Returns 200 if DB is reachable, 503 if not.

## Error Handling

400 Bad Request → Invalid/missing fields, validation errors, duplicate email/SKU
401 Unauthorized → Missing/invalid Basic Auth credentials
403 Forbidden → Authenticated but not resource owner
404 Not Found → Resource doesn’t exist
415 Unsupported Media Type → Missing or invalid Content-Type: application/json
503 Service Unavailable → Database unreachable
500 Internal Server Error → Unexpected issues
Global error handling implemented via middleware/errorHandler.js.

## Notes

Passwords are hashed with bcrypt.
All API responses exclude password fields.
Database IDs use UUIDs.
Only owners can update/delete their products.
All request/response payloads must be JSON.

## updating readme for assignment 3 review
