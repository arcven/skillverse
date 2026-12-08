import { careers, worlds } from "./content/catalog.js";
import { missionById } from "./content/missions.js";
import { avatars, badges, createRun, dayKey, freshSave, identifier, normalizeSave, validateMission, wallpapers } from "./core/progress.js";
import { load, persist } from "./core/storage.js";
import { calculate, shownCell } from "./core/spreadsheet.js";
import { desktop, openWindow, shortcuts, wireWindowMovement } from "./os/desktop.js";
import { inbox, objectiveList } from "./os/apps.js";
import { escape, link } from "./ui/components.js";
import { landing, practiceGuides } from "./ui/public.js";
import { achievements, careerPage, dashboard, mapPage, missionList, settings, skillPage, workspace } from "./ui/workspace.js";

const root = document.querySelector("#app");
const feedback = document.querySelector("#notice");
const { save: startingSave, warning } = await load();
let save = startingSave, result, route, notifyTimer, installPrompt, audio, saveFailure = false;
let difficulty = "", query = "";
let offlineMessage = "Preparing offline support…";
const mobileOS = matchMedia("(max-width: 730px)");

function announce(text) {
  clearTimeout(notifyTimer);
  feedback.textContent = text;
  feedback.classList.add("show");
  notifyTimer = setTimeout(() => feedback.classList.remove("show"), 4100);
}

function commit() {
  return persist(save).catch(() => {
    if (!saveFailure) {
      saveFailure = true;
      announce("Local saving is unavailable. Export a backup from Settings before closing.");
    }
  });
}

