# LearnLoop — Mini Learning Management System

Monolithic full-stack app: **React (Vite)** frontend + **Node.js / Express** backend + **MongoDB** database.
Ek hi Node server API bhi chalata hai aur built React app bhi serve karta hai (ek hi port, ek hi deploy).

Figma ke 12 screens + SoaML document ke mutabiq: Auth, Course, Lesson, Quiz aur Progress services.

---

## Requirements

- **Node.js 18+** (recommended: current LTS)
- **MongoDB**, either local Community Server or a free MongoDB Atlas cluster

## Quick start (Windows / PowerShell)

1. Extract `learnloop.zip` and open the extracted `learnloop` folder in VS Code.
2. Install Node.js 18 or newer. Verify with `node -v` and `npm -v`.
3. Open a terminal in the project root (the folder containing this `package.json`).
4. Install dependencies and build the frontend:

   ```powershell
   npm run setup
   ```

5. Configure MongoDB using the steps in **MongoDB Atlas connection** below.
6. Start the app:

   ```powershell
   npm start
   ```

7. Open **http://localhost:5000**. The API health check is **http://localhost:5000/api/health**.

### Development mode

Run these commands from the project root:

```powershell
npm install
npm --prefix client install
npm run dev
```

Open **http://localhost:5173**. Vite forwards `/api` requests to the Node server on port 5000. Keep the terminal open while developing.

## MongoDB Atlas connection (cloud database)

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and sign in.
2. In **Database Access**, create a database user and set a strong password. This is separate from your Atlas website login.
3. In **Network Access**, add your current IP address. For temporary testing only, Atlas offers `0.0.0.0/0` (allow access from anywhere); avoid this for production.
4. Open **Database / Clusters → Connect → Drivers** and copy the Node.js connection string.
5. Open the `.env` file in the project root and replace `MONGO_URI` with the copied URI. The app uses `MONGO_DB_NAME` (default: `learnloop`) as its database name. Example:

   ```env
   MONGO_URI=mongodb+srv://YOUR_DB_USER:YOUR_DB_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   MONGO_DB_NAME=learnloop
   ```

6. Replace `YOUR_DB_USER` and `YOUR_DB_PASSWORD` with the database user credentials. If the password contains special characters such as `@`, `#`, `/`, or `:`, URL-encode the password. Do not share your connection string publicly or commit `.env` to Git.
7. Save `.env`, then run `npm start` again. The terminal should show `MongoDB connected`.
8. Visit `http://localhost:5000/api/health`; the response should contain `"database":"connected"`.

### Local MongoDB instead

If MongoDB Community Server is installed and running on your computer, use:

```env
MONGO_URI=mongodb://127.0.0.1:27017/learnloop
```

## Demo login

Demo users and sample courses are created automatically on first start when `AUTO_SEED=true`. Demo password: `Demo@1234`.

| Role | Email |
|------|-------|
| Instructor | `jordan@example.com` |
| Instructor | `sam@example.com` |
| Student | `alex@example.com` |
| Student | `taylor@example.com` |

The login screen also provides demo workspace shortcuts. To disable automatic demo data, set `AUTO_SEED=false` in `.env`. The command `npm run seed` resets/recreates demo data; use it only when you intend to replace the sample database contents.

## Environment variables

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/learnloop
MONGO_DB_NAME=learnloop
JWT_SECRET=your_random_secret_at_least_32_characters_long
AUTO_SEED=true
```

The included `.env` contains a generated development secret. Create your own secret and rotate it before deploying. Never upload `.env` or expose database credentials in frontend code. `.env.example` is a safe template.

### Troubleshooting

- **`MONGO_URI is missing`**: make sure `.env` is in the project root, beside the root `package.json`.
- **`Could not connect to MongoDB`**: verify the Atlas URI, database username/password, IP allowlist, and internet connection. For local MongoDB, make sure the MongoDB service is running.
- **`bad auth`**: use the Database Access user, not your Atlas website login; URL-encode special characters in the password.
- **`JWT_SECRET is missing or too short`**: set a random secret of at least 32 characters in `.env`.
- **`vite` / `nodemon` / `concurrently` not recognized**: run `npm run setup` from the root project folder, or run `npm install` and `npm --prefix client install`.
- **Port 5000 is busy**: change `PORT` in `.env`; also update the proxy target in `client/vite.config.js` when using development mode.
- **Frontend not showing after `npm start`**: run `npm run build` first.

## Project structure

```
learnloop/
├── package.json            # root scripts: setup, start, dev, seed, build
├── .env                    # configuration
├── server/                 # Node + Express + MongoDB (Mongoose)
│   ├── index.js            # app entry — API + serves client/dist
│   ├── db.js  seed.js
│   ├── middleware/         # auth (JWT), role check, async handler
│   ├── models/             # User, Course, Lesson, Quiz, Enrollment, Attempt
│   └── routes/             # auth, courses (+lessons, quiz), student, instructor
└── client/                 # React + Vite + React Router
    └── src/
        ├── pages/          # auth/, instructor/, student/
        ├── components/     # Layouts (auth + workspace sidebar), ui
        ├── lib/            # api, auth context, helpers
        └── styles.css      # design system + responsive rules
