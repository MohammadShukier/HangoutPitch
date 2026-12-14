# HangoutPitch API

Express API for the HangoutPitch app. Users, outings and RSVPs are stored in PostgreSQL on Supabase using Prisma. Passwords are hashed with bcrypt, and the outing routes need a JWT from login.

## Setup

Use Node.js 24. Open a terminal in this folder and install the dependencies.

```
npm install
cp .env.example .env
```

Fill in `.env`:

- `DATABASE_URL`: your Supabase Session pooler connection string with port 5432. Put your database password in it, and URL encode characters like @ or # in the password.
- `JWT_SECRET`: a long random string, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `PORT`: 3000 by default.

Create the tables, generate the Prisma Client and start Express.

```
npx prisma db push
npx prisma generate
npm run dev
```

`db push` creates the tables from `prisma/schema.prisma` without migration history. `generate` creates the Prisma Client in `generated/prisma`, which is gitignored, so it has to be run after every fresh clone.

The API runs at `http://localhost:3000`. `GET /` returns `{"message":"HangoutPitch API is running!"}`.

## Endpoints

All endpoints with their bodies and status codes are listed in [docs/api.md](../docs/api.md). The database diagram is in [docs/database.md](../docs/database.md).

## Files

- `server.js`: the Express app, mounts the routes and the error handler
- `routes/users.js`: POST /users to register
- `routes/auth.js`: POST /auth to log in and GET /auth/me
- `routes/outings.js`: the outing routes and the RSVP route
- `middleware/auth.js`: checks the Bearer token and loads the user into `req.user`
- `middleware/validation.js`: checks the request body with a Zod schema
- `middleware/errorHandler.js`: bad JSON, bodies that are too large and unexpected errors
- `lib/prismaClient.js`: the Prisma Client with the PostgreSQL adapter
- `prisma/schema.prisma`: the User, Outing and Response models