const activeMission = () => route?.section === "mission" && Object.hasOwn(missionById, route.id) ? missionById[route.id] : null;
const activeRun = () => activeMission() ? save.runs[route.id] : route?.section === "desktop" ? save.sandbox : null;
const goto = (section, id = "") => { location.hash = "#/" + section + (id ? "/" + id : ""); };
const parseRoute = () => {
  const [section = "", id = ""] = location.hash.slice(1).replace(/^\//, "").split("/");
  return { section, id };
};

function syncAvailability() {
  for (const element of root.querySelectorAll("[data-offline]")) element.hidden = navigator.onLine;
  const status = root.querySelector("[data-offline-ready]");
  if (status) status.textContent = offlineMessage;
  for (const window of root.querySelectorAll("[data-window]")) window.inert = mobileOS.matches && !window.classList.contains("focused");
}

function notFound() {
  return '<div class="page-intro"><h1>Page unavailable</h1><p>Choose a mission or return to your dashboard.</p>' +
    link("Command Center", "#/dashboard") + '</div>';
}

function render({ navigation = false, focus = "" } = {}) {
  const oldFocus = document.activeElement?.dataset.focusKey;
  const scroll = Object.fromEntries([...root.querySelectorAll("[data-window-content]")].map(el => [el.dataset.windowContent, el.scrollTop]));
  const openedHint = root.querySelector(".mission-hint")?.open;
  const objectivesOpen = root.querySelector(".mission-objectives")?.open;
  let markup;
  let title;
  const section = route.section;
  const mission = activeMission();
  if (!section) markup = landing();
  else {
    let content;
    switch (section) {
      case "dashboard": title = "Command Center"; content = dashboard(save); break;
      case "worlds": title = "World Map"; content = mapPage(); break;
      case "missions": title = "Missions"; content = missionList(save, route.id, difficulty, query); break;
      case "skills": title = "Skill Trees"; content = skillPage(save); break;
      case "achievements": title = "Achievements"; content = achievements(save); break;
      case "careers": title = "Career Explorer"; content = careerPage(save, route.id); break;
      case "settings": title = "Settings"; content = settings(save, Boolean(installPrompt)); break;
      case "guides": title = "Practice Guides"; content = practiceGuides(); break;
      case "desktop":
      case "mission":
        title = mission?.title ?? "SkillOS";
        content = activeRun() ? desktop(activeRun(), mission, save, result) : notFound();
        break;
      default: title = "Page unavailable"; content = notFound();
    }
    markup = workspace(section, content, save, Boolean(activeRun()));
  }
  document.title = title ? title + " | SkillVerse" : "SkillVerse | Real Skills. Virtual Worlds.";
  document.documentElement.dataset.motion = save.settings.motion;
  root.innerHTML = markup;
  syncAvailability();
  if (navigation) {
    window.scrollTo(0, 0);
    root.querySelector("main")?.focus({ preventScroll: true });
  } else {
    for (const element of root.querySelectorAll("[data-window-content]")) element.scrollTop = scroll[element.dataset.windowContent] ?? 0;
    if (openedHint) root.querySelector(".mission-hint")?.setAttribute("open", "");
    if (objectivesOpen === false) root.querySelector(".mission-objectives")?.removeAttribute("open");
    const target = focus || oldFocus;
    if (target) root.querySelector('[data-focus-key="' + CSS.escape(target) + '"]')?.focus({ preventScroll: true });
  }
}

function startRun(mission) {
  const run = createRun(mission);
  save.runs[mission.id] = run;
  return run;
}

function navigate(initial = false) {
  const previous = route;
  route = parseRoute();
  result = null;
  if (route.section === "missions" && previous?.section !== "missions") difficulty = query = "";
  const mission = activeMission();
  if (mission && !Object.hasOwn(save.runs, mission.id)) {
    startRun(mission);
    commit();
  }
  if (route.section === "careers" && careers.some(item => item.id === route.id)) {
    const date = dayKey();
    const previous = save.careerHistory[route.id] ?? { likes: "", reflection: "" };
    save.careerHistory[route.id] = { ...previous, date };
    commit();
  }
  render({ navigation: !initial });
}

function saveAndRender(text = "", options) {
  commit();
  render(options);
  if (text) announce(text);
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.download = name;
  anchor.href = url;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function badgeImage(id) {
  const badge = badges.find(item => item.id === id && item.earn(save));
  if (!badge) return;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><radialGradient id="g">' +
    '<stop stop-color="#312061"/><stop offset="1" stop-color="#080b16"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/>' +
    '<rect x="32" y="32" width="1136" height="566" rx="34" fill="none" stroke="#8b5cf6" stroke-width="2"/>' +
    '<path d="m600 97 54 31v63l-54 31-54-31v-63z" fill="#392764" stroke="#b69aff" stroke-width="3"/>' +
    '<path d="m575 158 17 18 35-39" fill="none" stroke="#8deac7" stroke-width="7" stroke-linecap="round"/>' +
    '<text x="600" y="282" text-anchor="middle" font-family="sans-serif" font-size="29" fill="#b99fff">SKILLVERSE ACHIEVEMENT</text>' +
    '<text x="600" y="365" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="52" fill="#f8fafc">' +
    escape(badge.name) + '</text><text x="600" y="435" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#bbc3d8">' +
    escape(badge.description) + '</text><text x="600" y="534" text-anchor="middle" font-family="sans-serif" font-size="21" fill="#aab6d0">Real Skills. Virtual Worlds.</text></svg>';
  download(new Blob([svg], { type: "image/svg+xml" }), "skillverse-" + id + ".svg");
}

function completionSound() {
  if (!save.settings.sound || !window.AudioContext) return;
  try {
    audio ??= new window.AudioContext();
    audio.resume().catch(() => {});
    [440, 554, 660].forEach((frequency, index) => {
      const start = audio.currentTime + .11 * index;
      const wave = audio.createOscillator(), volume = audio.createGain();
      wave.frequency.value = frequency;
      volume.gain.setValueAtTime(.045, start);
      volume.gain.exponentialRampToValueAtTime(.001, start + .18);
      wave.connect(volume).connect(audio.destination);
      wave.start(start);
      wave.stop(start + .18);
    });
  } catch { /* Sound is optional. */ }
}

function windowAction(name, id, run) {
  const window = run.windows.find(item => item.app === id);
  if (name === "open-app" || name === "launch-app" || name === "task-app" || name === "shortcut") {
    const top = [...run.windows].filter(item => item.state !== "minimized").sort((a,b) => b.z - a.z)[0];
    if (name === "task-app" && window === top) window.state = "minimized";
    else openWindow(run, id, root.querySelector("[data-stage]")?.clientWidth ?? 780);
    if (name === "shortcut" && !run.shortcuts.includes(id)) run.shortcuts.push(id);
  } else if (!window) return;
  else if (name === "close-app") run.windows = run.windows.filter(item => item.app !== id);
  else if (name === "minimize-app") window.state = "minimized";
  else if (name === "maximize-app") window.state = window.state === "maximized" ? "normal" : "maximized";
  const focus = name === "shortcut" ? "keyboard-control" : name === "close-app" ? "open-app-" + id : "task-app-" + id;
  saveAndRender("", { focus });
  if (mobileOS.matches && ["open-app", "launch-app", "task-app"].includes(name)) {
    root.querySelector("[data-stage]")?.scrollIntoView({ block: "nearest" });
  }
}

const windowActions = new Set(["open-app", "launch-app", "task-app", "close-app", "minimize-app", "maximize-app", "shortcut"]);
const collections = { "note-remove": "notes", "event-remove": "events", "design-remove": "design", "task-remove": "tasks" };

const fileNameExists = (run, name, parent, skip = "") => run.files.some(item =>
  item.id !== skip && item.parent === parent && item.name.toLowerCase() === name.toLowerCase());

const newFileName = name => name && !/[\\/<>:\x00-\x1f]/.test(name) && name !== "." && name !== "..";

root.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === "world-preview") {
    const map = button.closest("[data-universe]");
    const world = worlds.find(item => item.id === id);
    for (const pin of map.querySelectorAll(".map-pin")) pin.setAttribute("aria-pressed", String(pin === button));
    map.dataset.selected = id;
    map.querySelector("[data-map-readout]").innerHTML = '<strong>' + world.title + '</strong><span>' + escape(world.description) + '</span>' +
      (world.available ? '<a href="#/missions/' + id + '">View missions</a>' : '<span class="muted">Future expansion</span>');
    return;
  }
  if (action === "export") {
    download(new Blob([JSON.stringify(save, null, 2)], { type: "application/json" }), "skillverse-progress.json");
    return;
  }
  if (action === "reset") {
    if (!confirm("Erase this device’s SkillVerse profile, mission progress, files and settings? This cannot be undone without a backup.")) return;
    save = freshSave();
    saveAndRender("Local progress reset.");
    return;
  }
  if (action === "badge-image") { badgeImage(id); return; }
  if (action === "install" && installPrompt) {
    await installPrompt.prompt();
    installPrompt = null;
    render();
    return;
  }
  const run = activeRun(), mission = activeMission();
  if (!run) return;
  if (windowActions.has(action)) { windowAction(action, id, run); return; }
  if (Object.hasOwn(collections, action)) {
    const collection = collections[action];
    run[collection] = run[collection].filter(item => item.id !== id);
    saveAndRender("Removed.");
    return;
  }
  switch (action) {
    case "restart-run":
      if (!mission || !confirm("Start a fresh run? Your current workspace for this mission will be replaced. Earned XP and achievements stay saved.")) return;
      startRun(mission);
      result = null;
      break;
    case "check-mission":
      if (!mission) return;
      result = validateMission(save, mission, run);
      if (result.passed) completionSound();
      saveAndRender(result.passed ? "Mission complete." : "Some objectives are still open.");
      return;
    case "read-mail":
      if (!inbox(mission).some(item => item.id === id)) return;
      run.selectedMail = id;
      if (!run.read.includes(id)) run.read.push(id);
      break;
    case "calc-key": {
      const expression = root.querySelector("[data-calculator]")?.value ?? "";
      run.calculator = id === "Clear" ? "" : (expression + id).slice(0, 140);
      run.calculatorResult = "";
      break;
    }
    case "note-new":
      if (run.notes.length >= 100) { announce("This workspace holds up to 100 notes."); return; }
      run.notes.unshift({ id: identifier(), title: "Untitled note", body: "" });
      break;
    case "file-browse":
      run.folder = run.files.some(item => item.id === id && item.type === "folder") ? id : "";
      break;
    case "file-remove":
      if (run.files.some(item => item.parent === id)) { announce("Move the folder’s contents before deleting it."); return; }
      if (!confirm("Delete this virtual item?")) return;
      run.files = run.files.filter(item => item.id !== id);
      break;
    case "browser-page":
      run.browserPage = ["home", "business", "safety", "sheets"].includes(id) ? id : "home";
      break;
    case "design-add":
      if (!["text", "circle", "rectangle"].includes(id)) return;
      if (run.design.length >= 40) { announce("The slide holds up to 40 objects."); return; }
      run.design.push({ id: identifier(), type: id, text: id === "text" ? "New text" : "", color: id === "text" ? "#f8fafc" : "#8b5cf6",
        x: id === "text" ? 10 : 65, y: Math.min(78, 12 + run.design.length * 13), size: id === "text" ? 30 : 56 });
      break;
    default: return;
  }
  saveAndRender();
});

