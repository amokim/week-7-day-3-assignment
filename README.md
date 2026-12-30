# Week 7 Day 3: Full-Stack JWT Authentication

**Live app:** https://frontend-production-a3e2c04b.up.railway.app/login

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

## Deploying to Railway

The repo holds two apps, so it is deployed as **one Railway project with two services**, `backend` and `frontend`. Everything except the Google step is done in the terminal. Use the same Bash terminal throughout (WSL on Windows), because later steps reuse variables.

You need a [Railway](https://railway.com) account, a hosted PostgreSQL database (e.g. [Supabase](https://supabase.com)), and a Google OAuth client. The Google variables are required: the API won't start without them.

### 1. Clone the repository

```bash
git clone https://github.com/amokim/week-7-day-3-assignment.git
cd week-7-day-3-assignment
```

### 2. Apply the database migrations

Create `week-7-day-3-backend/.env` as shown in [Getting started](#1-backend). With Supabase, use the **session pooler** string (port `5432`) for `DATABASE_URL`. Then run:

```bash
cd week-7-day-3-backend
npm install
npx prisma migrate deploy --config prisma7.config.ts
cd ..
```

### 3. Install the Railway CLI and log in

```bash
bash <(curl -fsSL railway.com/install.sh)
export PATH="$HOME/.railway/bin:$PATH"
railway login --browserless
```

### 4. Create the project, services and URLs

Run these from the repo root. If you're asked for variables, skip it.

```bash
railway init
railway add --service backend
railway add --service frontend
railway domain --service backend --port 8080
railway domain --service frontend --port 8080
```

Save the two URLs, with `https://` and no trailing slash:

```bash
BACKEND_URL="https://YOUR-BACKEND.up.railway.app"
FRONTEND_URL="https://YOUR-FRONTEND.up.railway.app"
```

### 5. Set the environment variables

Copy the secrets from the local `.env` without printing them, and generate a new JWT secret:

```bash
for KEY in DATABASE_URL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET; do
  grep "^$KEY=" week-7-day-3-backend/.env | cut -d= -f2- | tr -d '"\r\n' \
    | railway variable set "$KEY" --stdin --service backend --skip-deploys
done

openssl rand -hex 48 | tr -d '\n' \
  | railway variable set JWT_SECRET --stdin --service backend --skip-deploys
```

Set the URLs and ports:

```bash
railway variable set PORT=8080 \
  CLIENT_URL="$FRONTEND_URL" \
  FRONTEND_URL="$FRONTEND_URL" \
  GOOGLE_CALLBACK_URL="$BACKEND_URL/api/auth/google/callback" \
  --service backend --skip-deploys

railway variable set PORT=8080 VITE_API_URL="$BACKEND_URL/api" \
  --service frontend --skip-deploys
```

| Service | Variable | Used for |
|---|---|---|
| backend | `DATABASE_URL` | PostgreSQL connection |
| backend | `JWT_SECRET` | Signing the JWTs |
| backend | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| backend | `GOOGLE_CALLBACK_URL` | Where Google sends the user back to |
| backend | `CLIENT_URL` | Redirect to the frontend after Google sign-in |
| backend | `FRONTEND_URL` | Origin allowed by CORS |
| frontend | `VITE_API_URL` | API address, built into the bundle, so set it before deploying |
| both | `PORT` | Must match the port of the Railway domain |

### 6. Deploy the backend

Deploy from a clean copy that holds only the files the app needs. Uploading the folder directly from a Windows drive in WSL failed with `invalid character '\u0000'` in `package.json`.

```bash
rm -rf ~/railway-deploy/backend && mkdir -p ~/railway-deploy/backend
(cd week-7-day-3-backend && cp -r package.json package-lock.json server.js prisma7.config.ts prisma .gitignore ~/railway-deploy/backend/)

railway up ~/railway-deploy/backend --path-as-root --service backend --ci
```

Prisma Client is generated during install by the `postinstall` script. Once the service is up, this should return `Access denied. No token provided.`:

```bash
curl "$BACKEND_URL/api/auth/me"
```

### 7. Deploy the frontend

```bash
rm -rf ~/railway-deploy/frontend && mkdir -p ~/railway-deploy/frontend
(cd week-7-day-3-frontend && tar --exclude=./node_modules --exclude=./dist --exclude=./.env -cf - .) | tar -xf - -C ~/railway-deploy/frontend

railway up ~/railway-deploy/frontend --path-as-root --service frontend --ci
```

### 8. Allow the Google callback

In Google Cloud Console, open **Credentials → your OAuth client** and add this under **Authorized redirect URIs**:

```
https://YOUR-BACKEND.up.railway.app/api/auth/google/callback
```

### 9. Test it

Open the frontend URL, then register, log out, log in, refresh the dashboard, and sign in with Google.

| Problem | Fix |
|---|---|
| Build fails | Run `railway logs --build --service backend` (or `frontend`) |
| "Application failed to respond" | Run `railway logs --service backend`, and check that the domain's port is `8080` |
| CORS error in the browser | Make `FRONTEND_URL` match the frontend URL exactly, then redeploy the backend |
| Requests go to `localhost:4000` | Set `VITE_API_URL`, then redeploy the frontend |
| `redirect_uri_mismatch` from Google | Use the same callback URL in Google and in `GOOGLE_CALLBACK_URL` |

To deploy an update, repeat step 6 or 7, including the copy. Pushing to GitHub doesn't deploy anything with this setup.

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
