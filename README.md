# Week 7 Day 3: Full-Stack JWT Authentication

A full-stack authentication app with a **React (Vite)** frontend and an **Express + Prisma (PostgreSQL)** backend. It covers:

- Email/password registration with client-side validation
- Login with JWT storage
- A protected dashboard
- Google OAuth sign-in

```
week-7-day-3-assignment/
├── week-7-day-3-backend/    Express API on http://localhost:4000
├── week-7-day-3-frontend/   React app on http://localhost:5173
└── docs/screenshots/        Screenshots used in this README
```

---

## Screenshots of the working auth flow

### 1. Registration: client-side validation
Invalid input is caught before any request is sent. Each error appears in red under its field.

![Register validation errors](docs/screenshots/01-register-validation.png)

### 2. Registration success (201)
The token and user are stored, and the dashboard opens with a success message.

![Registration success dashboard](docs/screenshots/02-register-success-dashboard.png)

### 3. Registering a duplicate email (API 409)
The error message comes from the API response.

![Duplicate email error](docs/screenshots/05-register-duplicate-email.png)

### 4. Login with wrong credentials (API 401)
"Invalid email or password" appears below the form.

![Invalid login](docs/screenshots/06-login-invalid.png)

### 5. Login success
After login the user lands on the dashboard. It shows name, email and member since date, freshly loaded from `GET /api/auth/me`.

![Login success dashboard](docs/screenshots/08-login-success-dashboard.png)

### 6. Session survives a page refresh
On page load, `AuthContext` reads the token from `localStorage` and validates it with `/api/auth/me`.

![Dashboard after refresh](docs/screenshots/03-dashboard-after-refresh.png)

### 7. Log out
"Log Out" clears `token` and `user` from `localStorage` and returns to the login form, which shows a "You have been logged out." message.

![Logged out](docs/screenshots/04-logged-out.png)

### 8. Protected route
Visiting `/dashboard` directly without a token redirects to the login form.

![Protected route redirect](docs/screenshots/07-protected-redirect.png)

---

## Features

### Frontend (`week-7-day-3-frontend`)

| Feature | File |
|---|---|
| Register form: Full Name, Email, Password, Confirm Password | `src/components/RegisterForm.jsx` |
| Client-side validation: name 2+ chars, valid email, password 8+ chars with 1 uppercase and 1 number, passwords match | `src/utils/validateRegister.js` |
| Login form, with a "Don't have an account? Create one" link | `src/components/LoginForm.jsx` |
| Auth state (`user`, `loading`, `login`, `register`, `logout`), restoring the session on load | `src/context/AuthContext.jsx` |
| Protected route: checks the user, decodes the JWT and checks `exp`, clears storage and redirects if invalid | `src/routes/ProtectedRoute.jsx`, `src/utils/jwt.js` |
| Redirects signed-in users away from login and register | `src/routes/PublicOnlyRoute.jsx` |
| Dashboard: profile, member since, session info, Log Out | `src/components/Dashboard.jsx` |
| "Sign in with Google" button and the OAuth callback page | `src/components/GoogleButton.jsx`, `src/components/OAuthCallback.jsx` |
| Axios instance that attaches `Authorization: Bearer <token>` | `src/services/api.js` |

### Backend (`week-7-day-3-backend`)

| Method | Endpoint | Description | Responses |
|---|---|---|---|
| POST | `/api/auth/register` | Body `{ name, email, password }`. Validates input, hashes the password with bcrypt, returns `{ token, user }`. | `201`, `400` (validation), `409` (email already registered) |
| POST | `/api/auth/login` | Body `{ email, password }`. Returns `{ token, user }`. | `200`, `400`, `401` ("Invalid email or password") |
| GET | `/api/auth/me` | Needs `Authorization: Bearer <token>`. Returns `{ user }`. | `200`, `401` |
| GET | `/api/auth/google` | Redirects to Google's account picker (Passport, `passport-google-oauth20`). | `302` |
| GET | `/api/auth/google/callback` | Creates the Google user, or links Google to an existing account with the same email. Signs a JWT and redirects to `CLIENT_URL/auth/callback#token=<JWT>`. | `302` |

