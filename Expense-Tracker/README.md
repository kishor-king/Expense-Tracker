# Pocket Ledger — Full Stack Expense Tracker

Three pieces:
- **backend/** — Node.js + Express + Mongoose REST API
- **frontend/** — React + Vite mobile-style UI
- **MongoDB** — data store (local or Atlas)

## Prerequisites
- Node.js 18+
- MongoDB running locally, or a MongoDB Atlas connection string

## Setup

```bash
# 1. Backend
cd backend
cp .env.example .env      # edit MONGODB_URI if using Atlas
npm install
npm run dev                # starts API on http://localhost:5000

# 2. Frontend (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                # starts UI on http://localhost:2007
```

Open http://localhost:2007 in your browser.

## API endpoints
| Method | Path             | Description          |
|--------|------------------|-----------------------|
| GET    | /api/expenses    | List all expenses     |
| POST   | /api/expenses    | Create an expense      |
| DELETE | /api/expenses/:id| Delete an expense      |
| GET    | /api/budget      | Get current budget     |
| PUT    | /api/budget      | Update budget amount   |
