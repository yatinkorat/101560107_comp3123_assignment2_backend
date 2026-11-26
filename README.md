# COMP3123 Assignment 2 — Employee Management API (Backend)

REST API for a full-stack MERN Employee Management System. It updates the Assignment 1 backend with
**employee search**, **profile picture uploads**, **CORS for the React frontend**, file **logging**
and **Docker Compose** deployment.

- Frontend repository: `101560107_comp3123_assignment2_reactjs` (React + React-Bootstrap)
- Database: MongoDB, database name **`comp3123_assignment2`**

---

## 1. Technologies

| Area | Package |
| --- | --- |
| Runtime / framework | Node.js 22, Express 5 |
| Database | MongoDB 7, Mongoose 8 |
| Authentication | jsonwebtoken (JWT), bcryptjs (password hashing) |
| Validation | express-validator |
| Security | helmet, cors, express-rate-limit |
| File uploads | multer (disk storage) |
| Logging | winston (JSON log files) |
| Deployment | Docker, Docker Compose, mongo-express |

## 2. Architecture

```mermaid
flowchart LR
    B[Browser<br/>React app :3000] -- "HTTP + JWT (Axios)" --> API[Express API :5000]
    B -- "GET /uploads/*.png" --> API
    API -- Mongoose --> DB[(MongoDB<br/>comp3123_assignment2)]
    API -- write --> U[/uploads volume/]
    API -- write --> L[/logs volume/]
    ME[mongo-express :8085] --> DB
```

Request flow: `helmet → cors → request logger → JSON parser → rate limiter → router → auth (JWT) → multer → validators → controller → central error handler`.

```
├── app.js                  Express app: middleware, routes, error handling
├── server.js               Connects to MongoDB, then starts the server
├── config/
│   ├── env.js              Reads + validates environment variables
│   └── db.js               MongoDB connection (dbName comp3123_assignment2)
├── controllers/            userController.js, employeeController.js
├── middleware/
│   ├── auth.js             Verifies "Authorization: Bearer <jwt>"
│   ├── upload.js           Multer: type/size limits, random names, magic-byte check
│   ├── validate.js         Turns express-validator results into 400 responses
│   ├── rateLimiters.js     login / signup / general API limits
│   ├── requestLogger.js    One log line per request (no headers or bodies)
│   └── errorHandler.js     404 + central JSON error handler
├── models/                 User.js, Employee.js
├── routes/                 userRoutes.js, employeeRoutes.js
├── validators/             userValidators.js, employeeValidators.js
├── utils/                  logger.js, AppError.js, escapeRegex.js, files.js
├── uploads/                Uploaded profile pictures (git-ignored)
├── logs/                   app.log, error.log (git-ignored) — sample in docs/sample-app.log
├── postman/                Postman collection
├── Dockerfile
└── docker-compose.yml      mongo + mongo-express + backend + frontend
```

## 3. Data models

**User** — `username` (unique, case-insensitive), `email` (unique), `password` (bcrypt hash, never returned),
`created_at`, `updated_at`.

**Employee**

| Field | Type | Notes |
| --- | --- | --- |
| `first_name`, `last_name` | String | required, max 50 |
| `email` | String | required, valid email, unique **per owner** |
| `position` | String | required |
| `department` | String | required |
| `salary` | Number | required, positive |
| `date_of_joining` | Date | required |
| `profile_picture` | String | path such as `/uploads/<uuid>.png` or `null` — image bytes are never stored in MongoDB |
| `user` | ObjectId → User | owner, always taken from the JWT |
| `created_at`, `updated_at` | Date | automatic |

## 4. Installation & running

### Option A — Docker Compose (recommended)

Both repositories must be cloned **side by side**:

```
COMP3123_Assignment2/
├── 101560107_comp3123_assignment2_backend/    ← docker-compose.yml lives here
└── 101560107_comp3123_assignment2_reactjs/
```

```bash
cd 101560107_comp3123_assignment2_backend
cp .env.example .env          # then set JWT_SECRET and MONGO_EXPRESS_PASSWORD
docker compose up --build
```

