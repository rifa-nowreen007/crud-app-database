-- Database schema for the expense tracker.
-- The database enforces the rules too, as a second line of defence
-- after the validation in server.js.
CREATE TABLE IF NOT EXISTS expenses (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 100),
  amount     REAL    NOT NULL CHECK (amount > 0),
  category   TEXT    NOT NULL CHECK (category IN ('Food','Travel','Bills','Shopping','Other')),
  spent_on   TEXT    NOT NULL CHECK (spent_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
