# Smart Restaurant Management System (SRMS): Final Project

SODV2201 Web Programming, Final Project: Fullstack Integration.

A fullstack restaurant system. The React frontend (this repository) talks to a
Node.js + Express REST API that stores everything in MySQL.

- Frontend: https://github.com/f-hassan992/smart-restaurant-react
- Backend: https://github.com/f-hassan992/smart-restaurant-backend

## Features

**Customer**

- Register, login and logout with JWT; the session stays after a page refresh
- Menu loaded from the database, with search and filters (category, dietary, price)
- Cart and checkout (delivery or pickup); the server checks each dish and calculates the total
- Order history with live status from the database
- Table reservations: the server assigns a table and blocks double booking (409)
- Special events (birthday, anniversary, corporate gathering) with special requests
- Cancel own reservations and events
- Account page: update name, phone and dietary preference
- Simulated AI chat assistant (question and answer dataset), personalised with the
  customer's real orders and dietary preference

**Admin** (`admin@restaurant.com` / `admin123`)

- Dashboard: total orders, sales, active orders, pending reservations, most ordered dishes
- Menu management: add, edit, delete, available / sold out (saved in MySQL)
- Orders: monitor and update status (Received, Preparing, Ready, Delivered)
- Reservations and events: approve or cancel
- Orders and reservations pages refresh every 10 seconds (near real time)

## How the frontend and backend are connected

```
React page -> Context (state) -> src/api/client.js -> /api/... -> Vite proxy -> Express (port 5000) -> MySQL
```

- `vite.config.js`: the proxy sends every `/api` request to `http://localhost:5000`.
- `src/api/client.js`: one function, `apiRequest`, for every API call. It sends JSON,
  adds the `Authorization: Bearer <token>` header, and turns error responses
  (400, 401, 403, 404, 409) into messages shown on the page.
- `src/context/*`: each Context loads its data from the API and updates the state
  only after the server confirms the change.

| Context             | API endpoints used                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| AuthContext         | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PUT /users/profile`  |
| MenuContext         | `GET /menu`, `POST /menu`, `PUT /menu/:id`, `DELETE /menu/:id`, `PATCH /menu/:id/availability`        |
| OrdersContext       | `GET /orders/my`, `GET /orders` (admin), `POST /orders`, `PUT /orders/:id/status`                     |
| ReservationsContext | `/reservations` and `/events`: `GET /my`, `GET /` (admin), `POST /`, `DELETE /:id`, `PUT /:id/status` |

## Security

- Passwords are hashed with bcrypt on the server and never sent back.
- Login returns a JWT (7 days). It is stored in `localStorage` and sent with each request.
- Role-based access: the backend checks the token (`protect`) and the admin role
  (`adminOnly`); the frontend hides admin pages with `ProtectedRoute`.
- Customers can only see and change their own orders and reservations.
- Prices are calculated on the server, never taken from the browser.

## Run locally

1. Start the backend first (see its README): MySQL running, then `npm run dev`
   in `smart-restaurant-backend` (port 5000).
2. Then start the frontend:

```bash
npm install
npm run dev
```

Open http://localhost:5173/

## Tech

React 19, Vite, React Router, Context API, plain CSS.
Backend: Node.js, Express, MySQL, JWT, bcrypt.

## Folder structure

```
src/
├── api/          API client (fetch + JWT) and dietary tag helpers
├── components/   reusable pieces (common, menu, cart, orders, reservations, chat, admin)
├── context/      shared state loaded from the API (auth, menu, cart, orders, reservations)
├── data/         menu categories and chatbot dataset
├── layouts/      customer and admin layouts
├── pages/        customer and admin pages
└── utils/        helper functions (chatbot reply logic)
```
