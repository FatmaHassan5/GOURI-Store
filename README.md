# GOURI Store

GOURI is a beauty and self-care e-commerce store for skincare, haircare, fragrances, body care and beauty tools. Visitors can browse and filter products, open a product's details, read and write reviews, save a wishlist, fill a cart, check out and create an account. A manage page adds, edits and deletes products. The store supports light and dark themes.

## Team members

| # | Full name | Student ID | Main contribution |
|---|---|---|---|
| 1 | Fatma Saber Mohamed | 2401244973 | Checkout Page, Backend Infrastructure and setup |
| 2 | Menna Mohamed Shawky | 2401247054 | Product Details Page, Products Database |
| 3 | Salsabel Osama | 2401249617 | Login & Register Page, Users Database, Authentication API, Login Integration |
| 4 | Sama Sherif Mohamed | 2401241267 | Frontend Pages Integration, Products Read API, Backend API |
| 5 | Fatma Hassan | 2401244308 | Order Confirmation Page, Products Create, Update API |
| 6 | Fatma Mohamed Osman | 2401244602 | Wishlist Page, Delete Products, Reviews API |
| 7 | Shahd Mohamed Farouk | 2401249123 | Landing Page, Landing Page Integration, Frontend Integration |
| 8 | Nada Abdelkader Ali | 2401242274 | Cart Page, Listing & Details Frontend Integration |
| 9 | Malak Mohamed Elfarash | 2401244686 | Shop Page, Manage Page, Reviews Frontend Integration |

## Tech stack

**Front-end:** HTML, CSS and vanilla JavaScript, using `fetch()` to call the API.

**Back-end:** Node.js, Express 5, MongoDB with Mongoose, JSON Web Tokens (`jsonwebtoken`) for authentication, `bcrypt` for password hashing, `cors` and `.env`.

## Project structure

```
GOURI-Store/
├── backend/
|   ├── config/
|   |   ├── db.js                     # MongoDB connection
|   |   └── store.js                  # Delivery, tax, gift and promo rules
|   ├── controllers/
|   |   └── authController.js         # Register, login, current user, reset password
|   ├── middleware/
|   |   └── authMiddleware.js         # Checks the login token
|   ├── models/
|   |   ├── Product.js                # Product schema
|   |   ├── Review.js                 # Review schema
|   |   └── User.js                   # User schema
|   ├── routes/
|   |   ├── authRoutes.js             # /api/auth
|   |   ├── productReadRoutes.js      # GET products
|   |   ├── productWriteRoutes.js     # POST and PUT products
|   |   ├── productDeleteRoutes.js    # DELETE products
|   |   ├── reviewRoutes.js           # /api/reviews
|   |   └── settingsRoutes.js         # /api/settings
|   ├── tests/
|   |   └── review.model.test.js      # Review model test
|   ├── .env.example                  # Sample environment variables
|   ├── data.js                       # Sample products and reviews
|   ├── seed.js                       # Loads the sample data
|   ├── server.js                     # Express app entry point
|   └── package.json                  # Dependencies and scripts
|
├── frontend/
|   ├── home/                         # Landing page
|   ├── shop/                         # Product listing and filters
|   ├── product_details/              # Single product page
|   ├── reviews/                      # Review script and styles
|   ├── wishlist/                     # Saved products
|   ├── cart/                         # Shopping cart
|   ├── checkout/                     # Checkout page
|   ├── order_confirmation/           # Order summary page
|   ├── auth/                         # Login and registration
|   ├── manage/                       # Add, edit and delete products
|   ├── shared/                       # Styles and scripts used across pages
|   └── images/                       # Logo, page images and product photos
|
├── screenshots/                      # Images used in this README
├── .gitignore
└── README.md
```

## How to run

### 1. Install