root.addEventListener("submit", event => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form), { form: name, id } = form.dataset;
  const value = (key, limit = 100) => String(data.get(key) ?? "").trim().slice(0, limit);
  const run = activeRun();
  if (name === "mission-filter") {
    difficulty = value("difficulty");
    query = value("query", 50);
    const world = value("world");
    if (world === route.id) render();
    else goto("missions", world);
    return;
  }
  switch (name) {
    case "profile":
      save.profile.name = value("name", 24) || "Explorer";
      if (avatars.includes(value("avatar"))) save.profile.avatar = value("avatar");
      saveAndRender("Profile saved.");
      return;
    case "preferences":
      save.settings.motion = ["system", "reduce", "full"].includes(value("motion")) ? value("motion") : "system";
      save.settings.sound = data.has("sound");
      if (wallpapers.includes(value("wallpaper"))) save.settings.wallpaper = value("wallpaper");
      saveAndRender("Preferences saved.");
      return;
    case "goal":
      save.profile.goal = value("goal", 160);
      saveAndRender("Goal saved.");
      return;
    case "reflection":
      if (!careers.some(item => item.id === id)) return;
      save.careerHistory[id] = { date: dayKey(), likes: value("likes"), reflection: value("reflection", 300) };
      saveAndRender("Reflection saved.");
      return;
  }
  if (!run) return;
  const file = run.files.find(item => item.id === id);
  const title = value("title");
  let notice = "Saved.";
  switch (name) {
    case "decision":
      for (const spec of (activeMission() ?? missionById["first-startup"]).fields ?? []) run.fields[spec.id] = value(spec.id, 80);
      run.tried = true;
      result = null;
      notice = "";
      break;
    case "sheet-view":
      run.sheetFilter = value("filter", 80);
      run.sheetSort = /^[A-H]$/.test(value("sort")) ? value("sort") : "";
      run.sheetDescending = data.has("desc");
      notice = "";
      break;
    case "calculate":
      run.calculator = value("expression", 140);
      try { run.calculatorResult = String(Number(calculate(run.calculator).toPrecision(13))); }
      catch (error) { run.calculatorResult = "Error: " + error.message; }
      notice = "";
      break;
    case "note-save": {
      const note = run.notes.find(item => item.id === id);
      if (!note || !title) return;
      Object.assign(note, { title, body: value("body", 5000) });
      break;
    }
    case "file-new":
    case "file-rename": {
      const name = value("name", 80), parent = file?.parent ?? run.folder;
      if (!newFileName(name)) { announce("Enter a name without slashes, colons or angle brackets."); return; }
      if (fileNameExists(run, name, parent, id)) { announce("That name is already used in this folder."); return; }
      if (file) file.name = name;
      else if (run.files.length < 150) run.files.push({ id: identifier(), name, parent, type: value("type") === "folder" ? "folder" : "file", content: "" });
      else { announce("This workspace holds up to 150 virtual items."); return; }
      break;
    }
    case "file-move": {
      if (!file) return;
      const target = value("parent", 80);
      if (target && !run.files.some(item => item.id === target && item.type === "folder")) return;
      for (let parent = target; parent;) {
        if (parent === file.id) { announce("A folder cannot be moved inside itself or its descendants."); return; }
        parent = run.files.find(item => item.id === parent)?.parent;
      }
      if (fileNameExists(run, file.name, target, id)) { announce("The destination already has an item with that name."); return; }
      file.parent = target;
      notice = "Item moved.";
      break;
    }
    case "file-content":
      if (!file || file.type !== "file") return;
      file.content = value("content", 5000);
      break;
    case "event-new":
    case "event-save": {
      const date = value("date", 10);
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      const saved = run.events.find(item => item.id === id);
      if (saved) Object.assign(saved, { title, date });
      else if (run.events.length < 100) run.events.push({ id: identifier(), title, date });
      else { announce("This workspace holds up to 100 events."); return; }
      break;
    }
    case "task-new":
      if (!title) return;
      if (run.tasks.length >= 100) { announce("This workspace holds up to 100 tasks."); return; }
      run.tasks.push({ id: identifier(), title, done: false });
      break;
    case "design-edit": {
      const item = run.design.find(object => object.id === id);
      if (!item) return;
      Object.assign(item, { x: Number(value("x")), y: Number(value("y")), size: Number(value("size")),
        color: /^#[a-f0-9]{6}$/i.test(value("color")) ? value("color") : "#f8fafc", text: value("text", 140) });
      break;
    }
    default: return;
  }
  saveAndRender(notice);
});