| Service | URL |
| --- | --- |
| React frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| Health check | http://localhost:5000/health |
| mongo-express (DB viewer, basic auth from `.env`) | http://localhost:8085 |
| MongoDB | internal only (`mongodb://mongo:27017`) — not published to the host |

Stop with `docker compose down` (add `-v` to also delete the database, uploads and logs volumes).

Compose details:
- The backend connects to MongoDB by **service name**: `mongodb://mongo:27017/comp3123_assignment2`.
- No secrets are written in `docker-compose.yml` or the Dockerfiles — `JWT_SECRET` and the mongo-express password come from `.env`, and Compose refuses to start if they are missing.
- Named volumes: `mongo_data` (database), `uploads_data` (profile pictures), `backend_logs` (log files).
- Health checks: MongoDB (`ping`), backend (`GET /health`); the backend waits for a healthy MongoDB and the frontend waits for a healthy backend.
- MongoDB is deliberately not exposed on the host. Ports 5000/8085 were chosen to avoid clashing with other local projects using 8080/8081/27017.

### Option B — Run locally without Docker

Requires Node.js 20+ and a running MongoDB.

```bash
npm install
cp .env.example .env          # set MONGODB_URI and JWT_SECRET
npm run dev                   # nodemon, or: npm start
```

The API runs on http://localhost:5000. Start the frontend with `npm run dev` in the frontend repo (http://localhost:5173).

## 5. Environment variables

| Variable | Required | Example | Description |
| --- | --- | --- | --- |
| `PORT` | no | `5000` | API port |
| `MONGODB_URI` | yes | `mongodb://localhost:27017/comp3123_assignment2` | MongoDB connection string (Compose overrides it with the `mongo` service) |
| `JWT_SECRET` | yes | 96 random hex chars | JWT signing secret, at least 32 characters |
| `JWT_EXPIRES_IN` | no | `1h` | Token lifetime |
| `CORS_ORIGIN` | yes | `http://localhost:5173,http://localhost:3000` | Allowed frontend origin(s), comma separated; `*` is rejected at startup |
| `AUTH_RATE_LIMIT_MAX` | no | `10` | Max login failures / signups per window per IP |
| `AUTH_RATE_LIMIT_WINDOW_MINUTES` | no | `15` | Window for the auth limits |
| `API_RATE_LIMIT_MAX` | no | `300` | Max requests to `/api/*` per 15 min per IP |
| `MAX_UPLOAD_MB` | no | `2` | Max profile picture size |
| `LOG_LEVEL` | no | `info` | winston log level |
| `MONGO_EXPRESS_USER` / `MONGO_EXPRESS_PASSWORD` | Compose only | `admin` / … | Basic-auth login for mongo-express |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## 6. API reference

Base URL: `http://localhost:5000`. All responses are JSON. Errors always look like:

```json
{ "status": "error", "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Please provide a valid email address" }] }
```

| # | Method | Endpoint | Auth | Success | Description |
| --- | --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/user/signup` | – | 201 | Register |
| 2 | POST | `/api/v1/user/login` | – | 200 | Login with **username + password** or **email + password**, returns JWT |
| 3 | GET | `/api/v1/emp/employees` | JWT | 200 | List the caller's employees |
| 4 | POST | `/api/v1/emp/employees` | JWT | 201 | Create (JSON or multipart with `profile_picture`) |
| 5 | GET | `/api/v1/emp/employees/{eid}` | JWT | 200 | One employee (owner only) |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | JWT | 200 | Update (JSON or multipart, partial updates allowed) |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | JWT | 204 | Delete (also deletes the picture file) |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | JWT | 200 | **New** — search the caller's employees |
| – | GET | `/health` | – | 200 / 503 | Health check |

### Signup — `POST /api/v1/user/signup`
```json
{ "username": "alice", "email": "alice@example.com", "password": "Password123" }
```
Rules: username 3–30 chars (letters, numbers, `_`, `.`); valid email; password 8–64 chars with at least one letter and one number.
`201` → `{ "status": "success", "message": "User registered successfully", "user": { "id": "...", "username": "alice", "email": "alice@example.com", "created_at": "..." } }`
Errors: `400` validation, `409` username/email already exists, `429` too many signups.

### Login — `POST /api/v1/user/login`
```json
{ "email": "alice@example.com", "password": "Password123" }
{ "username": "alice", "password": "Password123" }
```
`200` → `{ "status": "success", "message": "Login successful", "token": "<jwt>", "expires_in": "1h", "user": { ... } }`
Errors: `400` missing fields, `401` invalid credentials (same message for unknown user and wrong password), `429` too many failed attempts.

### Create employee — `POST /api/v1/emp/employees`
`Content-Type: multipart/form-data` (to include a picture) or `application/json`:

| Field | Example |
| --- | --- |
| `first_name` | John |
| `last_name` | Doe |
| `email` | john.doe@example.com |
| `position` | Software Developer |
| `department` | Engineering |
| `salary` | 85000 |
| `date_of_joining` | 2024-03-15 |
| `profile_picture` (file, optional) | JPEG / PNG / WebP, ≤ 2 MB |

`201` →
```json
{ "status": "success", "message": "Employee created successfully",
  "employee": { "_id": "6b08...", "first_name": "John", "last_name": "Doe", "email": "john.doe@example.com",
    "position": "Software Developer", "salary": 85000, "date_of_joining": "2024-03-15T00:00:00.000Z",
    "department": "Engineering", "profile_picture": "/uploads/3f0c2a9e-....png", "user": "6b07...",
    "created_at": "...", "updated_at": "..." } }