- **Tokens:** JWTs expire after **24 hours** and carry `{ userId }`.
- **Password safety:** password hashes are never returned. Responses use a `publicUser()` shape: `id`, `email`, `name`, `createdAt`, `hasPassword`, `googleLinked`.

---

## Tech stack

| | |
|---|---|
| Frontend | React 19, React Router 7, Axios, Vite 8, oxlint |
| Backend | Node.js, Express 5, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL, bcryptjs, jsonwebtoken, Passport + passport-google-oauth20 |

---

## Getting started

### Prerequisites
- Node.js 20+
- A PostgreSQL database (local or hosted, e.g. Supabase)
- A Google Cloud OAuth 2.0 Client ID (only needed for Google sign-in)

### 1. Backend

```bash
cd week-7-day-3-backend
npm install
```

Create `week-7-day-3-backend/.env`:

```env
PORT=4000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
JWT_SECRET="a-long-random-secret"

# Google OAuth (optional)
GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-client-secret"
GOOGLE_CALLBACK_URL="http://localhost:4000/api/auth/google/callback"
CLIENT_URL="http://localhost:5173"
```

Apply the migrations and generate Prisma Client. The Prisma config file is named `prisma7.config.ts`, so pass it with `--config`:

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts   # Prisma 7 does not run this automatically after migrations
```

Start the API:

```bash
npm run dev     # node --watch server.js  ->  http://localhost:4000
```

### 2. Frontend

```bash
cd week-7-day-3-frontend
npm install
```

Create `week-7-day-3-frontend/.env`:

```env
VITE_API_URL=http://localhost:4000/api
```

Start the app:

```bash
npm run dev     # http://localhost:5173
```

### 3. Google OAuth setup (optional)
1. In the [Google Cloud Console](https://console.cloud.google.com/), go to **APIs & Services → Credentials → Create OAuth client ID** and choose **Web application**.
2. Add the **Authorized redirect URI** `http://localhost:4000/api/auth/google/callback`.
3. Copy the client ID and secret into the backend `.env`, then restart the API.

---

## How the auth flow works

```
Register / Login form
   │  POST /api/auth/register  or  /api/auth/login
   ▼
Express API ── bcrypt + Prisma ──► PostgreSQL
   │  { token, user }
   ▼
AuthContext saves localStorage.token + localStorage.user, then sets user
   ▼
PublicOnlyRoute redirects to /dashboard
   ▼
ProtectedRoute: user present? token present? JWT exp in the future?
   ├─ no  → clear localStorage, <Navigate to="/login">
   └─ yes → <Dashboard/>, which calls GET /api/auth/me with the Bearer token
```

- **On page load:** `AuthContext` reads the stored token. If it's missing or expired, it clears storage. Otherwise it calls `/api/auth/me`. A `401` clears the session. If the server can't be reached, the cached user is kept, so a refresh doesn't log you out.
- **Google:** `/api/auth/google` → Google → `/api/auth/google/callback` → redirect to `/auth/callback#token=<JWT>`. The frontend saves the token and goes to `/dashboard`. The token travels in the URL fragment (`#`), so it's never sent to a server or written to server logs. It's also removed from the browser history.
- **Expiry:** `ProtectedRoute` logs the user out automatically the moment the token's `exp` passes, even while the page stays open.

---

## Scripts

| Location | Command | What it does |
|---|---|---|
| backend | `npm run dev` | Start the API with file watching |
| backend | `npm start` | Start the API |
| frontend | `npm run dev` | Start the Vite dev server |
| frontend | `npm run build` | Production build into `dist/` |
| frontend | `npm run lint` | Run oxlint |