root.addEventListener("input", event => {
  const run = activeRun();
  const cell = event.target.dataset.cell;
  if (run && cell && !run.locked.includes(cell)) {
    run.cells[cell] = event.target.value;
    commit();
  }
  if (run && event.target.hasAttribute("data-calculator")) {
    run.calculator = event.target.value;
    commit();
  }
});

root.addEventListener("focusin", event => {
  const ref = event.target.dataset.cell;
  const run = activeRun();
  if (run && ref && !run.locked.includes(ref)) event.target.value = run.cells[ref] ?? "";
});

root.addEventListener("focusout", event => {
  const run = activeRun();
  if (!run || !event.target.dataset.cell) return;
  for (const input of root.querySelectorAll("[data-cell]")) {
    if (input === event.relatedTarget) continue;
    input.value = shownCell(run.cells, input.dataset.cell);
    input.title = input.value;
  }
  const goals = root.querySelector(".mission-objectives .objective-list");
  if (goals && activeMission()) goals.outerHTML = objectiveList(activeMission(), run);
});

root.addEventListener("change", async event => {
  const run = activeRun();
  if (run && event.target.dataset.task) {
    const task = run.tasks.find(item => item.id === event.target.dataset.task);
    if (task) { task.done = event.target.checked; commit(); }
  }
  if (!event.target.hasAttribute("data-import")) return;
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error("That backup is larger than 8 MB.");
    const loaded = normalizeSave(JSON.parse(await file.text()));
    if (!confirm("Replace this device’s SkillVerse progress with the selected backup?")) return;
    save = loaded;
    saveAndRender("Progress restored.");
  } catch (error) {
    announce(error instanceof SyntaxError ? "That file does not contain valid JSON." : error.message);
  }
});

