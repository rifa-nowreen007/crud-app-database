// Self-check using a temporary database. Run with: npm test
const os = require("os");
const path = require("path");
const fs = require("fs");
process.env.DB_FILE = path.join(os.tmpdir(), `expenses-test-${Date.now()}.db`);

const app = require("./server");
const assert = require("assert");

const good = { title: "Lunch", amount: 120.5, category: "Food", spent_on: "2026-01-05" };

const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const call = (method, p, body, raw) =>
    fetch(base + p, { method, headers: { "Content-Type": "application/json" }, body: raw ?? (body ? JSON.stringify(body) : undefined) });

  try {
    let r = await call("POST", "/api/expenses", good);
    assert.equal(r.status, 201);
    const created = await r.json();

    r = await call("GET", "/api/expenses/" + created.id);
    assert.equal(r.status, 200);

    r = await call("PUT", "/api/expenses/" + created.id, { ...good, title: "Dinner" });
    assert.equal((await r.json()).title, "Dinner");

    // Validation: bad input is rejected and NOT stored
    const bad = [
      { ...good, title: "   " },
      { ...good, amount: -5 },
      { ...good, amount: "10" },
      { ...good, category: "Gambling" },
      { ...good, spent_on: "2026-02-31" },
      { ...good, spent_on: "05/01/2026" },
    ];
    for (const b of bad) assert.equal((await call("POST", "/api/expenses", b)).status, 400);
    assert.equal((await call("POST", "/api/expenses", null, "{oops")).status, 400);
    assert.equal((await call("PUT", "/api/expenses/" + created.id, { ...good, amount: 0 })).status, 400);

    r = await call("GET", "/api/expenses");
    assert.equal((await r.json()).length, 1);

    assert.equal((await call("GET", "/api/expenses/999")).status, 404);
    assert.equal((await call("PUT", "/api/expenses/999", good)).status, 404);
    assert.equal((await call("DELETE", "/api/expenses/999")).status, 404);

    assert.equal((await call("DELETE", "/api/expenses/" + created.id)).status, 204);
    assert.equal((await call("GET", "/api/expenses/" + created.id)).status, 404);

    console.log("All tests passed");
  } catch (e) {
    console.error("Test failed:", e.message);
    process.exitCode = 1;
  } finally {
    server.close();
    for (const f of [process.env.DB_FILE, process.env.DB_FILE + "-wal", process.env.DB_FILE + "-shm"]) fs.rmSync(f, { force: true });
  }
});
