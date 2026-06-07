const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const State = require("../state.js");

const root = path.resolve(__dirname, "..");

function sampleTrip() {
  return State.normalizeState({
    tripName: "Test trip",
    baseCurrency: "CNY",
    totalBudget: 1000,
    dailyBudget: 300,
    days: 3,
    members: [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
      { id: "c", name: "C" }
    ],
    expenses: [
      { id: "e1", title: "Hotel", category: "lodging", amount: 300, currency: "CNY", payerId: "a", participants: ["a", "b", "c"] },
      { id: "e2", title: "Dinner", category: "food", amount: 90, currency: "CNY", payerId: "b", participants: ["a", "b"] },
      { id: "e3", title: "Ticket", category: "tickets", amount: 60, currency: "CNY", payerId: "c", participants: ["c"] }
    ]
  });
}

test("splits expenses by payer and participants", () => {
  const summary = State.summarize(sampleTrip());
  const balances = Object.fromEntries(summary.byMember.map((member) => [member.memberId, member.balance]));
  assert.equal(summary.total, 450);
  assert.equal(balances.a, 155);
  assert.equal(balances.b, -55);
  assert.equal(balances.c, -100);
});

test("produces minimal settlement suggestions", () => {
  const transfers = State.settlementSuggestions(sampleTrip());
  assert.deepEqual(transfers, [
    { fromId: "c", from: "C", toId: "a", to: "A", amount: 100 },
    { fromId: "b", from: "B", toId: "a", to: "A", amount: 55 }
  ]);
});

test("summarizes budget totals and categories", () => {
  const summary = State.summarize(sampleTrip());
  assert.equal(summary.totalBudget, 1000);
  assert.equal(summary.budgetRemaining, 550);
  assert.equal(summary.dailyBudgetRemaining, 450);
  assert.equal(summary.averagePerDay, 150);
  assert.equal(summary.perPersonAverage, 150);
  assert.equal(summary.byCategory.lodging, 300);
  assert.equal(summary.byCategory.food, 90);
  assert.equal(summary.byCategory.tickets, 60);
});

test("round-trips import and export data", () => {
  const exported = State.exportTrip(sampleTrip());
  const imported = State.importTrip(exported);
  assert.equal(imported.tripName, "Test trip");
  assert.equal(imported.members.length, 3);
  assert.equal(imported.expenses.length, 3);
  assert.equal(State.summarize(imported).total, 450);
});

test("rejects invalid import JSON", () => {
  assert.throws(() => State.importTrip("{bad"), /有效 JSON/);
});

test("includes PWA hooks and cached shell assets", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  assert.match(html, /rel="manifest"/);
  assert.match(app, /navigator\.serviceWorker\.register\("sw\.js"\)/);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.icons[0].src, "icons/icon.svg");
  ["index.html", "styles.css", "app.js", "state.js", "manifest.webmanifest", "icons/icon.svg"].forEach((asset) => {
    assert.match(sw, new RegExp(asset.replace(".", "\\.")));
  });
});
