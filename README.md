# 🍃 Kholapata

**Share freely, connect deeply.**

A complete full-stack social media application — React frontend, Node.js/Express backend, PostgreSQL database.

You can explore :   https://kholapata.vercel.app/   
## Features

- **Auth** — Register/login with JWT, secure password hashing (bcrypt)
- **User profiles** — Full name, bio, avatar, edit profile
- **Posts** — Create, view, delete text/image posts
- **Comments** — Add, view, delete comments on posts
- **Likes** — Like/unlike posts
- **Follow system** — Follow/unfollow users, view followers/following lists
- **Feeds** — Global feed ("All Posts") and personalized "Following" feed
- **Search** — Find users by username or name

## Tech Stack

| Layer      | Technology                          |
|------------|--------------------------------------|
| Frontend   | React 18 + Vite + React Router + Tailwind CSS + Axios |
| Backend    | Node.js + Express.js + JWT + bcryptjs |
| Database   | PostgreSQL (`pg` driver, raw SQL, no ORM) |

## Project Structure

```
kholapata/
├── backend/           # Express API
│   ├── src/
│   │   ├── config/    # DB connection + migration script
│   │   ├── middleware/# JWT auth middleware
│   │   ├── routes/    # auth, users, posts, comments
│   │   └── server.js  # App entry point
│   ├── schema.sql     # PostgreSQL table definitions
│   └── package.json
└── frontend/          # React app (Vite)
    ├── src/
    │   ├── api/        # Axios instance
    │   ├── components/ # Navbar, PostCard, CommentSection, ProtectedRoute
    │   ├── context/     # AuthContext
    │   ├── pages/       # Home, Login, Register, Profile, EditProfile
    │   └── App.jsx
    └── package.json
```

---

## 1. Run Locally

### Prerequisites
- Node.js 18+
- A PostgreSQL database (local install, or a free one from [Render](https://render.com) / [Neon](https://neon.tech) / [Supabase](https://supabase.com))

### Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env and set DATABASE_URL to your PostgreSQL connection string
npm install
npm run migrate    # creates all tables from schema.sql
npm run dev         # starts on http://localhost:5000
```

### Frontend setup

```bash
cd frontend
cp .env.example .env
# VITE_API_URL should point to your backend, e.g. http://localhost:5000/api
npm install
npm run dev          # starts on http://localhost:5173
```

Open `http://localhost:5173` in your browser. Register a new account and start posting!

---

## 2. Upload to GitHub

From the root `kholapata/` folder:

```bash
cd kholapata
git init
git add .
git commit -m "Initial commit: Kholapata social media app"
```

Create a new empty repository on GitHub (no README/license, since you already have one), then:

```bash
git branch -M main
git remote add origin https://github.com/<your-username>/kholapata.git
git push -u origin main
```

> Both `backend/.gitignore` and `frontend/.gitignore` already exclude `node_modules/` and `.env`, so your secrets won't be pushed.

---

## 3. Deploy the Database + Backend on Render

### 3.1 Create the PostgreSQL database
1. Go to [render.com](https://render.com) → **New** → **PostgreSQL**
2. Give it a name (e.g. `kholapata-db`), choose the free plan, and create it
3. Once created, copy the **Internal Database URL** (you'll use this if the backend is also on Render) — or the **External Database URL** if connecting from elsewhere

### 3.2 Run the schema
Using the External Database URL, run the schema once from your machine:
```bash
psql "<External Database URL>" -f backend/schema.sql
```
(Or use the **Shell** tab of the Render Postgres dashboard / a GUI client like TablePlus/DBeaver, paste in `schema.sql`, and execute.)

### 3.3 Deploy the backend as a Web Service
1. Render Dashboard → **New** → **Web Service**
2. Connect your GitHub repo → select the `kholapata` repo
3. Set:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Add Environment Variables:
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | the Internal Database URL from step 3.1 |
   | `DB_SSL` | `true` |
   | `JWT_SECRET` | a long random string (generate one, e.g. `openssl rand -hex 32`) |
   | `CLIENT_URL` | your Vercel frontend URL (add after step 4, e.g. `https://kholapata.vercel.app`) |
5. Click **Create Web Service**. Render will build and deploy automatically on every push to `main`.
6. Your API will be live at something like `https://kholapata-backend.onrender.com`. Test it: visit `https://kholapata-backend.onrender.com/api/health`.

> **Note:** Free Render web services spin down after inactivity — the first request after idling may take ~30-60 seconds to respond.

---

## 4. Deploy the Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**
2. Import your `kholapata` GitHub repo
3. Set:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite (auto-detected)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `dist` (default)
4. Add Environment Variable:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://kholapata-backend.onrender.com/api` (your Render backend URL + `/api`) |
5. Click **Deploy**

Once deployed, go back to your Render backend's environment variables and set `CLIENT_URL` to your new Vercel URL (e.g. `https://kholapata.vercel.app`), then **manually redeploy** the backend so CORS allows requests from your frontend.

---

## 5. Post-deployment checklist

- [ ] Visit your Vercel URL and confirm the app loads
- [ ] Register a new account
- [ ] Create a post, like it, comment on it
- [ ] Open a second account (incognito window) and test follow/unfollow
- [ ] Confirm `CLIENT_URL` on Render matches your exact Vercel domain (no trailing slash) — this is the #1 cause of CORS errors
- [ ] If you add a custom domain later, add it to `CLIENT_URL` as a comma-separated list, e.g. `https://kholapata.vercel.app,https://kholapata.com`

---

## API Reference (quick summary)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account |
| POST | `/api/auth/login` | – | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Current user |
| GET | `/api/users/:username` | optional | Public profile + stats |
| PUT | `/api/users/me` | ✅ | Update own profile |
| POST/DELETE | `/api/users/:id/follow` | ✅ | Follow/unfollow |
| GET | `/api/users/:id/followers` | – | Followers list |
| GET | `/api/users/:id/following` | – | Following list |
| GET | `/api/users/search?q=` | – | Search users |
| GET | `/api/posts` | optional | Global feed (paginated) |
| GET | `/api/posts/following` | ✅ | Feed from followed users |
| GET | `/api/posts/user/:userId` | optional | A user's posts |
| POST | `/api/posts` | ✅ | Create post |
| DELETE | `/api/posts/:id` | ✅ | Delete own post |
| POST/DELETE | `/api/posts/:id/like` | ✅ | Like/unlike post |
| GET | `/api/comments/post/:postId` | – | List comments |
| POST | `/api/comments/post/:postId` | ✅ | Add comment |
| DELETE | `/api/comments/:id` | ✅ | Delete own comment |

## Ideas to extend

- Image upload to a storage service (Cloudinary/S3) instead of pasting URLs
- Real-time notifications (Socket.io)
- Direct messaging
- Post editing, hashtags, mentions
- Infinite scroll pagination on the frontend
