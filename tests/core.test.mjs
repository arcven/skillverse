import test from "node:test";
import assert from "node:assert/strict";
import { missions, missionById } from "../src/content/missions.js";
import { createRun, freshSave, normalizeSave, progression, validateMission } from "../src/core/progress.js";
import { business, marketing, inventory } from "../src/core/simulations.js";
import { calculate, evaluateCell, formulaMatches } from "../src/core/spreadsheet.js";
import { focusWindow, openWindow } from "../src/os/desktop.js";
import { sheetRows } from "../src/os/apps.js";

const launch = { product: "notebook", units: "100", price: "320", ads: "2400", fixed: "2000" };
const report = {
  E2: "=B2*C2", E3: "=B3*C3", F2: "=B2*D2", F3: "=B3*D3",
  E5: "=SUM(E2:E3)", F5: "=SUM(F2:F3)", E6: "=E5-F5-B6"
};
const formulas = { D2: "=SUM(A2:A5)", D3: "=AVERAGE(A2:A5)", D4: "=MIN(A2:A5)", D5: "=MAX(A2:A5)", D6: "=12*(1+25%)" };
const solutions = {
  "first-startup": { tried: true, fields: launch },
  turnaround: { tried: true, fields: { lease: "small", software: "trim", price: "320" } },
  pricing: { fields: { cost: "160", price: "300", breakEven: "30" } },
  complaints: { fields: { late: "resolve", damaged: "resolve", invoice: "resolve" }, read: ["late", "damaged", "invoice"] },
  marketing: { tried: true, fields: { search: "0", social: "2", email: "5" } },
  inventory: { tried: true, fields: { first: "52", reorder: "76" } },
  "business-report": { cells: report },
  accounting: { fields: { capitalDebit: "Cash", capitalCredit: "Owner equity", capitalAmount: "8000", suppliesDebit: "Supplies",
    suppliesCredit: "Cash", suppliesAmount: "1500", saleDebit: "Cash", saleCredit: "Service revenue", saleAmount: "2400" } },
  organize: { files: [
    { id: "r-folder", name: "Reports", type: "folder", parent: "" }, { id: "p-folder", name: "Planning", type: "folder", parent: "" },
    { id: "report", name: "Quarterly Report.txt", type: "file", parent: "r-folder" },
    { id: "kickoff", name: "kickoff.txt", type: "file", parent: "p-folder" }
  ] },
  "spreadsheet-master": { cells: formulas },
  shortcuts: { shortcuts: ["notes", "files", "calculator"] },
  safety: { fields: { urgent: "mismatch", file: "exe", routine: "safe", action: "report" }, read: ["urgent", "file", "routine"] },
  presentation: { design: [
    { type: "text", text: "Launch", size: 30, color: "#f8fafc", x: 8, y: 14 },
    { type: "text", text: "Join us Friday at noon", size: 18, color: "#f8fafc", x: 8, y: 57 },
    { type: "rectangle", x: 63, y: 24, size: 36, color: "#8b5cf6" }
  ] },
  project: { fields: { designDay: "1", designOwner: "ravi", buildDay: "2", buildOwner: "kim",
    reviewDay: "5", reviewOwner: "ravi" }, events: [{ title: "Launch deadline", date: "2030-06-07" }] },
  "final-ceo": { tried: true, fields: { ...launch, late: "resolve" }, read: ["late"], cells: { B2: "32000", B3: "13600", B4: "63600" } }
};

function solve(mission) {
  const run = createRun(mission);
  const example = structuredClone(solutions[mission.id]);
  return { ...run, ...example, cells: { ...run.cells, ...example.cells } };
}

for (const mission of missions) {
  test(mission.title + " rejects an empty run and accepts a valid solution", () => {
    const save = freshSave();
    assert.equal(validateMission(save, mission, createRun(mission)).passed, false);
    const result = validateMission(save, mission, solve(mission));
    assert.deepEqual(result.objectives.filter(item => !item.pass), []);
    assert.equal(result.xp, mission.xp);
    assert.equal(validateMission(save, mission, solve(mission)).xp, 0);
  });
}

test("deterministic business ledgers keep profit, inventory and cash distinct", () => {
  const input = { ...launch, units: "140", ads: "0" };
  const result = business(input);
  assert.equal(result.sold, 102);
  assert.equal(result.unsold, 38);
  assert.equal(result.revenue, 32640);
  assert.equal(result.cogs, 14280);
  assert.equal(result.profit, 16360);
  assert.equal(result.cashFlow, 11040);
  assert.equal(result.inventoryValue, 5320);
  assert.equal(result.closingCash + result.inventoryValue, 50000 + result.profit);
  assert.deepEqual(business(input), result);
  assert.match(business({ ...launch, product: "kit", units: "500" }).error, /exceed/);
  for (const units of ["", "-1", "2.5", "Infinity", "0x10", false]) assert.ok(business({ ...launch, units }).error);
  assert.ok(business({ ...launch, product: "constructor" }).error);
});

