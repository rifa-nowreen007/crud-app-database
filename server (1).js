const express = require("express");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

// ---------- Database ----------
// DB_FILE lets the tests use a throwaway database.
const db = new Database(process.env.DB_FILE || path.join(__dirname, "data.db"));
db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

const CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Other"];

// ---------- Validation (runs BEFORE anything is stored) ----------
// Returns { error } or { value } with a cleaned-up record.
function validate(body) {
  if (!body || typeof body !== "object") return { error: "Request body must be JSON" };

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 1 || title.length > 100)
    return { error: "title is required and must be 1 to 100 characters" };

  const amount = body.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > 10000000)
    return { error: "amount must be a number greater than 0" };

  if (!CATEGORIES.includes(body.category))
    return { error: `category must be one of: ${CATEGORIES.join(", ")}` };

  const date = body.spent_on;
  const valid =
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    new Date(date + "T00:00:00Z").toISOString().slice(0, 10) === date; // rejects 2026-02-31
  if (!valid) return { error: "spent_on must be a real date in YYYY-MM-DD format" };

  return { value: { title, amount: Math.round(amount * 100) / 100, category: body.category, spent_on: date } };
}

// ---------- API ----------
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public"))); // the frontend

const getOne = db.prepare("SELECT * FROM expenses WHERE id = ?");

app.get("/api/expenses", (req, res) => {
  res.json(db.prepare("SELECT * FROM expenses ORDER BY spent_on DESC, id DESC").all());
});

app.get("/api/expenses/:id", (req, res) => {
  const row = getOne.get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: "Expense not found" });
  res.json(row);
});

app.post("/api/expenses", (req, res) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  const info = db
    .prepare("INSERT INTO expenses (title, amount, category, spent_on) VALUES (@title, @amount, @category, @spent_on)")
    .run(value);
  res.status(201).json(getOne.get(info.lastInsertRowid));
});

app.put("/api/expenses/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!getOne.get(id)) return res.status(404).json({ error: "Expense not found" });
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  db.prepare("UPDATE expenses SET title=@title, amount=@amount, category=@category, spent_on=@spent_on WHERE id=@id")
    .run({ ...value, id });
  res.json(getOne.get(id));
});

app.delete("/api/expenses/:id", (req, res) => {
  const info = db.prepare("DELETE FROM expenses WHERE id = ?").run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: "Expense not found" });
  res.status(204).send();
});

app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`App running at http://localhost:${PORT}`));
}
module.exports = app;
