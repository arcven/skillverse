import { missionById } from "../content/missions.js";
import { COLUMNS, ROWS, shownCell } from "../core/spreadsheet.js";
import { money } from "../core/simulations.js";
import { button, empty, escape, field, icon } from "../ui/components.js";

export const apps = {
  mail: { label: "Mail", icon: "mail", color: "#7cb4ff" },
  spreadsheet: { label: "Spreadsheet", icon: "sheet", color: "#61e4ad" },
  calculator: { label: "Calculator", icon: "calculator", color: "#f5c16b" },
  notes: { label: "Notes", icon: "notes", color: "#f9df8f" },
  files: { label: "File Explorer", icon: "folder", color: "#97b6ff" },
  calendar: { label: "Calendar", icon: "calendar", color: "#ff9dba" },
  tasks: { label: "Task Manager", icon: "tasks", color: "#b899ff" },
  browser: { label: "Browser", icon: "globe", color: "#75e6f5" },
  business: { label: "Business Dashboard", icon: "chart", color: "#67dfb4" },
  design: { label: "Design Studio", icon: "palette", color: "#f4abf1" }
};

const input = (name, value, length = 80, spec = "") =>
  '<input name="' + name + '" value="' + escape(value) + '" maxlength="' + length + '" ' + spec + '>';
const submit = (label, css = "secondary") => '<button class="button compact ' + css + '">' + escape(label) + '</button>';
const form = (name, body, id = "", css = "") => '<form data-form="' + name + '" data-id="' + escape(id) + '" class="' + css + '">' + body + '</form>';
const remove = (action, key, label = "Delete") => button(label, action, "danger compact", key);

export function inbox(mission) {
  return mission?.mail ?? [{
    id: "welcome", from: "Mira · SkillVerse", subject: mission ? "Mission assignment" : "Welcome to SkillOS",
    body: mission?.story ?? "This is your private sandbox. Open a virtual app to practise, or choose a mission from the directory to work on an assignment."
  }];
}

function mail(run, mission) {
  const messages = inbox(mission);
  const active = messages.find(item => item.id === run.selectedMail);
  return '<div class="mail-layout"><nav class="mail-list" aria-label="Fictional inbox">' + messages.map(item =>
    '<button type="button" class="mail-item' + (run.read.includes(item.id) ? "" : " unread") + '" data-action="read-mail" data-id="' + item.id +
    '" aria-pressed="' + (item.id === run.selectedMail) + '"><span>' + escape(item.from) + '</span><strong>' + escape(item.subject) + '</strong><small>' +
    (run.read.includes(item.id) ? "Read" : "Unread") + '</small></button>').join("") + '</nav>' +
    '<article class="mail-message">' + (active ? '<h3>' + escape(active.subject) + '</h3><p class="muted">' + escape(active.from) + '</p><p>' +
      escape(active.body) + '</p>' : empty("Select a fictional message to read it.")) + '</article></div>';
}

export function sheetRows(run) {
  const rows = Array.from({ length: ROWS - 1 }, (_, i) => i + 2).filter(row => !run.sheetFilter ||
    [...COLUMNS].some(column => shownCell(run.cells, column + row).toLowerCase().includes(run.sheetFilter.toLowerCase())));
  if (COLUMNS.includes(run.sheetSort) && run.sheetSort) rows.sort((left, right) => {
    const a = shownCell(run.cells, run.sheetSort + left);
    const b = shownCell(run.cells, run.sheetSort + right);
    if (!a || !b) return a ? -1 : b ? 1 : 0;
    return a.localeCompare(b, undefined, { numeric: true }) * (run.sheetDescending ? -1 : 1);
  });
  return [1, ...rows];
}

