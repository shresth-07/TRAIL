# Auth API

Minimal Node.js Express authentication API with JWT, supporting user and admin roles.

## Quickstart

- Install deps: `npm install`
- Configure environment in `.env` (defaults provided):
  - `PORT=3000`
  - `JWT_SECRET=dev-secret-change-me`
  - `TOKEN_EXPIRES_IN=2h`
  - `ALLOW_ADMIN_SIGNUP=true` (allow creating admins at registration)
- Start:
  - Dev: `npm run dev`
  - Prod: `npm run start`

## Data Storage

- Uses a simple JSON file at `data/db.json` for users. Do not use in production.

## Endpoints

- `GET /health` — Health check
- `POST /auth/register` — Register user or admin
  - Body: `{ "email": string, "password": string, "role"?: "admin" | "user" }`
  - Returns: `{ token, user: { id, email, role } }`
  - Admin creation requires `ALLOW_ADMIN_SIGNUP=true`. Otherwise role defaults to `user`.
- `POST /auth/login` — Login
  - Body: `{ "email": string, "password": string }`
  - Returns: `{ token, user: { id, email, role } }`
- `GET /me` — Get current user
  - Header: `Authorization: Bearer <token>`
  - Returns: `{ user: { id, email, role, iat, exp } }`
- `GET /admin/overview` — Admin-only overview
  - Header: `Authorization: Bearer <token>`
  - Returns user counts `{ totalUsers, admins, users }`

## Examples

Register user:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user1@example.com","password":"pass1234"}'
```

Login:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user1@example.com","password":"pass1234"}'
```

Use token:

```bash
TOKEN="<paste token>"
curl http://localhost:3000/me -H "Authorization: Bearer $TOKEN"
```

Register admin (if allowed):

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin1@example.com","password":"pass1234","role":"admin"}'
```

Admin route:

```bash
curl http://localhost:3000/admin/overview -H "Authorization: Bearer $TOKEN"
```