- [Node.js](https://nodejs.org/) 20.19 or newer
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string

### 2. Get the code

```bash
git clone https://github.com/FatmaHassan5/GOURI-Store.git
cd GOURI-Store/backend
```

### 3. Set the environment variables

Create a file named `.env` inside `backend/`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/gouri_store
JWT_SECRET=replace_with_a_long_random_string
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default `5000`) | Server port. Keep it at `5000`, because some pages call the API on that port. |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign login tokens |

### 4. Install, seed and start

```bash
npm install
npm run seed
npm run dev
```

Open <http://localhost:5000>. The back-end also serves the front-end.

> `npm run seed` deletes the existing products and reviews, then loads the sample data.

## Manager account

The Manage page is only for the manager. The manager is the account registered with this email (there is no role choice on the login page):

| Email | Password |
|---|---|
| `manager@gouri.com` | `manager2026` |

1. Open `/auth/login.html`, choose **Register**, and create an account with the email and password above (only once, the first time).
2. Log in with the same email and password. You are taken to the Manage page, and a **Manage** link appears in the navbar.
3. The manager cannot use the wishlist, cart, checkout or reviews. These buttons show a message and take the manager back to Manage. To shop as a customer, log out and log in with another account.

## Pages

After starting the server, open `http://localhost:5000` followed by the path.

| Page | Path |
|---|---|
| Home | `/home/index.html` |
| Shop | `/shop/shop.html` |
| Product details | `/product_details/product-details.html?id=<productId>` |
| Wishlist | `/wishlist/wishlist.html` |
| Cart | `/cart/cart.html` |
| Checkout | `/checkout/checkout.html` |
| Order confirmation | `/order_confirmation/order-confirmation.html` |
| Login / Register | `/auth/login.html` |
| Manage products (manager only) | `/manage/manage.html` |

## Good to know

- **Manage page:** add, edit and delete products. Changes are saved in MongoDB. Only the manager account can open it (see *Manager account*). This check is in the front-end only; the product API routes are not protected by a token.
- **Forgot password:** on the login page, press *Forgot Password*, enter the registered email and phone number, and choose a new password. No email is sent.
- **Cart and wishlist:** saved separately for each account in the browser (`localStorage`). Logging out and logging in with another account starts with an empty cart and wishlist, and logging back in restores the first account's items.
- **Reviews:** you need to register and log in before posting one.
- **Promo code:** `ELEGANCE20` gives 10% off.
- **Orders:** orders are not saved in the database.

## Database collections

| Collection | Purpose | Main fields |
|---|---|---|
| Products | Main collection shown in the store | `name`, `brand`, `category`, `price`, `oldPrice`, `rating`, `reviewsCount`, `image`, `description` |
| Reviews | Created by visitors | `productId`, `reviewerName`, `rating`, `title`, `comment` |
| Users | Accounts | `name`, `email`, `phone`, `password` (hashed) |

## API routes

Base URL: `http://localhost:5000`

### Products

| Method | Route | Description |
|---|---|---|
| GET | `/api/products` | List all products. Filter with `?category=` |
| GET | `/api/products/featured` | Top-rated product of each category |
| GET | `/api/products/category/:category` | List the products of one category |
| GET | `/api/products/:id` | Get one product |
| POST | `/api/products` | Add a product |
| PUT | `/api/products/:id` | Edit a product |
| DELETE | `/api/products/:id` | Delete a product and its reviews |

### Reviews

| Method | Route | Description |
|---|---|---|
| GET | `/api/reviews` | List all reviews. Filter with `?productId=` |
| POST | `/api/reviews` | Add a review and update the product's rating (login required) |

### Authentication

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and receive a token |
| GET | `/api/auth/me` | Get the logged-in user (login required) |
| POST | `/api/auth/reset-password` | Set a new password after checking the registered email and phone number |

Routes that require login expect the header `Authorization: Bearer <token>`.

### Store data

