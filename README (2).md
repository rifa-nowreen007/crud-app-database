# CRUD App on a Database: Expense Tracker

A small full-stack app. An HTML/JavaScript frontend talks to an Express API, and the API stores data in a SQLite database file. Changes survive a server restart.

## How to run

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Open **http://localhost:3000** in your browser. To use another port: `PORT=4000 npm start`.

The database file `data.db` is created automatically on first run. To start fresh, stop the server and delete `data.db`.

To run the automated checks: `npm test` (uses a temporary database, so your data is not touched).

## What it does

- Add, view, edit and delete expenses from the web page.
- The page shows a running total.
- Error messages from the server (for example "amount must be a number greater than 0") appear on the page.

## Database schema

The schema is in `schema.sql`. One table, `expenses`:

| Column       | Type    | Rule                                                      |
|--------------|---------|-----------------------------------------------------------|
| `id`         | INTEGER | Primary key, auto-increment                               |
| `title`      | TEXT    | Required, 1 to 100 characters                             |
| `amount`     | REAL    | Required, greater than 0                                  |
| `category`   | TEXT    | Required, one of Food, Travel, Bills, Shopping, Other     |
| `spent_on`   | TEXT    | Required, date in `YYYY-MM-DD` format                     |
| `created_at` | TEXT    | Set automatically when the row is created                 |

## API

| Method | Path                | What it does        | Success | Errors   |
|--------|---------------------|---------------------|---------|----------|
| GET    | `/api/expenses`     | List all expenses   | 200     |          |
| GET    | `/api/expenses/:id` | Get one expense     | 200     | 404      |
| POST   | `/api/expenses`     | Create an expense   | 201     | 400      |
| PUT    | `/api/expenses/:id` | Replace an expense  | 200     | 400, 404 |
| DELETE | `/api/expenses/:id` | Delete an expense   | 204     | 404      |

Example:

```bash
curl -X POST http://localhost:3000/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"title":"Bus pass","amount":450,"category":"Travel","spent_on":"2026-01-02"}'
```

## Input validation

Input is checked in `server.js` **before** anything is stored. The server rejects:

- an empty or over-long title
- an amount that is not a number, or is zero or negative
- a category outside the allowed list
- a date that is not real (for example `2026-02-31`) or not in `YYYY-MM-DD` format
- malformed JSON

Rejected requests get a `400` response with a clear message and nothing is saved. The database has matching `CHECK` rules in `schema.sql` as a second safety net.

## Decisions I made

- **SQLite**: a real database with no server to install. It is a single file, so the project is easy to run and review.
- **Validation on the server, not just the browser**: browser checks can be bypassed (for example with curl), so the server is the one that must be strict.
- **Frontend uses `textContent`** to show stored text, so a title like `<script>` is displayed as text and cannot run as code.
- **Prepared statements** (`?` and `@name` placeholders) are used for every query, which prevents SQL injection.
- **Frontend and API in one project**: Express serves the page from `public/`, so there is one command to run and no CORS setup.
- **`data.db` is in `.gitignore`**, because data files do not belong in the repo.

## Files

```
server.js        Express API, validation and database access
schema.sql       Database schema
public/index.html  The frontend
test.js          Automated checks
package.json
README.md
```
