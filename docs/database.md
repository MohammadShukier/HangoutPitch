# Database

The database is PostgreSQL hosted on Supabase. The Prisma schema is in [backend/prisma/schema.prisma](../backend/prisma/schema.prisma).

```mermaid
erDiagram
    User ||--o{ Outing : "creates"
    User ||--o{ Response : "gives"
    Outing ||--o{ Response : "gets"

    User {
        Int id PK
        String name
        String email UK
        String passwordHash
        DateTime createdAt
    }

    Outing {
        Int id PK
        String title
        String type
        String location
        Float estimatedCost
        DateTime date "date only"
        String status
        String notes
        DateTime createdAt
        Int createdById FK
    }

    Response {
        Int id PK
        String response "going, maybe or cant"
        Int outingId FK
        Int userId FK
    }
```

## User and Outing, one to many

Every outing has exactly one creator, saved in `createdById`. One user can create many outings. The field is required, so an outing can't exist without a user. The API uses it for the ownership check: only the user whose id matches `createdById` can edit or delete the outing. If a user is deleted, their outings are deleted too (`onDelete: Cascade`).

## Outing and Response, one to many

An outing has many RSVPs, one for each user who answered. When an outing is deleted its RSVPs are deleted with it (`onDelete: Cascade`), so no RSVP is left pointing to an outing that doesn't exist.

## User and Response, one to many

A user can answer many outings, and each Response row stores one answer. So Response connects users and outings as a many to many relation that also stores the answer. `@@unique([outingId, userId])` makes sure a user has only one RSVP per outing. PUT /outings/:id/response uses this with `upsert`, so a second answer updates the first one instead of adding a new row.

## Other rules

- `email` is `@unique`, so two accounts can't use the same email. The API turns the Prisma error P2002 into a 409 response.
- `estimatedCost` defaults to 0, `status` to "Idea" and `notes` to an empty string.
- `date` uses `@db.Date`, so only the day is stored, without a time.
- The allowed values for type, status and response are checked by Zod in the API, not by the database.

## Commands

Run these inside the backend folder:

```
npx prisma db push
npx prisma generate
```

`db push` creates or updates the tables so they match the schema. `generate` creates the Prisma Client in `backend/generated/prisma`.