test("campaign and stock simulation show limits and opportunity cost", () => {
  const result = marketing({ search: "0", social: "2", email: "5" });
  assert.equal(result.spend, 2400);
  assert.equal(result.customers, 75);
  assert.equal(result.cac, 32);
  assert.equal(result.net, 4725);
  assert.ok(marketing({ search: "20", social: "20", email: "20" }).error);
  assert.equal(inventory({ first: "40", reorder: "70" }).missed, 18);
  assert.equal(inventory({ first: "60", reorder: "70" }).leftover, 2);
});

test("spreadsheet evaluates references, functions, arithmetic, circular references and errors", () => {
  const cells = { A1: "2", A2: "5", A3: "word", B1: "=SUM(A1:A3) * 25%", B2: "= B1 + 1",
    B3: "=B4", B4: "=B3", C2: "=AVERAGE(A1:A3)", C3: "=MAX(A1:A2)-MIN(A1:A2)" };
  assert.equal(evaluateCell(cells, "B1"), 1.75);
  assert.equal(evaluateCell(cells, "B2"), 2.75);
  assert.equal(evaluateCell(cells, "C2"), 3.5);
  assert.equal(evaluateCell(cells, "C3"), 3);
  assert.throws(() => evaluateCell(cells, "B3"), /Circular/);
  assert.throws(() => calculate("1/0"), /divide by zero/);
  assert.equal(calculate("-(2+3) × 6 + 50%"), -29.5);
  assert.equal(formulaMatches({ A1: "15" }, "A1", 15), false);
  assert.equal(formulaMatches({ A1: "=15" }, "A1", 15, "SUM"), false);
});

test("filters and sort preserve worksheet references", () => {
  const run = { cells: { B2: "22", B3: "2", B4: "13" }, sheetFilter: "2", sheetSort: "B" };
  assert.deepEqual(sheetRows(run), [1, 3, 2]);
  assert.deepEqual(sheetRows({ ...run, sheetDescending: true }), [1, 2, 3]);
});

test("progress derives XP and all badge and skill unlocks from completed missions", () => {
  const save = freshSave();
  assert.equal(progression(save).level, 1);
  for (const mission of missions) validateMission(save, mission, solve(mission), new Date(2026, 11, 8, 12));
  const stats = progression(save);
  assert.equal(stats.xp, missions.reduce((sum, mission) => sum + mission.xp, 0));
  assert.equal(stats.badges.length, 9);
  assert.equal(stats.completed.length, 15);
  assert.equal(save.activity["2026-12-08"], 15);
  assert.equal(stats.skillCounts.Creativity, 1);
});

test("save import rejects bad versions and repairs malformed nested values", () => {
  assert.throws(() => normalizeSave({ version: 9 }), /supported/);
  const save = freshSave();
  save.profile = { name: "  Player ✨  ", avatar: "invalid" };
  save.completed = { "first-startup": "2026-12-08", bogus: "2026-12-08", "final-ceo": "2026-02-30" };
  save.runs["spreadsheet-master"] = { cells: { A2: "5000", D2: "=SUM(A2:A5)" }, windows: [{ app: "spreadsheet", x: -100 }],
    files: [{ id: "x", type: "folder", name: "Circular", parent: "x" }] };
  const normalized = normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(normalized.profile.name, "Player ✨");
  assert.equal(normalized.profile.avatar, "🪐");
  assert.deepEqual(normalized.completed, { "first-startup": "2026-12-08" });
  assert.equal(normalized.runs["spreadsheet-master"].cells.A2, "12");
  assert.equal(normalized.runs["spreadsheet-master"].cells.D2, "=SUM(A2:A5)");
  assert.equal(normalized.runs["spreadsheet-master"].windows[0].x, 0);
  assert.equal(normalized.runs["spreadsheet-master"].files[0].parent, "");
});

test("window opening, restoring and raising preserve a single state per app", () => {
  const run = createRun(missionById.organize);
  openWindow(run, "files", 900);
  openWindow(run, "notes", 900);
  focusWindow(run, "files");
  assert.ok(run.windows[0].z > run.windows[1].z);
  run.windows[0].state = "minimized";
  openWindow(run, "files", 900);
  assert.equal(run.windows.length, 2);
  assert.equal(run.windows[0].state, "normal");
});
