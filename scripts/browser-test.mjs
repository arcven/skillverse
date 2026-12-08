import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { serve } from "./serve.mjs";

const browserPath = [
  process.env.CHROME_PATH, "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome",
  "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].find(path => path && existsSync(path));
assert.ok(browserPath, "Install Chrome or Chromium, or set CHROME_PATH to its executable.");
await import("./build.mjs");
const server = await serve(0);
const origin = "http://127.0.0.1:" + server.address().port;
const profile = await mkdtemp(join(process.env.SKILLVERSE_TEST_TMP ?? tmpdir(), "skillverse-e2e-"));
const browser = spawn(browserPath, ["--headless=new", "--disable-gpu", "--disable-background-networking",
  "--disable-default-apps", "--disable-component-update", "--no-first-run", "--remote-debugging-port=0",
  "--user-data-dir=" + profile, "--window-size=1440,1000", "about:blank"], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
let socket;
let serial = 0;
const errors = [];
const pending = new Map();
let diagnostics = "";
browser.stderr.on("data", data => { diagnostics = (diagnostics + data).slice(-3000); });
browser.on("error", error => { diagnostics += error.message; });

async function waitFor(task, label, timeout = 8000) {
  const end = Date.now() + timeout;
  let lastError;
  while (Date.now() < end) {
    try {
      const result = await task();
      if (result) return result;
    } catch (error) { lastError = error; }
    await delay(70);
  }
  throw new Error("Timed out waiting for " + label, { cause: lastError });
}

function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error("Browser call timed out: " + method));
    }, method === "Page.captureScreenshot" ? 16000 : 6000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const reply = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (reply.exceptionDetails) {
    throw new Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
  }
  return reply.result.value;
}

const literal = JSON.stringify;
const check = async (expression, description) => assert.ok(await waitFor(() => evaluate(expression), description), description);
const click = selector => evaluate("document.querySelector(" + literal(selector) + ").click()");
const action = (name, id = "") => '[data-action="' + name + '"][data-id="' + id + '"]';
const has = selector => "Boolean(document.querySelector(" + literal(selector) + "))";
const contains = (selector, value) => "document.querySelector(" + literal(selector) + ")?.textContent.includes(" + literal(value) + ")";
const go = async path => {
  await evaluate("location.hash === " + literal(path) + " || new Promise(resolve => {" +
    " addEventListener('hashchange', () => resolve(true), {once:true}); location.hash = " + literal(path) + "; })");
  await check("location.hash === " + literal(path) + " && !!document.querySelector('main h1')", path);
};

async function form(name, values, id = "") {
  const selector = '[data-form="' + name + '"][data-id="' + id + '"]';
  const lookup = id ? "document.querySelector(" + literal(selector) + ")" :
    "document.querySelector(" + literal('[data-form="' + name + '"]') + ")";
  await evaluate("(() => { const form = " + lookup + "; for (const [key,value] of Object.entries(" + literal(values) +
    ")) form.elements.namedItem(key).value = value; form.requestSubmit(); })()");
}

const persisted = condition => evaluate(`new Promise((resolve, reject) => {
  const open = indexedDB.open("skillverse-local", 1);
  open.onerror = reject;
  open.onsuccess = () => {
    const request = open.result.transaction("player").objectStore("player").get("save");
    request.onerror = reject;
    request.onsuccess = () => {
      const saved = request.result;
      open.result.close();
      resolve(Boolean(saved && (${condition})));
    };
  };
})`);

async function screenshot(name) {
  if (!process.env.SKILLVERSE_SCREENSHOT_DIR) return;
  const dir = process.env.SKILLVERSE_SCREENSHOT_DIR;
  await mkdir(dir, { recursive: true });
  const image = await command("Page.captureScreenshot", { format: "png" });
  await writeFile(join(dir, name + ".png"), Buffer.from(image.data, "base64"));
}

