# 📋 Real-time Collaborative Todo Board

A full-stack team task board with live updates, email verification, cron jobs, and more.

---

## 🚀 How to Run Locally

### Prerequisites
- Node.js v18+  (check: `node -v`)
- npm           (check: `npm -v`)

---

### Step 1 — Start the Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs at → **http://localhost:5000**  
Health check → **http://localhost:5000/health**

---

### Step 2 — Start the Frontend

Open a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at → **http://localhost:5173**

---

## 🌐 Open in Browser

Go to: **http://localhost:5173**

---

## ⚙️ Environment (backend/.env)

Already configured with your MongoDB Atlas credentials:

```
MONGODB_URI=mongodb+srv://collaborative-todo:fmcHx3ZlYR0dEDeS@cluster0.sni0m49.mongodb.net/realtimetodo
```

To enable email (verification + password reset), update:

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> Gmail: Google Account → Security → App Passwords → Generate

---

## 📁 Folder Structure

```
realtime-collaborative-todo/
├── backend/
│   ├── src/
│   │   ├── config/         db.js, env.js
│   │   ├── controllers/    authController, boardController, taskController
│   │   ├── services/       authService, boardService, taskService
│   │   ├── models/         User, Board, Task
│   │   ├── routes/         authRoutes, boardRoutes, taskRoutes
│   │   ├── middleware/     authMiddleware, rateLimiter, errorHandler
│   │   ├── sockets/        todoSocket.js
│   │   ├── workers/        archiveTodosCron.js
│   │   ├── utils/          mailer.js, logger.js
│   │   ├── validation/     schemas.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/            todoApi.js  (RTK Query + WS cache sync)
│   │   ├── components/     Board, TaskCard, TaskForm, ErrorBoundary
│   │   ├── hooks/          useTasks.js
│   │   ├── pages/          Login, Register, Dashboard, BoardPage,
│   │   │                   VerifyEmail, ResetPassword
│   │   ├── sockets/        socket.js
│   │   ├── styles/         main.css (sky blue theme)
│   │   ├── store.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

---

## ✅ Features Built

| Feature | Where |
|---|---|
| Socket.IO rooms + presence indicators | `sockets/todoSocket.js`, `Board.jsx` |
| Email verification on register | `authService.js`, `mailer.js` |
| Secure password reset tokens | `User.js`, `authService.js` |
| Cron — archive stale tasks (30d) | `workers/archiveTodosCron.js` |
| Outbound webhook on task complete | `services/taskService.js` |
| React Error Boundary with retry | `components/ErrorBoundary.jsx` |
| MongoDB transaction on bulk-move | `services/taskService.js` |
| Optimistic UI + server reconcile | `api/todoApi.js` (RTK Query) |
| RTK Query cache invalidation on WS | `api/todoApi.js` syncSocketEvents |
| Idempotency key on task create | `Task.js`, `taskService.js` |
| Pino request-ID logging all routes | `app.js` |
| GET /health with DB ping + uptime | `app.js` |
| Zod validation | `validation/schemas.js` |
| Rate limiting (auth + email + api) | `middleware/rateLimiter.js` |

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | /api/auth/register | Register |
| GET  | /api/auth/verify-email?token= | Verify email |
| POST | /api/auth/login | Login |
| POST | /api/auth/forgot-password | Send reset email |
| POST | /api/auth/reset-password | Reset password |
| GET  | /api/boards | List boards |
| POST | /api/boards | Create board |
| GET  | /api/boards/:id | Get board |
| POST | /api/boards/:id/members | Add member |
| GET  | /api/boards/:id/tasks | List tasks |
| POST | /api/boards/:id/tasks | Create task |
| PUT  | /api/boards/:id/tasks/:tid | Update task |
| DELETE | /api/boards/:id/tasks/:tid | Delete task |
| POST | /api/boards/:id/tasks/bulk-move | Bulk move (transaction) |
| GET  | /health | Health check |
