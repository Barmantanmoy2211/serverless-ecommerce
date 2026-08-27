# ShopSphere

A modern mini e-commerce platform built as a beginner-friendly AWS learning project. ShopSphere demonstrates a full-stack architecture using React, API Gateway, Lambda, DynamoDB, RDS PostgreSQL, and S3.

## Features

### Customer
- Browse, search, and filter products
- View product details and add to cart
- Manage cart quantities
- Checkout (simulated payment)
- View order history

### Admin
- Dashboard overview
- Create, edit, and delete products with image upload
- View all orders and update order status

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, React Router, Plain CSS |
| API | AWS API Gateway (HTTP API) |
| Backend | AWS Lambda (Node.js 20) |
| Auth | JWT + bcrypt (custom, no Cognito) |
| User/Cart Data | DynamoDB |
| Products/Orders | RDS PostgreSQL |
| Product Images | S3 |
| IaC | Serverless Framework |
| Logging | CloudWatch |

## Architecture

```mermaid
flowchart TB
    subgraph client [Frontend]
        React[React_Vite]
    end
    subgraph aws [AWS]
        APIGW[API_Gateway]
        Lambda[Lambda_Nodejs]
        DDB[(DynamoDB)]
        RDS[(RDS_PostgreSQL)]
        S3[(S3)]
        CW[CloudWatch]
    end
    React --> APIGW
    APIGW --> Lambda
    Lambda --> DDB
    Lambda --> RDS
    Lambda --> S3
    Lambda --> CW
```

## Authentication Flow

1. User submits email/password to `POST /auth/register` or `POST /auth/login`
2. Lambda validates input and looks up user in DynamoDB (by email GSI)
3. Password is verified with bcrypt (never stored in plaintext)
4. JWT is signed with `userId` and `role` claims
5. Frontend stores JWT in localStorage and sends `Authorization: Bearer <token>` on requests
6. Middleware verifies JWT on protected routes; admin routes require `role === ADMIN`

## Database Design

### DynamoDB: ShopSphereUsers
| Field | Type | Notes |
|-------|------|-------|
| userId | String (PK) | UUID |
| email | String (GSI) | Unique lookup |
| name | String | |
| passwordHash | String | bcrypt hash |
| role | String | CUSTOMER or ADMIN |
| createdAt | String | ISO timestamp |

### DynamoDB: ShopSphereCart
| Field | Type | Notes |
|-------|------|-------|
| userId | String (PK) | From JWT |
| productId | String (SK) | Product ID |
| quantity | Number | |

### RDS: products
`id`, `name`, `description`, `price`, `category`, `stock`, `image_key`, `created_at`, `updated_at`

### RDS: orders
`id`, `user_id`, `total_amount`, `status`, `created_at`, `updated_at`

### RDS: order_items
`id`, `order_id`, `product_id`, `quantity`, `price` (snapshot at purchase)

Order statuses: `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /auth/register | No | Register new customer |
| POST | /auth/login | No | Login and get JWT |
| GET | /auth/me | Bearer | Get current user |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /products | No | List products (?search, ?category) |
| GET | /products/{id} | No | Get product |
| POST | /products | Admin | Create product + image |
| PUT | /products/{id} | Admin | Update product |
| DELETE | /products/{id} | Admin | Delete product |

### Cart
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /cart | Bearer | Get user's cart |
| POST | /cart | Bearer | Add/update cart item |
| PUT | /cart/{productId} | Bearer | Update quantity |
| DELETE | /cart/{productId} | Bearer | Remove item |

### Orders
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /orders | Bearer | Checkout (creates order) |
| GET | /orders | Bearer | Customer's orders |
| GET | /orders/{id} | Bearer | Single order |
| GET | /admin/orders | Admin | All orders |
| PATCH | /admin/orders/{id} | Admin | Update order status |

## Project Structure

```
e-commerce/
├── frontend/          # React + Vite SPA
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── context/      # Auth, Cart, Product, Order state
│   │   ├── pages/        # Route pages (customer + admin)
│   │   ├── services/     # API client
│   │   └── styles/       # Global CSS
│   └── .env.example
├── backend/           # Lambda + Serverless
│   ├── src/
│   │   ├── handler.js    # Route dispatcher
│   │   ├── routes/       # auth, products, cart, orders
│   │   ├── middleware/   # JWT verification
│   │   ├── services/     # DynamoDB, PostgreSQL, S3
│   │   └── utils/        # JWT, bcrypt, validation, logger
│   ├── migrations/       # SQL schema + seed
│   ├── scripts/          # migrate, seed, local setup
│   └── serverless.yml
├── docker-compose.yml    # Local PostgreSQL + DynamoDB Local
└── README.md
```

## Run Locally

### Prerequisites
- Node.js 20+
- Docker Desktop (for PostgreSQL and DynamoDB Local)
- AWS CLI (for deployment only)

### 1. Start databases

```bash
docker compose up -d
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
npm install
npm run setup:local    # Create DynamoDB Local tables
npm run migrate        # Run PostgreSQL migrations
npm run seed:admin     # Create admin user (admin@shopsphere.com / admin123)
npm run offline        # Start API on http://localhost:3001
```

### 3. Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev            # Start on http://localhost:5173
```

## Deploy to AWS

### Backend

1. Create an RDS PostgreSQL instance (ShopSphereDB)
2. Run migrations against RDS
3. Set production env vars in `backend/.env`
4. Deploy:

```bash
cd backend
npm run deploy -- --stage prod
```

5. Seed admin user: `npm run seed:admin` (with production table names)

### Frontend

1. Build with API URL:

```bash
cd frontend
VITE_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com npm run build
```

2. Create S3 bucket for frontend (separate from product images)
3. Upload and enable static website hosting:

```bash
aws s3 sync dist/ s3://shopsphere-frontend-prod --delete
```

## Security Considerations

- Passwords hashed with bcrypt; never stored or logged in plaintext
- JWT secret stored in Lambda environment variables only
- Admin endpoints verify JWT + ADMIN role on every request
- Checkout recalculates prices from RDS — frontend totals are never trusted
- CORS restricted to frontend origin
- Lambda IAM uses least-privilege (DynamoDB tables, S3 bucket, CloudWatch only)
- `.env` files excluded from git; use `.env.example` as template
- CloudWatch logs exclude passwords, tokens, and secrets

## Request Flow Walkthroughs

### 1. User Login
React Login page → `POST /auth/login` → API Gateway → Lambda → DynamoDB lookup by email → bcrypt compare → JWT signed → token returned → stored in localStorage → subsequent requests include Bearer token

### 2. Customer Viewing Products
React Products page → `GET /products` → Lambda → PostgreSQL query → products returned with presigned S3 image URLs → ProductGrid renders cards

### 3. Admin Adding a Product
Admin form with image → `POST /products` (multipart) → Lambda verifies ADMIN JWT → image uploaded to S3 → product metadata inserted into PostgreSQL → product returned to frontend

### 4. Customer Adding to Cart
Product Details → `POST /cart` with productId + quantity → Lambda verifies JWT → cart item upserted in DynamoDB scoped to userId → enriched cart returned with product info from RDS

### 5. Customer Placing an Order
Checkout → `POST /orders` (no prices sent) → Lambda reads cart from DynamoDB → fetches products from RDS → validates stock → PostgreSQL transaction creates order + items + reduces stock → clears DynamoDB cart → order returned

## Default Admin Credentials

After running `npm run seed:admin`:
- Email: `admin@shopsphere.com`
- Password: `admin123`

Change these in production.
