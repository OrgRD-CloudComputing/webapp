## Cloud-Native Web Application

A full-stack cloud-native web application implementing secure RESTful APIs for User and Product management. Built with Node.js, Express, Sequelize, and PostgreSQL, this project progressively integrates AWS, Terraform, and Packer as part of Assignments 1 through 6.

## Assignment Coverage

Assignment Focus Area Description
1 User APIs Implemented user creation, retrieval, and update endpoints with input validation and bcrypt password hashing.
2 Product APIs + Health Check Added product CRUD operations, health check endpoint, and robust error handling.
3 Integration Testing + CI/CD Automated integration tests (Jest + SuperTest) with GitHub Actions CI workflow.
4 Infrastructure as Code (IaC) Provisioned AWS VPC, subnets, EC2, security groups via Terraform.
5 Custom AMI (Packer) Built custom Ubuntu 24.04 AMI pre-installed with Node + Postgres and autorun service.
6 Cloud Automation Auto-configured DB via environment variables, added IAM roles + policies, created RDS instance and S3 bucket with encryption + lifecycle rules.

## Tech Stack

- Backend: Node.js 20 LTS, Express.js
- Database: PostgreSQL 14 (local / RDS)
- ORM: Sequelize CLI
- Testing: Jest + SuperTest
- Infrastructure: Terraform + Packer + AWS CLI
- Cloud Services: EC2, RDS, S3, IAM Roles & Policies
- CI/CD: GitHub Actions Workflows
- Containerization: Docker Compose

## Prerequisites

Ensure the following are installed:

- Node.js v20.x (tested on v20.19.5)
- npm v9+
- Docker & Docker Compose
- PostgreSQL (local or via Docker)
- AWS CLI & Terraform (v1.13.3+)
- Packer (v1.11+)

## Environment Variables

Create .env and .env.test in the project root.
[.env (Development)]
DB_HOST=localhost
DB_PORT=5433
DB_NAME=cloudapp
DB_USER=yourusername
DB_PASS=yourpassword
PORT=8080
LOG_LEVEL=info
[.env.test (Integration Tests)]
POSTGRES_TEST_USER=test_user
POSTGRES_TEST_PASSWORD=test_password
POSTGRES_TEST_DB=app_test
TEST_DB_HOST=localhost
TEST_DB_PORT=5434

## Setup & Run Locally

1. Clone repo
   git clone <repo-url>
   cd <repo-folder>
2. Install dependencies
   npm install
3. Start DB
   docker compose up -d db
4. Run migrations
   npx sequelize-cli db:migrate
5. Start app
   npm start

App runs at http://localhost:8080
Testing & CI/CD
Run tests locally:
npm test

## GitHub Actions CI workflow (.github/workflows/ci.yml):

- Spins up Postgres container
- Runs migrations & integration tests
- Fails PR if tests fail
- Triggered on pull requests to main

Secrets required:
POSTGRES_TEST_USER
POSTGRES_TEST_PASSWORD
POSTGRES_TEST_DB

## Infrastructure as Code (Terraform)

Resources Provisioned:

- VPC, subnets, EC2, RDS, security groups
- IAM roles and policies for S3 access
- S3 bucket with encryption + lifecycle policy

Use demo.tfvars to supply environment-specific values:
region = 'us-west-1'
ami_id = 'ami-067716f13ab56c9cf'
instance_type = 't2.micro'
db_username = 'app_user'
db_password = 'app_password'
db_name = 'app_db'
Packer Custom AMI
Workflow: .github/workflows/build-ami.yml
Steps:

1. Runs integration tests
2. Builds artifact
3. Copies artifact to Packer instance
4. Installs Node + PostgreSQL
5. Creates non-login user 'csye6225'
6. Configures systemd autorun service
7. Removes git for compliance

## API Endpoints

User APIs:
POST /v1/user
GET /v1/user/self
PUT/PATCH /v1/user/self

Product APIs:
POST /v1/product
GET /v1/product/:id
PUT/PATCH /v1/product/:id
DELETE /v1/product/:id

Image APIs:
POST /v1/product/image
GET /v1/product/:id/image/
PUT/PATCH /v1/product/:id/image/
DELETE /v1/product/:id/image/

Health Check:
GET /healthz → 200 OK if DB reachable, 503 if not.
Error Handling
400 Bad Request – Invalid fields or duplicate data
401 Unauthorized – Missing/invalid Basic Auth
403 Forbidden – Not resource owner
404 Not Found – Resource missing
415 Unsupported Media Type – Non-JSON request
503 Service Unavailable – DB unreachable
500 Internal Server Error – Unexpected issue

## Key Implementation Highlights

- Passwords hashed with bcrypt
- UUIDs for IDs
- Passwords excluded in responses
- JSON-only payloads
- App autoruns on EC2 via systemd
- Managed via Terraform
- Private S3 bucket with encryption
