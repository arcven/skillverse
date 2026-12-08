import { appKeys } from "../core/progress.js";
import { button, escape, icon, missionLabel } from "../ui/components.js";
import { apps, objectiveList, renderApp } from "./apps.js";

export const shortcuts = { n: "notes", f: "files", c: "calculator" };

function appButton(app, css, action = "open-app", selected = false) {
  const meta = apps[app];
  return '<button type="button" data-action="' + action + '" data-id="' + app + '" data-focus-key="' + action + '-' + app +
    '" class="' + css + (selected ? ' selected' : '') + '" style="--app-color:' + meta.color + '" aria-label="' + meta.label + '" title="' + meta.label + '">' +
    icon(meta.icon, 19) + '<span>' + meta.label + '</span></button>';
}

function control(action, label, app, glyph) {
  return '<button type="button" class="window-control" data-action="' + action + '" data-id="' + app + '" aria-label="' + label +
    '" title="' + label + '">' + icon(glyph, 15) + '</button>';
}

function missionPanel(mission, run, result, completed) {
  return '<aside class="mission-panel"><div class="mission-brief"><a class="breadcrumbs" href="#/missions/' + mission.world + '">All district missions</a>' +
    '<div class="mission-meta">' + missionLabel(mission) + '<span>' + icon("clock", 15) + mission.minutes + ' min</span><span class="xp">' +
    icon("bolt", 15) + mission.xp + ' XP</span></div><h1>' + mission.title + '</h1><p>' + mission.story + '</p></div>' +
    '<details class="mission-objectives" open><summary>Mission objectives</summary>' + objectiveList(mission, run) + '</details>' +
    '<details class="mission-hint"><summary>' + icon("help", 16) + 'Need a hint?</summary><p>' + mission.hint + '</p></details>' +
    '<div class="button-row">' + button("Check mission", "check-mission", "primary", "", "check") +
    button(completed ? "Replay" : "Restart", "restart-run", "secondary") + '</div>' +
    (result ? '<article class="mission-feedback ' + (result.passed ? "success" : "pending") + '" role="status"><h2>' +
      (result.passed ? (result.xp ? "Mission complete · +" + result.xp + " XP" : "Replay complete") : "There’s still work to do") +
      '</h2><p>' + (result.passed ? mission.feedback : "Review the objectives marked To do. You can keep working and check again.") + '</p>' +
      (result.unlocked.length ? '<p class="xp">' + result.unlocked.map(badge => escape(badge.name)).join(" · ") + '</p>' : "") + '</article>' :
      completed ? '<p class="completed">' + icon("check", 17) + 'Completed before</p>' : "") + '</aside>';
}

export function desktop(run, mission, save, result) {
  const visible = run.windows.filter(window => window.state !== "minimized");
  const top = [...visible].sort((a,b) => b.z - a.z)[0]?.app;
  const pinned = mission ? [...new Set([...mission.apps, "tasks"])] : ["mail", "spreadsheet", "files", "notes", "calculator", "browser"];
  return '<div class="skillos-layout' + (mission ? " with-mission" : "") + '">' +
    (mission ? missionPanel(mission, run, result, Object.hasOwn(save.completed, mission.id)) : '') +
    '<section class="skillos" aria-label="SkillOS virtual desktop"><header class="os-header"><div>' + icon("monitor", 18) +
    (mission ? '<strong>SkillOS</strong><span>Mission workspace</span>' : '<h1>SkillOS</h1><span>Free practice</span>') +
    '</div><span class="os-local">' + icon("lock", 14) + 'Local workspace</span></header>' +
    '<div class="desktop-stage ' + save.settings.wallpaper.toLowerCase().replace(" ", "-") + '" data-stage>' +
    '<div class="desktop-wallpaper" aria-hidden="true"><div></div><span>SkillOS</span></div>' +
    '<div class="desktop-icons">' + pinned.map(app => appButton(app, "desktop-icon")).join("") + '</div>' +
    (mission?.id === "shortcuts" || !mission ? '<div class="shortcut-console"><div class="shortcut-target" tabindex="0" data-shortcuts data-focus-key="keyboard-control" aria-label="Desktop keyboard control. Press N for Notes, F for Files or C for Calculator.">Desktop keyboard control</div><div class="key-row">' +
      Object.entries(shortcuts).map(([key, app]) => button(key.toUpperCase(), "shortcut", "secondary compact", app)).join("") + '</div></div>' : "") +
    visible.map(window => {
      const meta = apps[window.app];
      return '<section class="os-window ' + window.state + (top === window.app ? " focused" : "") + '" data-window="' + window.app +
        '" aria-label="' + meta.label + '" style="--x:' + window.x + 'px;--y:' + window.y + 'px;--w:' + window.w + 'px;--h:' + window.h + 'px;--z:' + window.z + '">' +
        '<header class="window-title" data-drag><span style="color:' + meta.color + '">' + icon(meta.icon, 17) + '</span><strong>' +
        meta.label + '</strong><div class="window-controls">' +
        control("minimize-app", "Minimize " + meta.label, window.app, "minimize") +
        control("maximize-app", (window.state === "maximized" ? "Restore " : "Maximize ") + meta.label, window.app, "maximize") +
        control("close-app", "Close " + meta.label, window.app, "close") +
        '</div></header><div class="window-content" data-window-content="' + window.app + '" tabindex="0">' +
        renderApp[window.app](run, mission) + '</div><div aria-hidden="true" class="window-resize" data-resize></div></section>';
    }).join("") + '</div><footer class="taskbar"><details class="launcher"><summary>' + icon("grid", 17) + '<span>Apps</span></summary>' +
    '<nav class="launcher-menu" aria-label="SkillOS application launcher">' + appKeys.map(app => appButton(app, "task-button", "launch-app")).join("") + '</nav></details>' +
    '<div class="taskbar-apps" aria-label="Open apps">' + run.windows.map(window => appButton(window.app, "task-button", "task-app", window.app === top)).join("") + '</div></footer></section></div>';
}