try {
  const homepage = await fetch(origin);
  assert.equal(homepage.status, 200);
  assert.match(homepage.headers.get("content-security-policy"), /script-src 'self'/);
  assert.equal(homepage.headers.get("referrer-policy"), "no-referrer");
  assert.equal(homepage.headers.get("x-content-type-options"), "nosniff");
  assert.match(await homepage.text(), /Experience it\./);
  const direct = await fetch(origin + "/mission/first-startup", { redirect: "manual" });
  assert.equal(direct.status, 302);
  assert.equal(direct.headers.get("location"), "/#/mission/first-startup");
  assert.equal((await fetch(origin + "/unknown-page")).status, 404);
  assert.match((await fetch(origin + "/sw.js")).headers.get("cache-control"), /must-revalidate/);
  const active = await waitFor(async () => {
    if (browser.exitCode !== null) throw new Error("Browser exited with code " + browser.exitCode + "\n" + diagnostics);
    const output = await readFile(join(profile, "DevToolsActivePort"), "utf8");
    const port = Number(output.split(/\r?\n/)[0]);
    const endpoints = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    return endpoints.find(page => page.type === "page")?.webSocketDebuggerUrl;
  }, "Chrome DevTools", 16000);
  socket = new WebSocket(active);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", event => {
    const reply = JSON.parse(event.data);
    if (pending.has(reply.id)) {
      const { resolve, reject, timer } = pending.get(reply.id);
      clearTimeout(timer);
      pending.delete(reply.id);
      if (reply.error) reject(new Error(reply.error.message));
      else resolve(reply.result);
    }
    if (reply.method === "Runtime.exceptionThrown") errors.push(reply.params.exceptionDetails.exception?.description ?? reply.params.exceptionDetails.text);
    if (reply.method === "Page.javascriptDialogOpening") command("Page.handleJavaScriptDialog", { accept: true }).catch(error => errors.push(error.message));
  });
  await command("Page.enable");
  await command("Runtime.enable");
  await command("Network.enable");
  await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await command("Page.navigate", { url: origin + "/" });
  await check(contains("h1", "Experience it"), "landing page");
  await check("Boolean(document.documentElement.dataset.motion)", "client app initialized");
  await screenshot("skillverse-home");
  await click(action("world-preview", "technology"));
  await check(contains("[data-map-readout]", "Technology District"), "map preview");
  assert.equal(await evaluate("document.querySelectorAll('.landing-worlds .world-card').length"), 3);
  for (const path of ["#/dashboard", "#/worlds", "#/missions", "#/desktop", "#/skills", "#/achievements", "#/careers", "#/settings", "#/guides"]) {
    await go(path);
    await check("!document.querySelector('main')?.textContent.includes('Page unavailable')", "navigation to " + path);
  }
  await check("Promise.all([...document.querySelectorAll('a[href^=\"./learn/\"]')].map(a => fetch(a.href).then(r => r.ok))).then(results => results.length === 9 && results.every(Boolean))", "nine guide pages");
  await check("Promise.all([...document.querySelectorAll('a[href^=\"./preview/\"]')].map(a => fetch(a.href).then(r => r.ok))).then(results => results.length === 15 && results.every(Boolean))", "fifteen public mission previews");
  await go("#/settings");
  await form("profile", { name: "Nova", avatar: "🚀" });
  await waitFor(() => persisted('saved.profile.name === "Nova"'), "profile persisted");
  await go("#/mission/first-startup");
  await click(action("open-app", "business"));
  await form("decision", { product: "notebook", units: "100", price: "320", ads: "2400", fixed: "2000" });
  await check(contains(".metrics", "32,000"), "business forecast");
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+85 XP"), "startup completion");
  await waitFor(() => persisted('Boolean(saved.completed["first-startup"])'), "mission persisted");
  await click(action("maximize-app", "business"));
  await check(has('[data-window="business"].maximized'), "maximize window");
  await click(action("maximize-app", "business"));
  const coords = await evaluate('(() => { const b = document.querySelector("[data-drag]").getBoundingClientRect(); return [b.x + 90, b.y + 14]; })()');
  const before = await evaluate('document.querySelector("[data-window]").offsetLeft');
  await command("Input.dispatchMouseEvent", { type: "mousePressed", x: coords[0], y: coords[1], button: "left", buttons: 1, clickCount: 1 });
  await command("Input.dispatchMouseEvent", { type: "mouseMoved", x: coords[0] + 44, y: coords[1] + 21, button: "left", buttons: 1 });
  await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: coords[0] + 44, y: coords[1] + 21, button: "left", clickCount: 1 });
  await check('document.querySelector("[data-window]").offsetLeft > ' + before, "drag window");
  const resize = await evaluate('(() => { const b = document.querySelector("[data-resize]").getBoundingClientRect(); return [b.right - 3, b.bottom - 3]; })()');
  const height = await evaluate('document.querySelector("[data-window]").offsetHeight');
  await command("Input.dispatchMouseEvent", { type: "mousePressed", x: resize[0], y: resize[1], button: "left", buttons: 1, clickCount: 1 });
  await command("Input.dispatchMouseEvent", { type: "mouseMoved", x: resize[0] - 30, y: resize[1] - 38, button: "left", buttons: 1 });
  await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: resize[0] - 30, y: resize[1] - 38, button: "left", clickCount: 1 });
  await check('document.querySelector("[data-window]").offsetHeight < ' + height, "resize window");
  await screenshot("skillverse-mission");
  await click(action("minimize-app", "business"));
  await check("!document.querySelector('[data-window=business]')", "minimize window");
  await click(action("task-app", "business"));
  await check(has('[data-window="business"]'), "restore from taskbar");
  await click(action("close-app", "business"));
  await check("!document.querySelector('[data-window=business]')", "close window");
  await go("#/mission/spreadsheet-master");
  await click(action("open-app", "spreadsheet"));
  for (const [cell, text] of Object.entries({ D2: "=SUM(A2:A5)", D3: "=AVERAGE(A2:A5)", D4: "=MIN(A2:A5)", D5: "=MAX(A2:A5)", D6: "=12*(1+25%)" })) {
    await evaluate(`(() => { const cell = document.querySelector("[data-cell=${cell}]");
      cell.focus(); cell.value = ${literal(text)}; cell.dispatchEvent(new Event("input", { bubbles: true })); cell.blur(); })()`);
  }
  await check('document.querySelector("[data-cell=D2]").value === "60"', "displayed formula calculation");
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+150 XP"), "spreadsheet completion");
  await go("#/mission/organize");
  await click(action("open-app", "files"));
  await form("file-new", { name: "Reports", type: "folder" });
  await form("file-new", { name: "Planning", type: "folder" });
  const targetFolder = name => evaluate(`Array.from(document.querySelector('[data-form="file-move"][data-id="kickoff"] select').options)
    .find(option => option.textContent === ${literal(name)})?.value`);
  const reports = await targetFolder("Reports");
  const planning = await targetFolder("Planning");
  await form("file-rename", { name: "Quarterly Report.txt" }, "report");
  await form("file-move", { parent: reports }, "report");
  await form("file-move", { parent: planning }, "kickoff");
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+75 XP"), "file organization mission");
  await go("#/mission/complaints");
  await click(action("open-app", "mail"));
  for (const id of ["late", "damaged", "invoice"]) await click(action("read-mail", id));
  await click(action("open-app", "business"));
  await form("decision", { late: "resolve", damaged: "resolve", invoice: "resolve" });
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+80 XP"), "mail and customer responses");
  await go("#/mission/project");
  await click(action("open-app", "calendar"));
  await form("event-new", { title: "Launch milestone", date: "2030-06-07" });
  await click(action("open-app", "business"));
  await form("decision", { designDay: "1", designOwner: "ravi", buildDay: "2", buildOwner: "kim", reviewDay: "4", reviewOwner: "ravi" });
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+260 XP"), "calendar and project scheduling");
  await go("#/mission/presentation");
  await click(action("open-app", "design"));
  await click(action("design-add", "text"));
  await click(action("design-add", "text"));
  await click(action("design-add", "rectangle"));
  const shapeIds = await evaluate('[...document.querySelectorAll("[data-form=design-edit]")].map(form => form.dataset.id)');
  await form("design-edit", { text: "Launch day", color: "#f8fafc", x: "8", y: "12", size: "34" }, shapeIds[0]);
  await form("design-edit", { text: "Join us Friday at noon", color: "#f8fafc", x: "8", y: "57", size: "18" }, shapeIds[1]);
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+160 XP"), "slide design mission");
  await go("#/mission/shortcuts");
  await evaluate(`(() => { const target = document.querySelector("[data-shortcuts]"); target.focus();
    target.dispatchEvent(new KeyboardEvent("keydown",{bubbles:true,key:"n"})); })()`);
  await click(action("shortcut", "files"));
  await click(action("shortcut", "calculator"));
  await form("calculate", { expression: "7 + 25%" });
  await check(contains(".calc-display", "7.25"), "calculator arithmetic");
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+60 XP"), "keyboard and touch shortcuts");
  await go("#/careers/project-manager");
  await form("reflection", { likes: "Curious", reflection: "I like sequencing work." }, "project-manager");
  await waitFor(() => persisted('saved.careerHistory["project-manager"]?.likes === "Curious"'), "career reflection");
  await go("#/settings");
  const exported = await evaluate(`(async () => { const create = URL.createObjectURL; let saved;
    URL.createObjectURL = blob => { saved = blob; return create(blob); };
    document.querySelector('[data-action="export"]').click(); URL.createObjectURL = create;
    return JSON.parse(await saved.text()); })()`);
  assert.equal(exported.profile.name, "Nova");
  assert.ok(exported.completed["first-startup"]);
  await click(action("reset"));
  await waitFor(() => persisted('saved.profile.name === "Explorer" && !saved.completed["first-startup"]'), "reset persisted");
  await evaluate(`(() => { const input = document.querySelector("[data-import]"); const data = new DataTransfer();
    data.items.add(new File([${literal(JSON.stringify(exported))}], "skillverse-progress.json", {type:"application/json"}));
    input.files = data.files; input.dispatchEvent(new Event("change", {bubbles:true})); })()`);
  await waitFor(() => persisted('saved.profile.name === "Nova" && Boolean(saved.completed["spreadsheet-master"])'), "save restored");
  await command("Page.reload");
  await check('document.querySelector("input[name=name]")?.value === "Nova"', "reload profile");
  await go("#/achievements");
  await check(contains(".badge-card.earned", "First Mission"), "achievement earned");
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go("#/");
  await check("document.documentElement.scrollWidth <= innerWidth", "mobile landing width");
  await screenshot("skillverse-mobile");
  await go("#/desktop");
  await click(action("open-app", "notes"));
  await click(action("note-new"));
  await form("note-save", { title: "Offline notes", body: "Work can continue." },
    await evaluate('document.querySelector("[data-form=note-save]").dataset.id'));
  await check("document.documentElement.scrollWidth <= innerWidth", "mobile SkillOS width");
  await evaluate('document.querySelector(".launcher summary").click()');
  await click(action("launch-app", "browser"));
  await click(action("browser-page", "sheets"));
  await check(contains(".address", "skillverse.local/sheets"), "closed browser reference");
  await click(action("close-app", "browser"));
  await evaluate('document.querySelector(".launcher summary").click()');
  await click(action("launch-app", "tasks"));
  await form("task-new", { title: "Review my draft" });
  await evaluate('document.querySelector("[data-task]").click()');
  await waitFor(() => persisted("saved.sandbox.tasks.some(task => task.done)"), "checked task persisted");
  await click(action("close-app", "tasks"));
  await check("navigator.serviceWorker.controller !== null", "service worker controlling page");
  await command("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await command("Page.reload");
  await check(contains("[data-window=notes]", "Delete"), "offline SkillOS reload");
  await check('document.querySelector("[data-window=notes] input[name=title]")?.value === "Offline notes"', "offline note restored");
  await check(has("[data-offline]:not([hidden])"), "offline indicator");
  await go("#/missions");
  await check("document.querySelectorAll('.mission-card').length === 15", "offline mission library");
  await go("#/mission/inventory");
  await click(action("open-app", "business"));
  await form("decision", { first: "52", reorder: "76" });
  await click(action("check-mission"));
  await check(contains(".mission-feedback", "+140 XP"), "mission completed offline");
  assert.deepEqual(errors, [], "browser runtime exceptions");
  console.log("Browser journeys passed: navigation, public guides and previews, all SkillOS apps, window controls, mission validation, career reflection, JSON restore, mobile and offline play.");
} finally {
  socket?.close();
  browser.kill();
  server.closeAllConnections();
  server.close();
}
