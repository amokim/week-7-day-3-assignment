require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");

const app = express();
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({ origin: [FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"] }));
app.use(express.json());
app.use(passport.initialize());

// Email regex to check if email is valid
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// defining a public user model to ensure password hash is not leaked out
const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  createdAt: u.createdAt,
  hasPassword: !!u.passwordHash,
  googleLinked: !!u.googleId,
});

const signToken = (user) => jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "24h" });

// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body ?? {};

    // check if name, email and password is provided
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }

    // name must be string type and more than 2 characters in length
    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters" });
    }

    // email miust be string type and syntax follow the email regex
    if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // email must be of string, not less than 8 characters and include one uppercase and number character
    if (typeof password !== "string" || password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({
        error: "Password must be at least 8 characters and include one uppercase letter and one number",
      });
    }

    // Removing whitespaces around the email
    const normalizedEmail = email.trim().toLowerCase();

    // checks if a user with same email exists
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered" });
    }

    // hashes the password is the user is unique and created a user object with the email, passwordhash ansd name
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email: normalizedEmail, passwordHash, name: name.trim() },
    });

    // upon successful registration a jwt token is created for the user
    const token = signToken(user);

    // the token and the public user object is returned
    return res.status(201).json({
      token,
      user: publicUser(user),
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: "Registration failed. Please try again later." });
  }
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    // input validation, checks if email and passowrd are provided
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // checks if a user already exists with the same email
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });

    // Same message for unknown email, wrong password, and Google-only accounts (no password set)
    const valid = user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // if the creds are correct, a jwt token is issued and the user is logged in
    const token = signToken(user);
    return res.status(200).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// function to check if the jwt token is valid
function requireAuth(req, res, next) {

  // adds a fallback if the header is not provided 
  const authHeader = req.headers.authorization || "";

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: 'Access denied. No token provided.'});
  }

  const token = authHeader.split(" ")[1];
  
  // verifies if the provided token on the user request is valid or not
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).userId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// GET /api/auth/me - Returns current authenticated user
app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    // checks if the user exists on the db
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(401).json({ error: "User not found" });
    return res.json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to get user profile" });
  }
});


// Register google strategy with passport
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // check if user already exists with this Google ID
        let user = await prisma.user.findUnique({
          where: { googleId: profile.id },
        });

        // if existing user return them
        if (user) {
          return done(null, user);
        }

        // Check if a user with this email already exists
        // (they may have registered with email/password first)
        const email = profile.emails?.[0]?.value?.toLowerCase();
        // if no email is found redirects the failure
        if (!email) return done(null, false);

        user = await prisma.user.findUnique({
          where: { email },
        });

        if (user) {
          // link google account to existing user
          user = await prisma.user.update({
            where: { email },
            data: {
              googleId: profile.id,
              avatar: profile.photos?.[0]?.value,
            },
          });
          return done(null, user);
        }

        // New user -- create account
        user = await prisma.user.create({
          data: {
            email,
            name: profile.displayName,
            googleId: profile.id,
            avatar: profile.photos?.[0]?.value,
            // No passowrd hash -- this is an Ouath user
          },
        });

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }
  )
);

// /api/auth/google - redirects to google consent screen
app.get("/api/auth/google", (req, res, next) => {
  passport.authenticate("google", { scope: ["profile", "email"], session: false, prompt: "select_account" })(req, res, next);
});

// googles redirect with the authorization code
app.get("/api/auth/google/callback", (req, res, next) => {
  const failUrl = `${process.env.CLIENT_URL}/login?error=google-auth-failed`;

  passport.authenticate("google", { session: false }, (err, user) => {
    if (err) {
      console.error("Google Oauth error:", err.code || err.name, "-", err.message);
      return res.redirect(failUrl);
    }

    // if google profile has no email
    if (!user) return res.redirect(failUrl);

    // sign the jwt token
    const token = signToken(user);

    // Fragment(#) so the token is never sent to a server or written to server logs
    return res.redirect(`${process.env.CLIENT_URL}/auth/callback#token=${token}`);
  })(req, res, next)
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));

module.exports = app;