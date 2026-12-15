# GOURI Store

> **Idea:** GOURI is a beauty and self-care e-commerce store (skincare, haircare, body care, fragrances) with a soft "ritual" theme, light and dark modes, a product catalog, wishlist, cart, checkout, reviews and user accounts.

## Team

| Member | Name | ID | Contribution |
|---|---|---|---|
| 1 | _fill in_ | _fill in_ | Backend setup, README, `.env.example` |
| 2 | _fill in_ | _fill in_ | Product model, seed data, images, descriptions |
| 3 | _fill in_ | _fill in_ | User model, auth API (register / login / me), login page |
| 4 | _fill in_ | _fill in_ | Products read API |
| 5 | _fill in_ | _fill in_ | Products create / update API |
| 6 | _fill in_ | _fill in_ | Reviews model and API |
| 7 | _fill in_ | _fill in_ | Landing page |
| 8 | _fill in_ | _fill in_ | Shop and product details pages |

## Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript
- **Backend:** Node.js, Express 5
- **Database:** MongoDB with Mongoose

## How to run

Requirements: Node.js 18+ and a running MongoDB (local or Atlas).

```bash
git clone https://github.com/FatmaHassan5/GOURI-Store.git
cd GOURI-Store/backend
npm install
cp .env.example .env     # then edit the values
npm run seed             # loads the sample products
npm run dev              # or: npm start
```

Open http://localhost:5000 (the backend also serves the frontend).

## Environment variables

Defined in `backend/.env` (copy from `backend/.env.example`). Never commit `.env`.

| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/gouri_store` |

## API routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Server health check |
| GET | `/api/products` | List products (supports `?category=`) |
| GET | `/api/products/category/:category` | Products of one category (extra route) |
| GET | `/api/products/:id` | Single product by Mongo `_id` |
| POST | `/api/products` | Create a product |
| PUT | `/api/products/:id` | Update a product |
| DELETE | `/api/products/:id` | Delete a product |
| GET | `/api/reviews` | List reviews |
| POST | `/api/reviews` | Add a review |

## Screenshots

| Light | Dark |
|---|---|
| _add screenshot_ | _add screenshot_ |
