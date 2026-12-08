export const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const paths = {
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c4 4 4 12 0 16-4-4-4-12 0-16z"/>',
  play: '<path d="m9 5 11 7-11 7z" fill="currentColor" stroke-width="1"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-11 0v2h4v-2"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
  chart: '<path d="M3 3v18h18M7 17v-4m5 4V8m5 9V5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a1.7 1.7 0 0 0 1.2-2.9 1.7 1.7 0 0 1 1.2-2.9H18c2.6 0 3-2.7 3-3.5A9 9 0 0 0 12 3z"/><path d="M7 12h.01M9 8h.01m5-1h.01m3 4h.01" stroke-width="3"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m2-15a3 3 0 0 1 0 6m4 9v-2a4 4 0 0 0-3-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  shield: '<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10z"/><path d="m9 12 2 2 4-4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  trophy: '<path d="M8 21h8m-4-5v5M7 4h10v7a5 5 0 0 1-10 0zm0 1H3v2a5 5 0 0 0 4 5m10-7h4v2a5 5 0 0 1-4 5"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  flag: '<path d="M5 21V4m0 1c6-5 8 4 14 0v10c-6 4-8-5-14 0"/>',
  trend: '<path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>',
  sheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11m6-11v11"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star: '<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.2-.9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m8 10 4 4 4-4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  calculator: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6m-6 5h.01m6 0h.01m-6 4h.01m6 0h.01" stroke-width="2.5"/>',
  notes: '<path d="M5 3h14v14l-4 4H5zm3 5h8m-8 4h8m-8 4h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-7 8h2m3 0h2"/>',
  tasks: '<path d="M9 5h11M9 12h11M9 19h11M3 5l1 1 2-2m-3 8 1 1 2-2m-3 8 1 1 2-2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 4 2c-1 .8-1.5 1-1.5 2.5m0 3h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  minimize: '<path d="M5 12h14"/>',
  maximize: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  rocket: '<path d="M8 15c-2-1-4-1-5 1v4h4c2-1 2-3 1-5zm0 0 3 3 3-5m-6 2-3-3 5-3m0 0c2-4 6-6 11-6 0 5-2 9-7 11l-4-5z"/><circle cx="15.5" cy="8.5" r="1.5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5m-13 7v4h16v-4"/>',
  signal: '<path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0m-10 4a4 4 0 0 1 6 0m-3 4h.01M3 3l18 18"/>',
  pin: '<path d="M12 22s7-6 7-13a7 7 0 1 0-14 0c0 7 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/>'
};

export function icon(name, size = 20) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] ?? paths.star) + '</svg>';
}

export const logo = () => '<a href="#/" class="brand" aria-label="SkillVerse home"><img src="./assets/icon.svg" width="36" height="36" alt=""><span>Skill<span>Verse</span></span></a>';
export const link = (label, to, type = "primary", glyph = "") =>
  '<a class="button ' + type + '" href="' + to + '">' + (glyph ? icon(glyph, 17) : "") + escape(label) + '</a>';
export const button = (label, action, type = "secondary", detail = "", glyph = "") =>
  '<button class="button ' + type + '" type="button" data-action="' + action + '" data-id="' + escape(detail) + '">' +
  (glyph ? icon(glyph, 17) : "") + escape(label) + '</button>';
export const field = (label, input) => '<label class="field"><span>' + escape(label) + '</span>' + input + '</label>';
export const empty = text => '<p class="empty">' + escape(text) + '</p>';
export const missionLabel = mission => '<span class="difficulty ' + mission.level.toLowerCase() + '">' + escape(mission.level) + '</span>';