```
The picture is then available at `http://localhost:5000/uploads/3f0c2a9e-....png`.

### Update employee — `PUT /api/v1/emp/employees/{eid}`
Send only the fields to change. Multipart requests may include a new `profile_picture` (the old file is deleted
after the update succeeds). Send `remove_profile_picture=true` to remove the current picture.

### Search — `GET /api/v1/emp/employees/search?department=engin&position=dev`
- `department` and/or `position` (at least one, max 50 chars each) — otherwise `400`.
- Case-insensitive **partial** match, user input is regex-escaped (searching `.*` matches literally).
- Only the caller's own employees are searched. No matches → `200` with `"employees": []`.
- The route is declared **before** `/employees/:eid` so `search` is not treated as an id.

```json
{ "status": "success", "message": "Search completed",
  "filters": { "department": "engin", "position": "dev" }, "count": 2, "employees": [ ... ] }
```

### Delete — `DELETE /api/v1/emp/employees?eid=6b08...`
`204 No Content`. `400` if `eid` is missing/invalid, `403` if it belongs to someone else, `404` if it does not exist.

### Health — `GET /health`
```json
{ "status": "ok", "database": "connected", "databaseName": "comp3123_assignment2",
  "uptimeSeconds": 16, "timestamp": "2026-11-26T11:49:25.392Z" }
```
Returns `503` with `"status": "unavailable"` when MongoDB is disconnected.

### Status codes used
`200` OK · `201` Created · `204` Deleted · `400` validation / bad id / bad file / malformed JSON ·
`401` missing, invalid or expired token / wrong credentials · `403` employee belongs to another user ·
`404` employee or route not found · `409` duplicate user / duplicate employee email · `429` rate limited · `500` server error (generic message, details only in the log).

## 7. Authentication & authorization

1. `POST /signup` stores the password as a **bcrypt hash** (12 rounds); the hash is excluded from all queries/responses (`select: false`).
2. `POST /login` returns a JWT signed with `JWT_SECRET` containing only `userId` and `username` (expires after `JWT_EXPIRES_IN`).
3. Every `/api/v1/emp/*` request must send `Authorization: Bearer <token>`. Missing, invalid or expired tokens → `401`.
4. The employee owner is **always** taken from the token (`req.user.id`). A `user` field in the body is rejected.
5. Ownership is checked for every single-employee operation: the employee is loaded by id → `404` if it doesn't exist,
   `403` if `employee.user !== req.user.id`. List and search queries always filter by `{ user: req.user.id }`, and the
   delete query also includes the owner. Changing the id in the URL cannot reach another user's data.

## 8. Security summary