root.addEventListener("keydown", event => {
  const run = activeRun();
  if (!run || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  const action = shortcuts[event.key.toLowerCase()];
  if (event.target.hasAttribute("data-shortcuts") && action) {
    event.preventDefault();
    windowAction("shortcut", action, run);
  }
  if (event.key === "Enter" && event.target.dataset.cell) {
    event.preventDefault();
    const current = event.target.dataset.cell;
    const next = root.querySelector('[data-cell="' + current[0] + (Number(current.slice(1)) + 1) + '"]');
    if (next) next.focus();
    else event.target.blur();
  }
});

root.addEventListener("pointermove", event => {
  const art = event.target.closest("[data-universe]");
  if (!art || event.pointerType !== "mouse") return;
  const rect = art.getBoundingClientRect();
  art.style.setProperty("--mx", String((event.clientX - rect.left) / rect.width - .5));
  art.style.setProperty("--my", String((event.clientY - rect.top) / rect.height - .5));
});

document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  const main = root.querySelector("main");
  main?.focus();
  main?.scrollIntoView();
});
wireWindowMovement(root, activeRun, commit);
mobileOS.addEventListener("change", syncAvailability);
window.addEventListener("online", syncAvailability);
window.addEventListener("offline", syncAvailability);
window.addEventListener("hashchange", () => navigate());
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  if (route.section === "settings") render();
});

async function prepareOffline() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    offlineMessage = "Offline support requires HTTPS or a localhost preview in a supported browser.";
    syncAvailability();
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register("./sw.js");
    const offerUpdate = () => {
      const banner = document.querySelector("#pwa-banner");
      banner.innerHTML = '<span>A SkillVerse update is ready.</span><button class="button secondary compact">Apply update</button>';
      banner.hidden = false;
      banner.querySelector("button").onclick = async () => {
        await commit();
        navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
        registration.waiting?.postMessage("apply-update");
      };
    };
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate();
    registration.addEventListener("updatefound", () => {
      const pending = registration.installing;
      pending?.addEventListener("statechange", () => {
        if (pending.state === "installed" && navigator.serviceWorker.controller) offerUpdate();
        if (pending.state === "redundant" && !registration.active) {
          offlineMessage = "Offline preparation failed. Reload with a connection and try again.";
          syncAvailability();
        }
      });
    });
    await navigator.serviceWorker.ready;
    offlineMessage = "Core missions are ready for offline play.";
    syncAvailability();
  } catch {
    offlineMessage = "Offline support could not start on this browser.";
    syncAvailability();
  }
}

navigate(true);
if (warning) announce(warning);
prepareOffline();