export function focusWindow(run, app) {
  const window = run.windows.find(item => item.app === app);
  if (!window) return;
  const max = Math.max(0, ...run.windows.map(item => item.z));
  if (max >= 9999) {
    [...run.windows].sort((a,b) => a.z - b.z).forEach((item, i) => { item.z = i + 1; });
  }
  window.z = Math.max(...run.windows.map(item => item.z)) + 1;
}

export function openWindow(run, app, width) {
  if (!Object.hasOwn(apps, app)) return;
  let window = run.windows.find(item => item.app === app);
  if (!window) {
    const offset = 32 + (run.windows.length % 6) * 19;
    window = { app, state: "normal", x: Math.min(116 + offset, Math.max(0, width - 596)), y: offset,
      w: app === "spreadsheet" ? 740 : 565, h: app === "calculator" ? 438 : 470, z: 1 };
    run.windows.push(window);
  }
  if (window.state === "minimized") window.state = "normal";
  focusWindow(run, app);
}

export function wireWindowMovement(root, getRun, onSave) {
  root.addEventListener("pointerdown", event => {
    const element = event.target.closest("[data-window]");
    const stage = element?.closest("[data-stage]");
    const run = getRun();
    const window = run?.windows.find(item => item.app === element?.dataset.window);
    if (!window || !stage) return;
    const largest = Math.max(0, ...run.windows.filter(item => item.state !== "minimized").map(item => item.z));
    if (window.z !== largest) {
      focusWindow(run, window.app);
      for (const item of stage.querySelectorAll("[data-window]")) item.classList.toggle("focused", item === element);
      element.style.setProperty("--z", window.z);
      onSave();
    }
    const resizing = Boolean(event.target.closest("[data-resize]"));
    if (event.button !== 0 || event.target.closest("button") || window.state !== "normal" ||
        (!resizing && !event.target.closest("[data-drag]")) || stage.clientWidth < 600) return;
    event.preventDefault();
    const start = { x: event.clientX, y: event.clientY, left: element.offsetLeft, top: element.offsetTop,
      width: element.offsetWidth, height: element.offsetHeight };
    element.setPointerCapture(event.pointerId);
    const drag = next => {
      const dx = next.clientX - start.x, dy = next.clientY - start.y;
      if (resizing) {
        window.w = Math.min(stage.clientWidth - start.left, Math.max(294, start.width + dx));
        window.h = Math.min(stage.clientHeight - start.top, Math.max(240, start.height + dy));
        element.style.setProperty("--w", window.w + "px");
        element.style.setProperty("--h", window.h + "px");
      } else {
        window.x = Math.max(0, Math.min(stage.clientWidth - Math.min(start.width, 294), start.left + dx));
        window.y = Math.max(0, Math.min(stage.clientHeight - 70, start.top + dy));
        element.style.setProperty("--x", window.x + "px");
        element.style.setProperty("--y", window.y + "px");
      }
    };
    const end = () => {
      element.removeEventListener("pointermove", drag);
      element.removeEventListener("lostpointercapture", end);
      onSave();
    };
    element.addEventListener("pointermove", drag);
    element.addEventListener("lostpointercapture", end);
  });
}