| Measure | Details |
| --- | --- |
| Helmet | Sets security headers (`X-Content-Type-Options`, `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, etc.) to reduce XSS, clickjacking and MIME-sniffing attacks. `Cross-Origin-Resource-Policy` is relaxed to `cross-origin` **only for `/uploads`** so the React app (another origin) can display pictures. |
| CORS | Only origins listed in `CORS_ORIGIN` get CORS headers (no wildcard). Allows `Authorization` and `Content-Type` headers and `GET/POST/PUT/DELETE`. |
| Rate limiting | Login: 10 **failed** attempts / 15 min / IP. Signup: 10 / 15 min / IP. All `/api`: 300 / 15 min. Exceeding returns `429` with a JSON message and `RateLimit` headers. |
| Passwords | bcrypt hash, never returned or logged. |
| Validation | express-validator on every body, param and query; Mongo ObjectIds checked; malformed JSON → 400; body size limit 100 kb. |
| Uploads | Only JPEG/PNG/WebP, max 2 MB, one file. Server picks a random UUID filename + extension (no client filename → no path traversal/overwrite). The first bytes are checked so a renamed script/HTML is rejected. Rejected or orphaned files are deleted. Files are served with `nosniff` and no directory listing. |
| Search | User input is regex-escaped (no ReDoS / regex injection), length-limited. |
| Secrets | Only in `.env` (git-ignored). `.env.example` documents variables. App refuses to start with a missing/short `JWT_SECRET` or `CORS_ORIGIN=*`. |
| Errors | Central handler, consistent JSON, no stack traces to clients. |
| Docker | Backend runs as the non-root `node` user; MongoDB not published to the host. |

## 9. Logging

- Location: `logs/app.log` (all events) and `logs/error.log` (errors only); in Docker they are in the `backend_logs` volume
  (`docker compose exec backend cat logs/app.log`). Also printed to the console (`docker compose logs backend`).
- Format: one JSON object per line with `timestamp`, `level`, `message` and details.
- Logged: server startup, MongoDB connection, every request (method, path, status, duration, user id, IP),
  signups, successful/failed logins, validation failures, authorization failures (403), rejected uploads,
  rate-limit hits, created/updated/deleted employees, searches and server errors.
- **Never logged:** passwords, JWTs, the JWT secret, request headers or bodies. A redaction filter also replaces any
  field named like `password`, `token`, `authorization` or `secret`.
- Logs are git-ignored; see [`docs/sample-app.log`](docs/sample-app.log) for a real sample.

## 10. Testing

- **Postman:** import [`postman/COMP3123_Assignment2.postman_collection.json`](postman/COMP3123_Assignment2.postman_collection.json).
  Run the folders in order — login requests store `tokenA` / `tokenB` and create requests store `eid` automatically.
  Upload requests use the sample files in [`postman/test-files/`](postman/test-files/) (`employee_photo.png`,
  `new_photo.png`, `resume.pdf`): copy them into your Postman working directory (Settings → General → Working
  directory, usually `~/Postman/files`), or re-select the file in the request's Body tab. Folders: Health, Users,
  Employees CRUD, Search, Access control (user B vs A → 403), Delete, Errors & rate limiting.
- **Covered cases:** signup success/duplicate/invalid, login by email and by username, wrong password, missing token,
  invalid token, create JSON and multipart, invalid data, wrong file type, fake image, file too large, list, search
  (department, position, both, no match, no params, regex characters), get/update/delete own, cross-user 403,
  not found 404, invalid id 400, delete 204, malformed JSON, unknown route, CORS allowed/blocked origin, 429.
- **Two-user test:** users A and B each create employees; A only sees/searches A's employees and gets 403 for B's
  employee id on GET/PUT/DELETE (and vice versa).

## 11. Sample test credentials (non-sensitive, local only)

Create them with the signup page or Postman — they are not real accounts:

| User | Username | Email | Password |
| --- | --- | --- | --- |
| A | `demo_alice` | `alice@example.com` | `Password123` |
| B | `demo_bob` | `bob@example.com` | `Password456` |

## 12. Known limitations

- Rate-limit counters are kept in memory, so they reset when the backend restarts and are not shared between instances.
- Pictures are stored on local disk (a Docker volume). A cloud deployment with an ephemeral disk would need object storage (S3, Cloudinary, etc.).
- JWTs are stateless: logging out removes the token on the client, but a copied token stays valid until it expires (1 h by default).
- The frontend stores the token in `localStorage` (see the frontend README for the trade-offs).
