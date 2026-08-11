# SwiftWeb NG — Website + Backend

This project has two parts:

```
/frontend   → your existing website (untouched design/animations/branding)
/backend    → the new Node.js/Express + PostgreSQL API and admin dashboard
```

Nothing about the look, layout, animations, or copy of the website changed.
The backend was built *around* the existing frontend.

---

## 1. What was changed, and why

### Frontend (only these 3 things changed)

| File | Change | Why |
|---|---|---|
| `frontend/index.html` | Added `<script src="config.js">` in `<head>`, added a hidden honeypot field to the contact form | Lets the JS know where the API lives; blocks basic spam bots |
| `frontend/script.js` | Replaced the fake "simulate submission" code with a real `fetch()` call to `/api/contact`; added a function that loads portfolio projects from `/api/portfolio` | Connects the form and portfolio section to the real backend |
| `frontend/style.css` | Added one 1-line CSS rule: `.form-success.is-error{ color:#E24444; }` | So a failed submission shows in red instead of green — everything else is identical |

**New file:** `frontend/config.js` — the *only* file you'll ever need to edit
when you deploy. It holds one line: the backend's URL.

Nothing else in `index.html`, `style.css`, or `script.js` was touched. All
animations, the loader, nav, counters, filters, FAQ accordion, and the
portfolio's existing static cards remain exactly as they were — the
dynamic portfolio loader only replaces the grid's contents *if* the
backend is reachable and has projects; otherwise your existing static
cards stay exactly as-is (nothing breaks if the backend is ever down).

### Backend (all new)

Everything under `/backend` and `/frontend/admin` is new.

---

## 2. How the backend works (in plain terms)

- **Express** is the web server. It listens for requests like "someone
  submitted the contact form" or "the admin wants to see enquiries."
- **PostgreSQL** is the database. Three tables: `inquiries` (contact form
  submissions), `portfolio_projects` (your portfolio items), and
  `admin_users` (your login).
- When someone submits the contact form, the server checks the data is
  valid, saves it to the `inquiries` table, and sends a real email to
  `ADMIN_EMAIL` via Gmail's SMTP servers (using **Nodemailer**) — not a
  simulated console log.
- The **admin dashboard** (`/admin` on your backend URL) is a small,
  separate set of HTML/CSS/JS files — it doesn't touch your main site's
  files. You log in with an email/password stored (hashed with **bcrypt**,
  never in plain text) in the database. A signed, httpOnly session cookie
  (**JWT**) proves you're logged in on every request afterward.
- Admin-only routes (`/api/admin/...`) check that cookie before doing
  anything. Nobody can view, edit, or delete enquiries or portfolio
  projects without logging in first.
- Portfolio images you upload in the admin dashboard are stored on the
  server's disk (`backend/uploads/`) and served back at `/uploads/...`.

---

## 3. Project structure

```
backend/
  server.js                 → app entry point, wires everything together
  package.json
  .env.example               → copy to .env and fill in your real values
  config/
    db.js                    → PostgreSQL connection
    email.js                 → Nodemailer (Gmail) email sending
  controllers/
    contactController.js     → handles POST /api/contact
    authController.js        → admin login/logout
    inquiryController.js     → admin: list/update/delete enquiries
    portfolioController.js   → public + admin portfolio endpoints
  routes/
    contactRoutes.js
    authRoutes.js
    adminInquiryRoutes.js
    portfolioRoutes.js
  middleware/
    auth.js                  → protects admin routes (checks JWT cookie)
    rateLimiter.js            → contact form + login rate limiting
    validators.js             → server-side input validation rules
    upload.js                 → image upload handling (multer)
    errorHandler.js
  db/
    schema.sql                → run once to create your tables
    seedAdmin.js               → run once to create your admin login
  uploads/                     → uploaded portfolio images live here

frontend/
  index.html, style.css, script.js   → your existing site (minimally edited)
  config.js                           → the backend URL (edit this on deploy)
  admin/
    login.html, index.html, admin.css, admin.js, login.js
```

