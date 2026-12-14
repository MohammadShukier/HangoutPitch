# API endpoints

The API runs at `http://localhost:3000` by default. The README explains which address to use on a phone or emulator. Request and response bodies are JSON.

Protected routes need the token from POST /auth in this header:

```
Authorization: Bearer <token>
```

Every error has the same shape:

```json
{ "error": "Outing not found." }
```

## Endpoints

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| GET | / | Public | none | 200 `{ message }` | none |
| POST | /users | Public | `{ name, email, password }` | 201 the new user `{ id, name, email }` | 400, 409 |
| POST | /auth | Public | `{ email, password }` | 200 `{ token, user }` | 400, 401 |
| GET | /auth/me | Token | none | 200 the logged in user `{ id, name, email }` | 401 |
| GET | /outings | Token | none | 200 all outings, newest date first | 401 |
| GET | /outings/:id | Token | none | 200 one outing | 400, 401, 404 |
| POST | /outings | Token | outing fields | 201 the new outing | 400, 401 |
| PATCH | /outings/:id | Token | one or more outing fields | 200 the updated outing | 400, 401, 403, 404 |
| DELETE | /outings/:id | Token | none | 204 no body | 400, 401, 403, 404 |
| PUT | /outings/:id/response | Token | `{ response }` | 200 the outing with the new RSVP | 400, 401, 404 |

Any route can also return 400 "Invalid JSON body." when the JSON can't be read, 413 when the body is too large, and 500 "Internal server error." when something unexpected goes wrong.

## What the error codes mean

- 400: the body failed the Zod check (the message is the first problem, for example "Title must be at least 3 characters."), the body has a field that isn't allowed, or the ID in the path is not a positive whole number.
- 401: no token, a wrong or expired token, or a wrong email or password on login.
- 403: the outing belongs to another user. The message is "You can only change your own outings."
- 404: there is no outing with this ID.
- 409: an account with this email already exists.

## Fields

Register (POST /users):

- `name`: text, 2 to 50 characters
- `email`: a valid email, saved in lowercase, must not be used by another account
- `password`: 8 to 80 characters, only the bcrypt hash is saved

Login (POST /auth) takes `email` and `password` with the same rules.

Outing (POST /outings and PATCH /outings/:id):

- `title`: text, 3 to 60 characters, required
- `type`: Hike, Food, Game night, Beach, Movie or Other, required
- `location`: text, up to 80 characters, required
- `estimatedCost`: number from 0 to 10000, default 0
- `date`: text in the format YYYY-MM-DD, must be a real date, required
- `status`: Idea, Voting or Confirmed, default Idea
- `notes`: text, up to 300 characters, default empty

On PATCH every field is optional, but at least one has to be sent.

RSVP (PUT /outings/:id/response):

- `response`: going, maybe or cant

The schemas use `z.strictObject`, so fields like `createdById` or `userId` in the body are rejected with 400. The creator of an outing and the user of an RSVP always come from the token (`req.user.id`).

## Outing shape

GET, POST, PATCH and PUT all return outings in the same shape. Password hashes are never returned.

```json
{
    "id": 1,
    "title": "Sunday hike",
    "type": "Hike",
    "location": "Riverside trail",
    "estimatedCost": 0,
    "date": "2026-12-20T00:00:00.000Z",
    "status": "Idea",
    "notes": "",
    "createdAt": "2026-12-14T10:00:00.000Z",
    "createdById": 1,
    "createdBy": { "id": 1, "name": "Alice" },
    "responses": [
        {
            "id": 1,
            "response": "going",
            "outingId": 1,
            "userId": 1,
            "user": { "id": 1, "name": "Alice" }
        }
    ]
}
```

## Example: another user can't change my outing

Alice created outing 1. Bob logs in with POST /auth, copies his token and sends:

```
PATCH http://localhost:3000/outings/1
Authorization: Bearer <Bob's token>
Content-Type: application/json

{ "status": "Confirmed" }
```

The API answers 403 with `{ "error": "You can only change your own outings." }` and nothing changes in the database. DELETE /outings/1 with Bob's token gets the same 403.
