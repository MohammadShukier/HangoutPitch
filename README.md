# HangoutPitch

HangoutPitch is a small mobile app for planning outings with friends. Someone pitches an idea, like a hike, a dinner or a game night, and the others answer with Going, Maybe or Can't. Once enough people are in, the outing can be marked as Confirmed.

This is my individual university project. In Project 1 the app used mock data saved with AsyncStorage. In Project 2 the app talks to my own Express API, which stores users, outings and RSVPs in a PostgreSQL database through Prisma. Register and login are real, with bcrypt password hashing and JWT tokens.

## Tech used

The app (repo root):

- React Native with Expo SDK 58 and Expo Router, written in JavaScript
- Context API for the logged in user, the token and the outings
- Zod for checking the forms

The API (backend folder):

- Node.js 24 and Express 5
- Prisma 7 with the `@prisma/adapter-pg` adapter
- PostgreSQL hosted on Supabase
- bcryptjs for hashing passwords and jsonwebtoken for login tokens
- Zod for checking request bodies

## Folder structure

```
HangoutPitch/
  src/
    app/                screens and routing (Expo Router)
      _layout.jsx       providers and the main Stack
      index.jsx         Welcome
      login.jsx         Login
      register.jsx      Register
      (tabs)/           Home and Profile tabs, plus the login check
      outing/           [id].jsx for details, form.jsx for adding and editing
    components/         reusable parts like buttons, inputs, cards, filters and the outing form
    context/            AuthContext (user and token) and OutingsContext (outings from the API)
    utils/              api.js (every request to the API) and validation.js (Zod schemas)
    constants/          colors and the outing options
  backend/
    server.js           Express app, mounts the routes
    routes/             users.js, auth.js and outings.js
    middleware/         auth.js (token check), validation.js (Zod), errorHandler.js
    lib/                prismaClient.js
    prisma/             schema.prisma
    prisma.config.js    Prisma settings, reads DATABASE_URL
    .env.example        placeholders for the backend settings
  docs/                 API endpoints, database diagram, screen flow and screenshots
  .env.example          placeholder for the API address used by the app
```

## Install

You need Node.js (I used version 24), a Supabase project and the Expo Go app on your phone.

Install the app and the backend separately, they each have their own package.json.

```
npm install
cd backend
npm install
```

## Environment variables

There are two `.env` files, one for the backend and one for the app. Both are gitignored, and each one has a `.env.example` next to it with placeholders.

Backend, in `backend/.env`:

```
cd backend
cp .env.example .env
```

- `DATABASE_URL`: the Supabase Session pooler connection string, with port 5432. In Supabase, click Connect, copy the Session pooler string and put your database password in it. If the password has characters like @ or #, they have to be URL encoded.
- `JWT_SECRET`: a long random string that is used to sign the login tokens. You can make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `PORT`: the port of the API. If it is empty, 3000 is used.

App, in `.env` in the repo root:

```
cp .env.example .env
```

- `EXPO_PUBLIC_API_URL`: the address of the API, for example `http://192.168.1.20:3000`. Which address to use depends on where the app runs, see "API address for a phone or emulator" below.

The app only knows the API address. The database password and the JWT secret stay in `backend/.env` and are never sent to the app.

## Prepare the database

Run these inside the backend folder:

```
npx prisma db push
npx prisma generate
```

`db push` creates the User, Outing and Response tables in the Supabase database from `prisma/schema.prisma`. `generate` creates the Prisma Client in `backend/generated/prisma`. That folder is gitignored, so `generate` has to be run again after a fresh clone and after every change to the schema.

## Start the backend

```
cd backend
npm run dev
```

`npm run dev` restarts the server when a file changes, `npm start` runs it without watching. The terminal shows "Server is Running on port 3000", and opening `http://localhost:3000` in a browser on the PC shows `{"message":"HangoutPitch API is running!"}`.

## Start the app

Open a second terminal in the repo root, the backend has to keep running.

```
npx expo start
```

Then scan the QR code with Expo Go.

`EXPO_PUBLIC_API_URL` is read when Expo starts. After changing it, restart Expo with `npx expo start --clear`.

## API address for a phone or emulator

On a real phone, `localhost` means the phone itself, so the app needs the IP address of the PC that runs the backend.

Physical phone with Expo Go:

