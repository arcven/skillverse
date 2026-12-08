import { missions, missionById } from "../content/missions.js";

export const skills = ["Entrepreneurship", "Financial literacy", "Digital literacy", "Communication", "Problem-solving", "Creativity", "Productivity"];
export const ranks = ["Explorer", "Apprentice", "Problem Solver", "Specialist", "Strategist", "Innovator", "Expert", "Architect", "Visionary", "Master"];
export const avatars = ["🪐", "🚀", "🤖", "🦊", "🎨", "⚙️", "🌙", "💎"];
export const wallpapers = ["Nebula", "Deep sea", "Dusk"];
export const appKeys = ["mail", "spreadsheet", "calculator", "notes", "files", "calendar", "tasks", "browser", "business", "design"];
export const dayKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
export const identifier = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/**
 * @param {import("./contracts.js").Mission} [mission]
 * @returns {import("./contracts.js").MissionRun}
 */
export function createRun(mission) {
  return {
    fields: {}, tried: false, cells: {}, locked: [], read: [], selectedMail: "",
    files: [], folder: "", notes: [], events: [], design: [], tasks: [], shortcuts: [], windows: [],
    calculator: "", calculatorResult: "", browserPage: "home", sheetFilter: "", sheetSort: "", sheetDescending: false,
    ...structuredClone(mission?.initial ?? {})
  };
}

export function freshSave() {
  return { version: 1, profile: { name: "Explorer", avatar: avatars[0], goal: "" }, completed: {},
    runs: {}, sandbox: createRun(), careerHistory: {}, activity: {}, settings: {
      motion: "system", sound: false, wallpaper: wallpapers[0]
    } };
}

export const badges = [
  { id: "first", icon: "flag", name: "First Mission", description: "Complete any mission.", earn: save => Object.keys(save.completed).length >= 1 },
  { id: "profit", icon: "trend", name: "First Virtual Profit", description: "Complete a profitable startup or turnaround.", earn: save => ["first-startup", "turnaround", "final-ceo"].some(id => save.completed[id]) },
  { id: "sheet", icon: "sheet", name: "Spreadsheet Specialist", description: "Complete Spreadsheet Master.", earn: save => save.completed["spreadsheet-master"] },
  { id: "detective", icon: "shield", name: "Digital Detective", description: "Complete Digital Safety Detective.", earn: save => save.completed.safety },
  { id: "budget", icon: "target", name: "Budget Strategist", description: "Complete Marketing Budget Simulator.", earn: save => save.completed.marketing },
  { id: "creative", icon: "palette", name: "Creative Thinker", description: "Complete Presentation Designer.", earn: save => save.completed.presentation },
  { id: "organizer", icon: "folder", name: "Master Organizer", description: "Complete Organize the Office Computer.", earn: save => save.completed.organize },
  { id: "ten", icon: "star", name: "Ten Missions Completed", description: "Finish ten different missions.", earn: save => Object.keys(save.completed).length >= 10 },
  { id: "all", icon: "trophy", name: "Launch Mission Master", description: "Finish every launch mission.", earn: save => Object.keys(save.completed).length === missions.length }
];

export function progression(save) {
  const completed = missions.filter(mission => Object.hasOwn(save.completed, mission.id));
  const xp = completed.reduce((sum, mission) => sum + mission.xp, 0);
  const threshold = level => 60 * (level - 1) + 18 * (level - 1) ** 2;
  let level = 1;
  while (level < ranks.length && xp >= threshold(level + 1)) level++;
  const floor = threshold(level), next = threshold(level + 1);
  const percent = level === ranks.length ? 100 : 100 * (xp - floor) / (next - floor);
  return { completed, xp, level, rank: ranks[level - 1], floor, next, percent,
    badges: badges.filter(badge => badge.earn(save)), skillCounts: Object.fromEntries(skills.map(
      skill => [skill, completed.filter(mission => mission.skills.includes(skill)).length])) };
}

export function validateMission(save, mission, run, date = new Date()) {
  const objectives = mission.check(run);
  if (!objectives.every(goal => goal.pass)) return { objectives, passed: false, xp: 0, unlocked: [] };
  const old = new Set(progression(save).badges.map(badge => badge.id));
  const first = !Object.hasOwn(save.completed, mission.id);
  const day = dayKey(date);
  if (first) save.completed[mission.id] = day;
  save.activity[day] = Math.min(1000, (save.activity[day] ?? 0) + 1);
  return { objectives, passed: true, xp: first ? mission.xp : 0,
    unlocked: progression(save).badges.filter(badge => !old.has(badge.id)) };
}

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const str = (value, length, fallback = "") => typeof value === "string" ? value.slice(0, length) : fallback;
const date = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const clamp = (value, min, max, fallback) => typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
const listing = (value, max) => Array.isArray(value) ? value.slice(0, max).filter(record) : [];