function spreadsheet(run) {
  return '<p class="app-hint">Type = to enter a formula. The grid displays results when you leave a cell. Sort and filter change the view while cell references stay fixed.</p>' +
    form("sheet-view", field("Filter rows", input("filter", run.sheetFilter, 80, 'type="search" placeholder="Match a cell"')) +
      field("Sort by", '<select name="sort"><option value="">Row number</option>' + [...COLUMNS].map(column =>
        '<option' + (column === run.sheetSort ? " selected" : "") + '>' + column + '</option>').join("") + '</select>') +
      '<label class="check-field"><input type="checkbox" name="desc"' + (run.sheetDescending ? " checked" : "") + '> Descending</label>' +
      submit("Apply view"), "", "app-form") +
    '<div class="sheet-scroll" tabindex="0" aria-label="Spreadsheet grid"><table class="sheet"><thead><tr><th scope="col">Row</th>' +
    [...COLUMNS].map(column => '<th scope="col">' + column + '</th>').join("") + '</tr></thead><tbody>' +
    sheetRows(run).map(row => '<tr><th scope="row">' + row + '</th>' + [...COLUMNS].map(column => {
      const ref = column + row;
      const value = shownCell(run.cells, ref);
      return '<td><input aria-label="Cell ' + ref + '" data-cell="' + ref + '" data-focus-key="cell-' + ref + '" maxlength="260" spellcheck="false" value="' +
        escape(value) + '" title="' + escape(value) + '"' + (run.locked.includes(ref) ? " readonly" : "") + '></td>';
    }).join("") + '</tr>').join("") + '</tbody></table></div>';
}

function calculator(run) {
  return '<div class="calculator">' + form("calculate",
    field("Expression", '<input name="expression" data-calculator value="' + escape(run.calculator) + '" maxlength="140" inputmode="text" placeholder="(240 + 30) × 12%" autocomplete="off" spellcheck="false">') +
    '<output class="calc-display" aria-live="polite">' + escape(run.calculatorResult || "0") + '</output><div class="calc-pad">' +
    ["Clear", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "%"].map(key =>
      button(key, "calc-key", "secondary", key)).join("") + submit("=", "primary") + '</div>') + '</div>';
}

function notes(run) {
  return '<div class="app-toolbar">' + button("New note", "note-new", "primary compact", "", "plus") + '</div>' +
    (!run.notes.length ? empty("Create your first note.") : run.notes.map(note => '<article class="app-item">' +
      form("note-save", field("Title", input("title", note.title, 100, "required")) + field("Note",
        '<textarea name="body" maxlength="5000" rows="4">' + escape(note.body) + '</textarea>') + submit("Save note"), note.id) +
      remove("note-remove", note.id) + '</article>').join(""));
}