1. Connect the phone and the PC to the same Wi-Fi.
2. On the PC, run `ipconfig` and copy the IPv4 Address of the Wi-Fi adapter, for example 192.168.1.20.
3. In the root `.env`, set `EXPO_PUBLIC_API_URL=http://192.168.1.20:3000` and restart Expo with `npx expo start --clear`.
4. The first time the backend starts, Windows Firewall asks if Node.js may use the network. Allow it on private networks. If you missed that popup, open Windows Security, Firewall and network protection, Allow an app through firewall, and tick Private for Node.js. The Wi-Fi also has to be set as a private network in Windows.
5. To check the connection, open `http://192.168.1.20:3000` in the phone's browser. It should show the "API is running" message.

The IP address can change after reconnecting to the Wi-Fi. If the app says "Could not reach the server", run `ipconfig` again and update the `.env`.

Android emulator: use `http://10.0.2.2:3000`. The emulator reaches the PC through 10.0.2.2.

iOS simulator (Mac only): use `http://localhost:3000`.

## Creating test accounts

There are no ready made users, so the accounts are created in the app:

1. Open the app, tap Get started, then "No account? Register".
2. Register the first user, for example Alice, alice@example.com, password Password123. You are logged in right away.
3. Pitch an outing, then log out on the Profile tab.
4. Register a second user, for example Bob, bob@example.com. Bob sees Alice's outing and can set his own RSVP on it, but he does not get the Edit and Delete buttons.

Accounts can also be created with Postman by sending POST /users, see [docs/api.md](docs/api.md).

## Testing environment

I tested the app on a Samsung Galaxy A55 with Android 15 in Expo Go (Expo SDK 58). The backend ran on my Windows 11 PC on the same Wi-Fi, and the database is hosted on Supabase.

## Features

- Welcome, Register and Login screens. Both forms are checked with Zod in the app and again in the API. Every field shows its own error, and server errors like "An account with this email already exists." or "Invalid email or password." are shown under the form.
- Passwords are hashed with bcrypt before they are saved. Login returns a JWT that is valid for one hour, and the app sends it in the Authorization header with every outing request.
- After registering, you are logged in straight away.
- Two tabs, Home and Profile. If nobody is logged in, the tabs, the details screen and the form send you to the login screen.
- The Home screen shows all outings from the database as cards with the type icon, date, location, status, who pitched it and how many people are going. Pull down to refresh the list.
- You can search by title and filter by status (Idea, Voting, Confirmed) and by type (Hike, Food, Game night, Beach, Movie, Other). Search and filters work together.
- There are two empty states, one for when there are no outings at all and one for when nothing matches your search.
- A spinner shows while outings load, while a form is being saved, while an RSVP is saved and while an outing is deleted. If loading fails, a red message with a Try again button is shown.
- The details screen shows everything about an outing (the cost shows as Free when it is 0), the RSVP counts, the list of people with their answers, and buttons to set your own RSVP.
- Adding and editing an outing use the same form. When you create an outing you are marked as going automatically. An alert confirms that the outing was added or saved.
- Only the person who pitched an outing sees the Edit and Delete buttons. The API checks this as well, so another user gets 403 even if they send the request themselves with a different ID.
- Deleting an outing asks for confirmation first.
- The Profile screen shows your name, email and how many outings you created, and has a Log out button that asks before logging you out. Logging out clears the user and the token.
- If the token has expired, the next request gets 401 and the app logs you out and shows the login screen.
- All outings and RSVPs are stored in PostgreSQL, so they are still there after restarting the app and the backend, also when the list is empty.

## Known limitations

- The token is only kept in memory. After closing the app you have to log in again, but the outings are still there because they come from the database.
- The token is valid for one hour. After that you have to log in again.
- The backend only runs locally, so the phone has to be on the same Wi-Fi as the PC.
- The list does not update by itself when someone else changes an outing. Pull down on Home to see the changes.
- Every logged in user sees every outing. There are no separate friend groups or invitations.
- Dates are typed in by hand as YYYY-MM-DD, there is no date picker.
- The status is changed by hand in the edit form. It does not switch to Confirmed on its own.
- You can't change your name or password, or delete your account.
- Unknown API paths get the default Express 404 page instead of a JSON error.

## Docs

- API endpoints: [docs/api.md](docs/api.md)
- Database diagram: [docs/database.md](docs/database.md)
- Screen flow: [docs/screen-flow.md](docs/screen-flow.md)
- Screenshots: [docs/screenshots](docs/screenshots/README.md)
- Backend setup: [backend/README.md](backend/README.md)

## Submitted version

Submitted commit: (fill in)

The ZIP file was made from this same commit, without node_modules, .expo, .env, .git and backend/generated.