```

## Screens (Figma 12 screens)

| # | Screen | Route |
|---|--------|-------|
| 01 | Create your account | `/auth/signup` |
| 02 | Welcome back (login) | `/auth/login` |
| 03 | Reset your password | `/auth/forgot-password` (+ `/auth/reset-password/:token`) |
| 04 | Instructor dashboard | `/instructor/courses` |
| 05 | Course editor | `/instructor/courses/:id/details` |
| 07 | Lesson manager | `/instructor/courses/:id/lessons` |
| 09 | Quiz builder | `/instructor/courses/:id/quiz` |
| 12 | Instructor progress report | `/instructor/report` |
| 06 | Student course catalog | `/student/catalog` |
| 08 | Lesson viewer | `/learn/:courseId` |
| 10 | Quiz attempt & result | `/learn/:courseId/quiz` |
| 11 | Student progress dashboard | `/student/dashboard` |

## SoaML services → backend modules

| Service (document) | Implementation |
|---|---|
| Auth Service (register, login, recoverPassword) | `server/routes/auth.js` |
| Course Service + Lesson Service | `server/routes/courses.js` |
| Quiz Service (create, submit, auto-score) | `server/routes/courses.js` (quiz endpoints) |
| Progress Service (student dashboard / instructor report) | `server/routes/student.js`, `server/routes/instructor.js` |
| Data store | MongoDB via Mongoose models in `server/models` |

> Note: SoaML document mein data store Supabase/PostgreSQL likha hai; aapki requirement ke mutabiq yahan
> MongoDB + Node.js use hua hai. Supabase RLS ki jagah access rules server middleware mein hain.

## Business rules implemented

- Role (student / instructor) server par check hota hai; sirf course ka owner instructor usay edit kar sakta hai.
- Students ko sirf **published** courses nazar aate hain; lessons kholne ke liye enrollment zaroori hai.
- Publish karne ke liye course info complete + kam az kam 1 lesson chahiye.
- Quiz server par score hota hai; sahi jawab submit se pehle client ko kabhi nahi bheje jate.
- Har question barabar points (e.g. 2 questions = 50 + 50); unanswered = 0; passing score aur attempts limit enforce hoti hai.
- Student sirf apna progress dekhta hai; instructor sirf apne courses ke students ka.
- Passwords bcrypt se hash; sessions JWT (Remember me = 30 din, warna 1 din).
- Lesson HTML server par sanitize hota hai (XSS se bachao).
- Forgot password: email server configure nahi, isliye reset link **server console** mein print hota hai
  (aur development mode mein page par "open the reset link" ke taur par dikhta hai).

## API (short list)

```
POST /api/auth/register | login | forgot | reset      GET /api/auth/me
GET  /api/courses                      published catalog (search, category, level)
GET  /api/courses/mine                 instructor dashboard
POST /api/courses   PUT/GET/DELETE /api/courses/:id
GET/POST /api/courses/:id/lessons      PUT /api/courses/:id/lessons-order
PUT/DELETE /api/lessons/:lid
GET/PUT /api/courses/:id/quiz          (instructor authoring)
GET  /api/courses/:id/learn            lessons for enrolled student / owner preview
GET  /api/courses/:id/quiz/take        POST /api/courses/:id/quiz/submit
POST /api/courses/:id/enroll           POST /api/lessons/:lid/complete
GET  /api/student/dashboard            GET /api/instructor/report
```

This project is developed as part of my Software Configuration Management lab assignment.

## Installation and Setup

1. Clone the repository.
2. Install project dependencies using npm install.
3. Start the backend server.
4. Start the frontend application.

## Project Structure

- client: Frontend application.
- server: Backend application.


## Development

LearnLoop is continuously improved
through Git version control.

This project uses separate branches
to manage development changes.

## Development

LearnLoop is continuously improved
through Git version control.

This project uses separate branches
to manage development changes.