function files(run) {
  const folder = run.files.find(item => item.id === run.folder);
  const siblings = run.files.filter(item => item.parent === run.folder).sort((a,b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === "folder" ? -1 : 1);
  return '<div class="app-toolbar">' + button("Home folder", "file-browse", "secondary compact", "", "folder") +
    (folder ? button("Up one folder", "file-browse", "secondary compact", folder.parent) : "") +
    '<strong class="folder-name">' + escape(folder?.name ?? "Home") + '</strong></div>' +
    form("file-new", field("Name", input("name", "", 80, "required")) + field("Type", '<select name="type"><option value="folder">Folder</option><option value="file">Text file</option></select>') +
      submit("Create", "primary"), "", "app-form") +
    (siblings.length ? siblings.map(item => {
      const destinations = run.files.filter(candidate => candidate.type === "folder" && candidate.id !== item.id);
      return '<article class="app-item file-item"><div class="app-toolbar">' + icon(item.type === "folder" ? "folder" : "notes", 20) +
        '<strong>' + escape(item.name) + '</strong>' + (item.type === "folder" ? button("Open folder", "file-browse", "secondary compact", item.id) : "") +
        remove("file-remove", item.id) + '</div>' +
        form("file-rename", field("Rename " + item.name, input("name", item.name, 80, "required")) + submit("Rename"), item.id, "app-form") +
        form("file-move", field("Move " + item.name + " to folder", '<select name="parent"><option value="">Home</option>' +
          destinations.map(candidate => '<option value="' + escape(candidate.id) + '"' + (candidate.id === item.parent ? " selected" : "") + '>' +
            escape(candidate.name) + '</option>').join("") + '</select>') + submit("Move"), item.id, "app-form") +
        (item.type === "file" ? '<details><summary>File contents</summary>' + form("file-content",
          field("Text contents", '<textarea name="content" maxlength="5000" rows="3">' + escape(item.content) + '</textarea>') + submit("Save contents"), item.id) + '</details>' : "") + '</article>';
    }).join("") : empty("This folder is empty."));
}

function calendar(run, mission) {
  return (mission?.id === "project" ? '<p class="app-hint">Launch week runs Monday 2030-06-03 to Friday 2030-06-07.</p>' : '') +
    form("event-new", field("Title", input("title", "", 100, "required")) + field("Date", '<input name="date" type="date" required' +
      (mission?.id === "project" ? ' value="2030-06-07"' : "") + '>') + submit("Add event", "primary"), "", "app-form") +
    (run.events.length ? [...run.events].sort((a,b) => a.date.localeCompare(b.date)).map(event =>
      '<article class="app-item"><form data-form="event-save" data-id="' + escape(event.id) + '" class="app-form">' +
      field("Event title", input("title", event.title, 100, "required")) + field("Event date", '<input name="date" type="date" required value="' +
        escape(event.date) + '">') + submit("Save event") + '</form>' + remove("event-remove", event.id) + '</article>').join("") :
      empty("No deadlines or appointments scheduled."));
}

const sites = {
  home: ["SkillOS Reference Library", "Select a page to read an in-world reference."],
  business: ["Incubator Handbook", "Profit subtracts the cost of sold inventory and operating expenses. Closing cash subtracts all inventory purchases and adds sales receipts. Both measures are worth tracking."],
  safety: ["Office Safety Bulletin", "Compare unexpected requests with a trusted directory. If a message asks you to hurry, take a moment to verify it through a known channel."],
  sheets: ["Spreadsheet Manual", "Start formulas with =. A range such as A2:A5 includes both endpoints. SUM adds values, AVERAGE calculates their mean, and MIN and MAX find the extremes."]
};
function browser(run) {
  const [title, copy] = sites[run.browserPage] ?? sites.home;
  return '<div class="address">' + icon("lock", 15) + 'skillverse.local/' + escape(run.browserPage) + '</div><div class="app-toolbar">' +
    Object.entries(sites).map(([key, [name]]) => button(key === "home" ? "Library home" : name, "browser-page", "secondary compact", key)).join("") +
    '</div><article class="app-item"><h3>' + title + '</h3><p>' + copy + '</p><p class="muted">Fictional local reference</p></article>';
}

export function objectiveList(mission, run) {
  return '<ul class="objective-list">' + mission.check(run).map(goal =>
    '<li><span class="objective-dot' + (goal.pass ? " done" : "") + '">' + (goal.pass ? icon("check", 14) : "") + '</span><span>' +
    escape(goal.label) + '<small>' + (goal.pass ? "Met" : "To do") + '</small></span></li>').join("") + '</ul>';
}

function tasks(run, mission) {
  return (mission ? objectiveList(mission, run) + button("Check mission", "check-mission", "primary compact", "", "check") : "") +
    '<h3>Personal checklist</h3>' + form("task-new", field("Task", input("title", "", 100, "required")) + submit("Add task"), "", "app-form") +
    (run.tasks.length ? run.tasks.map(task => '<article class="app-item task-item"><label class="check-field"><input type="checkbox" data-task="' + escape(task.id) +
      '"' + (task.done ? " checked" : "") + '>' + escape(task.title) + '</label>' + remove("task-remove", task.id) + '</article>').join("") :
      empty("Add your own tasks to stay organized."));
}

const metrics = {
  demand: ["Estimated demand", "units"], sold: ["Units sold", "units"], unsold: ["Units left", "units"], revenue: ["Revenue", "money"],
  cogs: ["Cost of goods sold", "money"], purchases: ["Inventory purchases", "money"], expenses: ["Operating and marketing expenses", "money"],
  profit: ["Profit", "money"], closingCash: ["Closing cash", "money"], cashFlow: ["Net cash flow", "money"], inventoryValue: ["Remaining inventory value", "money"],
  satisfaction: ["Customer satisfaction", "percent"], spend: ["Campaign spend", "money"], customers: ["Simulated customers", "units"],
  contribution: ["Contribution before advertising", "money"], net: ["Contribution after advertising", "money"], cac: ["Cost per customer", "money"],
  returnRate: ["Return on marketing spend", "ratio"], sold1: ["Week 1 sales", "units"], sold2: ["Week 2 sales", "units"],
  missed: ["Missed sales", "units"], leftover: ["Leftover stock", "units"]
};

function metricValue(value, type) {
  if (value === null) return "—";
  if (type === "money") return money(value);
  if (type === "percent") return value + "%";
  if (type === "ratio") return (100 * value).toFixed(1) + "%";
  return value;
}

function businessPanel(run, mission) {
  const scenario = mission ?? missionById["first-startup"];
  if (!scenario.fields) return '<p class="app-hint">This assignment uses other apps. Check Task Manager to see the objectives.</p>';
  const result = run.tried ? scenario.preview?.(run) : null;
  const fields = scenario.fields.map(spec => field(spec.label, spec.kind === "select" ?
    '<select name="' + spec.id + '" required><option value="">Choose an option</option>' + spec.options.map(option =>
      '<option value="' + escape(option.value) + '"' + (run.fields[spec.id] === option.value ? " selected" : "") + '>' + escape(option.label) + '</option>').join("") + '</select>' :
    '<input name="' + spec.id + '" type="number" inputmode="numeric" min="' + (spec.min ?? 0) + '" max="' + spec.limit +
      '" step="1" required value="' + escape(run.fields[spec.id]) + '">')).join("");
  return '<p class="app-hint">' + (mission ? 'Fictional assignment · ' + escape(scenario.title) : escape(scenario.story)) + '</p>' +
    (mission?.id === "project" ? '<p class="app-hint">Design 4 h · Build 6 h · Review 4 h. Each person is available for 6 h per day.</p>' : "") +
    form("decision", '<div class="decision-fields">' + fields + '</div>' +
      submit(scenario.preview ? "Run simulation" : "Save decisions", "primary")) +
    (run.tried && !scenario.preview ? '<p class="app-hint completed" role="status">Decisions saved. Check the mission to review your objectives.</p>' : "") +
    (result?.error ? '<p role="alert" class="error">' + escape(result.error) + '</p>' : "") +
    (result && !result.error ? '<h3 class="result-heading">Simulated results</h3><dl class="metrics">' +
      Object.entries(result).filter(([key]) => Object.hasOwn(metrics, key)).map(([key, value]) =>
        '<div><dt>' + metrics[key][0] + '</dt><dd>' + metricValue(value, metrics[key][1]) + '</dd></div>').join("") +
      '</dl>' + (result.rows ? '<table class="results-table"><caption>Simulated channel results</caption><thead><tr><th>Channel</th><th>Spend</th><th>Visits</th><th>Customers</th></tr></thead><tbody>' +
        result.rows.map(row => '<tr><th>' + row.name + '</th><td>' + money(row.spend) + '</td><td>' + row.visits + '</td><td>' + row.customers + '</td></tr>').join("") +
        '</tbody></table>' : "") + (result.demand !== undefined ? '<details><summary>Forecast assumptions</summary><p>Base demand increases by marketing spend ÷ ₹240 and decreases by (price − reference price) ÷ ₹6. Demand rounds down, cannot be negative, and sales cannot exceed stock. Cash subtracts all purchases. Profit subtracts only the cost of items sold and expenses.</p></details>' : "") : "");
}

function design(run) {
  return '<div class="app-toolbar">' + [["Text", "text"], ["Rectangle", "rectangle"], ["Circle", "circle"]].map(([label, type]) =>
    button("Add " + label.toLowerCase(), "design-add", "secondary compact", type, "plus")).join("") + '</div>' +
    '<div class="design-canvas" role="img" aria-label="Slide preview. ' + escape(run.design.filter(item => item.type === "text").map(item => item.text).join(". ")) + '">' +
    run.design.map(item => '<div aria-hidden="true" class="design-object ' + item.type + '" style="--dx:' + item.x + '%;--dy:' + item.y +
      '%;--dsize:' + item.size + ';--dcolor:' + item.color + '">' + (item.type === "text" ? escape(item.text) : "") + '</div>').join("") + '</div>' +
    run.design.map((item, index) => '<article class="app-item"><h3>' + item.type + ' ' + (index + 1) + '</h3>' +
      form("design-edit", (item.type === "text" ? field("Text", input("text", item.text, 140, "required")) : "") +
        field("Color", '<input name="color" type="color" value="' + item.color + '">') +
        [["x", "X position (%)", 0, 90], ["y", "Y position (%)", 0, 85], ["size", "Size (px)", 12, 70]].map(([key, label, min, max]) =>
          field(label, '<input name="' + key + '" type="number" min="' + min + '" max="' + max + '" value="' + item[key] + '" required>')).join("") +
        submit("Apply"), item.id, "app-form") + remove("design-remove", item.id) + '</article>').join("");
}

export const renderApp = { mail, spreadsheet, calculator, notes, files, calendar, tasks, browser, business: businessPanel, design };