function safeRun(input, mission) {
  const run = createRun(mission);
  if (!record(input)) return run;
  for (const field of (mission ?? missionById["first-startup"]).fields ?? []) {
    if (Object.hasOwn(input.fields ?? {}, field.id)) run.fields[field.id] = str(input.fields[field.id], 80);
  }
  if (record(input.cells)) for (const [key, value] of Object.entries(input.cells)) {
    if (/^[A-H](?:[1-9]|1[0-6])$/.test(key) && !run.locked.includes(key)) run.cells[key] = str(value, 260);
  }
  const legitIds = new Set();
  run.files = listing(input.files, 150).flatMap(file => {
    const id = str(file.id, 80);
    if (!/^[a-zA-Z0-9-]+$/.test(id) || legitIds.has(id) || !["file", "folder"].includes(file.type)) return [];
    legitIds.add(id);
    return [{ id, type: file.type, name: str(file.name, 80, "Untitled"), parent: str(file.parent, 80), content: str(file.content, 5000) }];
  });
  for (const file of run.files) {
    const parents = new Set([file.id]);
    let parent = file.parent;
    while (parent) {
      const item = run.files.find(candidate => candidate.id === parent && candidate.type === "folder");
      if (!item || parents.has(parent)) {
        file.parent = "";
        break;
      }
      parents.add(parent);
      parent = item.parent;
    }
  }
  run.folder = run.files.some(file => file.type === "folder" && file.id === input.folder) ? input.folder : "";
  run.notes = listing(input.notes, 100).map(note => ({ id: str(note.id, 80), title: str(note.title, 100), body: str(note.body, 5000) }));
  run.tasks = listing(input.tasks, 100).map(task => ({ id: str(task.id, 80), title: str(task.title, 100), done: task.done === true }));
  run.events = listing(input.events, 100).filter(event => date(event.date)).map(event => ({ id: str(event.id, 80), title: str(event.title, 100), date: event.date }));
  run.design = listing(input.design, 40).filter(item => ["text", "circle", "rectangle"].includes(item.type)).map(item => ({
    id: str(item.id, 80), type: item.type, text: str(item.text, 140),
    color: typeof item.color === "string" && /^#[a-f0-9]{6}$/i.test(item.color) ? item.color : "#e2e8f0",
    x: clamp(item.x, 0, 90, 10), y: clamp(item.y, 0, 85, 10), size: clamp(item.size, 12, 70, 26)
  }));
  run.windows = appKeys.flatMap(app => {
    const window = listing(input.windows, 20).find(item => item.app === app);
    return window ? [{ app, state: ["normal", "minimized", "maximized"].includes(window.state) ? window.state : "normal",
      x: clamp(window.x, 0, 3000, 40), y: clamp(window.y, 0, 1500, 40), w: clamp(window.w, 294, 1800, 600),
      h: clamp(window.h, 240, 1400, 480), z: clamp(window.z, 1, 10000, 1) }] : [];
  });
  run.read = Array.isArray(input.read) ? input.read.filter(id => (mission?.mail ?? []).some(mail => mail.id === id) || id === "welcome").slice(0, 30) : [];
  run.shortcuts = Array.isArray(input.shortcuts) ? [...new Set(input.shortcuts.filter(key => appKeys.includes(key)))] : [];
  run.selectedMail = run.read.includes(input.selectedMail) ? input.selectedMail : "";
  run.tried = input.tried === true;
  run.calculator = str(input.calculator, 140);
  run.calculatorResult = str(input.calculatorResult, 160);
  run.browserPage = ["home", "business", "safety", "sheets"].includes(input.browserPage) ? input.browserPage : "home";
  run.sheetFilter = str(input.sheetFilter, 80);
  run.sheetSort = str(input.sheetSort, 1);
  run.sheetDescending = input.sheetDescending === true;
  return run;
}

export function normalizeSave(input) {
  if (!record(input) || input.version !== 1 || !record(input.profile) || !record(input.completed) || !record(input.runs)) {
    throw new Error("This file is not a supported SkillVerse version 1 save.");
  }
  const save = freshSave();
  save.profile.name = str(input.profile.name, 24).trim() || "Explorer";
  save.profile.avatar = avatars.includes(input.profile.avatar) ? input.profile.avatar : avatars[0];
  save.profile.goal = str(input.profile.goal, 160);
  for (const [id, value] of Object.entries(input.completed)) {
    if (Object.hasOwn(missionById, id) && date(value)) save.completed[id] = value;
  }
  for (const mission of missions) {
    if (Object.hasOwn(input.runs, mission.id)) save.runs[mission.id] = safeRun(input.runs[mission.id], mission);
  }
  save.sandbox = safeRun(input.sandbox);
  if (record(input.activity)) for (const [key, value] of Object.entries(input.activity).slice(-1460)) {
    if (date(key)) save.activity[key] = Math.floor(clamp(value, 0, 1000, 0));
  }
  if (record(input.careerHistory)) for (const [key, value] of Object.entries(input.careerHistory).slice(0, 30)) {
    if (/^[a-z][a-z-]{0,40}$/.test(key) && record(value) && date(value.date)) {
      save.careerHistory[key] = { date: value.date, likes: ["Loved it", "Curious", "Less interested"].includes(value.likes) ? value.likes : "",
        reflection: str(value.reflection, 300) };
    }
  }
  const settings = input.settings;
  if (record(settings)) {
    if (["system", "reduce", "full"].includes(settings.motion)) save.settings.motion = settings.motion;
    save.settings.sound = settings.sound === true;
    save.settings.wallpaper = wallpapers.includes(settings.wallpaper) ? settings.wallpaper : wallpapers[0];
  }
  return save;
}