| Method | Route | Description |
|---|---|---|
| GET | `/api/settings` | Delivery, tax, gift and quantity rules |
| GET | `/api/settings/promo/:code` | Check a promo code |
| GET | `/api/categories` | Category names and images |
| GET | `/api/health` | Check that the server is running |

### Error codes

| Code | Meaning |
|---|---|
| 400 | Missing or invalid data, or a wrong ID |
| 401 | Missing or invalid login |
| 404 | Item or route not found |
| 500 | Server error |

## Screenshots

| Page | Light | Dark |
|---|---|---|
| Home | <img src="screenshots/home-light.png" alt="Home, light" width="420"> | <img src="screenshots/home-dark.png" alt="Home, dark" width="420"> |
| Home (Categories) | <img src="screenshots/home-light-2.png" alt="Categories, light" width="420"> | <img src="screenshots/home-dark-2.png" alt="Categories, dark" width="420"> |
| Home (Features) | <img src="screenshots/home-light-3.png" alt="Features, light" width="420"> | <img src="screenshots/home-dark-3.png" alt="Features, dark" width="420"> |
| Shop | <img src="screenshots/shop-light.png" alt="Shop, light" width="420"> | <img src="screenshots/shop-dark.png" alt="Shop, dark" width="420"> |
| Shop (Products) | <img src="screenshots/shop-light-2.png" alt="Shop products, light" width="420"> | <img src="screenshots/shop-dark-2.png" alt="Shop products, dark" width="420"> |
| Product details | <img src="screenshots/product-light.png" alt="Product details, light" width="420"> | <img src="screenshots/product-dark.png" alt="Product details, dark" width="420"> |
| Product details (Pairings) | <img src="screenshots/product-light-2.png" alt="Pairings, light" width="420"> | <img src="screenshots/product-dark-2.png" alt="Pairings, dark" width="420"> |
| Cart | <img src="screenshots/cart-light.png" alt="Cart, light" width="420"> | <img src="screenshots/cart-dark.png" alt="Cart, dark" width="420"> |
| Cart (Order) | <img src="screenshots/cart-light-2.png" alt="Cart order, light" width="420"> | <img src="screenshots/cart-dark-2.png" alt="Cart order, dark" width="420"> |
| Wishlist | <img src="screenshots/wishlist-light.png" alt="Wishlist, light" width="420"> | <img src="screenshots/wishlist-dark.png" alt="Wishlist, dark" width="420"> |
| Wishlist (Items) | <img src="screenshots/wishlist-light-2.png" alt="Wishlist items, light" width="420"> | <img src="screenshots/wishlist-dark-2.png" alt="Wishlist items, dark" width="420"> |
| Checkout | <img src="screenshots/checkout-light.png" alt="Checkout, light" width="420"> | <img src="screenshots/checkout-dark.png" alt="Checkout, dark" width="420"> |
| Checkout (Details) | <img src="screenshots/checkout-light-2.png" alt="Checkout details, light" width="420"> | <img src="screenshots/checkout-dark-2.png" alt="Checkout details, dark" width="420"> |
| Order Confirmation | <img src="screenshots/order-light.png" alt="Order, light" width="420"> | <img src="screenshots/order-dark.png" alt="Order, dark" width="420"> |
| Order Confirmation (Details) | <img src="screenshots/order-light-2.png" alt="Order details, light" width="420"> | <img src="screenshots/order-dark-2.png" alt="Order details, dark" width="420"> |
| Login & Register | <img src="screenshots/login-light.png" alt="Login, light" width="420"> | <img src="screenshots/login-dark.png" alt="Login, dark" width="420"> |
| Manage | <img src="screenshots/manage-light.png" alt="Manage, light" width="420"> | <img src="screenshots/manage-dark.png" alt="Manage, dark" width="420"> |
| Manage (All Products) | <img src="screenshots/manage-light-2.png" alt="Manage products, light" width="420"> | <img src="screenshots/manage-dark-2.png" alt="Manage products, dark" width="420"> |