---

## 4. Running it locally

### Prerequisites
- [Node.js](https://nodejs.org) 18+
- PostgreSQL installed locally, OR a free hosted database (see §6) —
  either works for local dev, a hosted one is often easier to start with.
- A Gmail account you're willing to send notification emails from.

### Step 1 — Install dependencies
```bash
cd backend
npm install
```

### Step 2 — Configure environment variables
```bash
cp .env.example .env
```
Then open `.env` and fill in:

- **`DATABASE_URL`** — your PostgreSQL connection string.
- **`EMAIL_USER`** / **`EMAIL_PASSWORD`** — see below for the Gmail App Password.
- **`ADMIN_EMAIL`** — `swiftwebng@gmail.com` (where enquiry notifications go).
- **`SESSION_SECRET`** — generate one:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- **`FRONTEND_URL`** — where your frontend is served from locally, e.g.
  `http://127.0.0.1:5500` if you're using VS Code's Live Server.

**Getting a Gmail App Password** (required — Gmail blocks plain-password
SMTP logins):
1. Turn on 2-Step Verification on the Gmail account: https://myaccount.google.com/security
2. Go to https://myaccount.google.com/apppasswords
3. Create an app password (name it "SwiftWeb NG Backend"), copy the
   16-character code, and paste it into `EMAIL_PASSWORD` (no spaces).

### Step 3 — Create the database tables
```bash
psql "$DATABASE_URL" -f db/schema.sql
```
(Or open the connection in a GUI tool like TablePlus/pgAdmin and run the
contents of `db/schema.sql` once.)

### Step 4 — Create your admin login
```bash
node db/seedAdmin.js "you@example.com" "a-strong-password-here"
```
Use this same command later if you ever need to reset your password.

### Step 5 — Run the backend
```bash
npm run dev       # auto-restarts on changes (nodemon)
# or
npm start         # plain node
```
You should see:
```
SwiftWeb NG backend running on port 5000
Email transport ready (Gmail SMTP).
```

### Step 6 — Run the frontend
Open `frontend/config.js` and confirm it says:
```js
window.SWIFTWEB_API_BASE = "http://localhost:5000";
```
Then serve the `frontend` folder with any static server — e.g. VS Code's
"Live Server" extension, or:
```bash
cd frontend
npx serve .
```
Open the site, submit the contact form, and check:
- the terminal running the backend shows no errors,
- the enquiry appears in your database (`SELECT * FROM inquiries;`),
- an email arrives at `ADMIN_EMAIL`.

### Step 7 — Log in to the admin dashboard
Visit `http://localhost:5000/admin/login.html` and log in with the
email/password you created in Step 4.

---

## 5. API routes

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/contact` | Public (rate-limited) | Submit the contact form |
| POST | `/api/admin/login` | Public (rate-limited) | Admin login |
| POST | `/api/admin/logout` | Admin | Admin logout |
| GET | `/api/admin/me` | Admin | Check current session |
| GET | `/api/admin/inquiries` | Admin | List/search/filter enquiries |
| PATCH | `/api/admin/inquiries/:id` | Admin | Update an enquiry's status |
| DELETE | `/api/admin/inquiries/:id` | Admin | Delete an enquiry |
| GET | `/api/portfolio` | Public | List portfolio projects (used by the website) |
| GET | `/api/portfolio/admin` | Admin | List all projects (admin view) |
| POST | `/api/portfolio/admin` | Admin | Create a project (multipart, optional `image` file) |
| PUT | `/api/portfolio/admin/:id` | Admin | Update a project |
| DELETE | `/api/portfolio/admin/:id` | Admin | Delete a project |

---

## 6. Deployment

### Recommended: Render (free tier, beginner-friendly)

**A. Database**
1. Render dashboard → New → PostgreSQL → create a free instance.
2. Copy its "Internal Database URL" (or "External" if connecting from
   your own machine to run the schema).
3. Run the schema against it:
   ```bash
   psql "<the-connection-string>" -f backend/db/schema.sql
   ```

**B. Backend (Web Service)**
1. Push this project to a GitHub repo.
2. Render dashboard → New → Web Service → connect your repo.
3. Root directory: `backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Add environment variables (Render's "Environment" tab) — same keys as
   `.env.example`: `DATABASE_URL` (use the Internal URL Render gives you),
   `EMAIL_USER`, `EMAIL_PASSWORD`, `ADMIN_EMAIL`, `SESSION_SECRET`,
   `FRONTEND_URL` (set this to wherever you deploy the frontend, e.g.
   `https://swiftwebng.netlify.app`), and `NODE_ENV=production`.
7. Deploy. Once live, run the admin seed script once from your own
   machine, pointed at the production database:
   ```bash
   DATABASE_URL="<render-external-db-url>" node backend/db/seedAdmin.js "you@example.com" "a-strong-password"
   ```

**C. Frontend**
Deploy the `frontend` folder to Netlify, Vercel, GitHub Pages, or even
Render's static site hosting (all free). Whichever you choose:
1. Edit `frontend/config.js`:
   ```js
   window.SWIFTWEB_API_BASE = "https://your-backend.onrender.com";
   ```
2. Deploy.
3. Go back to your backend's `FRONTEND_URL` environment variable on
   Render and set it to your new frontend's exact URL (no trailing
   slash), then redeploy the backend so CORS allows it.

**D. Admin dashboard**
It's already live at `https://your-backend.onrender.com/admin/login.html`
— no separate deployment needed, since it's served directly by the
backend.

### Alternatives
- **Database:** [Neon](https://neon.tech) or [Supabase](https://supabase.com) also have generous free Postgres tiers and work exactly the same way — just paste their connection string into `DATABASE_URL`.
- **Backend:** [Railway](https://railway.app) works almost identically to Render.
- **Frontend:** Netlify and Vercel both offer drag-and-drop or Git-connected static hosting for free.

---

## 7. Before you publish the site — checklist

- [ ] `.env` is filled in with real values and is **not** committed to git (it's in `.gitignore`)
- [ ] `SESSION_SECRET` is a long random string, not the example placeholder
- [ ] Gmail App Password generated and working — you received a real test email
- [ ] `frontend/config.js` points to your **deployed** backend URL, not `localhost`
- [ ] Backend's `FRONTEND_URL` env var matches your **deployed** frontend URL exactly
- [ ] Ran `db/schema.sql` against your production database
- [ ] Ran `db/seedAdmin.js` against your production database and can log in at `/admin/login.html`
- [ ] Changed the admin password to something only you know (re-run `seedAdmin.js` with a new password anytime)
- [ ] Submitted a real test enquiry on the live site and confirmed it appears in the admin dashboard and by email
- [ ] Added at least one real portfolio project through the admin dashboard (or confirmed the existing static ones display correctly if you're not using any yet)
- [ ] Confirmed the site works and contact form submits successfully on mobile

---

## 8. Security measures already in place

- Passwords hashed with bcrypt (cost factor 12), never stored in plain text
- Admin sessions are signed JWTs in httpOnly cookies (not readable by JS, so not stealable via XSS)
- All database queries use parameterized placeholders (`$1, $2, ...`) — no string-concatenated SQL, which is what prevents SQL injection
- `helmet` sets standard protective HTTP headers
- CORS restricts which frontend origins may call the API
- express-validator sanitizes and validates every field server-side (never trusts client-side validation alone)
- Rate limiting on both the contact form and the admin login endpoint
- Honeypot field on the contact form to catch basic bots
- File uploads restricted by type (JPG/PNG/WEBP/GIF only) and size (5MB max), saved under randomized filenames
- Centralized error handler that never leaks stack traces or internals to the client
