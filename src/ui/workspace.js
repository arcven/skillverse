import { worlds, careers } from "../content/catalog.js";
import { missions, missionById } from "../content/missions.js";
import { avatars, badges, dayKey, progression, skills, wallpapers } from "../core/progress.js";
import { button, empty, escape, field, icon, link, logo, missionLabel } from "./components.js";
import { mapScene, worldCard } from "./public.js";

const navigation = [
  ["dashboard", "Command Center", "grid"], ["worlds", "World Map", "map"], ["missions", "Missions", "target"],
  ["desktop", "SkillOS", "monitor"], ["skills", "Skill Trees", "layers"], ["achievements", "Achievements", "trophy"],
  ["careers", "Career Explorer", "briefcase"], ["settings", "Settings", "settings"]
];

export function workspace(section, contents, save, wide = false) {
  const player = progression(save);
  const active = section === "mission" ? "missions" : section;
  const nav = navigation.map(([id, label, glyph]) => '<a href="#/' + id + '"' + (id === active ? ' aria-current="page"' : "") +
    '>' + icon(glyph, 19) + '<span>' + label + '</span></a>').join("");
  return '<div class="workspace' + (wide ? " workspace-wide" : "") + '"><aside class="sidebar">' + logo() +
    '<nav aria-label="SkillVerse">' + nav + '</nav><a class="sidebar-bottom" href="#/guides">' + icon("help", 17) + 'Practice guides</a></aside>' +
    '<div class="workspace-shell"><header class="workspace-header"><div class="workspace-header-left"><details class="mobile-menu"><summary aria-label="Workspace navigation">' +
    icon("menu") + '</summary><nav aria-label="Mobile SkillVerse">' + nav + '</nav></details><span class="workspace-label">' +
    (navigation.find(([id]) => id === active)?.[1] ?? "Mission") + '</span></div><div class="header-right">' +
    '<span class="offline" data-offline hidden>' + icon("signal", 14) + 'Offline</span><span class="header-xp">' + icon("bolt", 17) + player.xp +
    ' XP</span><a href="#/settings" class="avatar" aria-label="Edit local profile">' + escape(save.profile.avatar) + '</a></div></header>' +
    '<main id="main" tabindex="-1" class="workspace-main' + (wide ? " wide" : "") + '">' + contents + '</main></div></div>';
}

function heading(tag, title, description) {
  return '<div class="page-intro"><p class="eyebrow">' + tag + '</p><h1>' + escape(title) + '</h1><p>' + escape(description) + '</p></div>';
}

export function mapPage() {
  return heading("EXPLORE SKILLVERSE", "World Map", "Select a district to inspect it. There are " + missions.length + " playable missions across the open districts.") +
    '<div class="map-panel">' + mapScene() + '</div><div class="world-grid all-worlds">' + worlds.map(world => worldCard(world, true)).join("") + '</div>';
}

export function missionCard(mission, save) {
  const world = worlds.find(item => item.id === mission.world);
  const completed = Object.hasOwn(save.completed, mission.id);
  return '<article class="mission-card" style="--world:' + world.accent + '"><div class="mission-card-top"><span class="tile-icon">' +
    icon(world.icon) + '</span>' + missionLabel(mission) + '</div><p class="card-category">' + world.title + '</p><h3>' + mission.title + '</h3><p>' +
    mission.story + '</p><div class="mission-meta"><span>' + icon("clock", 15) + mission.minutes + ' min</span><span class="xp">' + icon("bolt", 15) +
    mission.xp + ' XP</span>' + (completed ? '<span class="completed">' + icon("check", 16) + 'Completed</span>' : "") +
    '</div>' + link(completed ? "Open for replay" : save.runs[mission.id] ? "Continue mission" : "Open mission",
      "#/mission/" + mission.id, "secondary", "play") + '</article>';
}

export function missionList(save, world, difficulty, query) {
  const shown = missions.filter(mission => (!world || mission.world === world) && (!difficulty || mission.level === difficulty) &&
    (!query || (mission.title + " " + mission.skills.join(" ")).toLowerCase().includes(query.toLowerCase())));
  return heading("MISSION DIRECTORY", world ? worlds.find(item => item.id === world)?.title ?? "Missions" : "Missions",
    "Build, troubleshoot and make decisions in " + missions.length + " playable workplace scenarios.") +
    '<form class="filters" data-form="mission-filter">' + field("District", '<select name="world"><option value="">All districts</option>' +
      worlds.filter(item => item.available).map(item => '<option value="' + item.id + '"' + (item.id === world ? " selected" : "") + '>' + item.title + '</option>').join("") + '</select>') +
    field("Difficulty", '<select name="difficulty"><option value="">All levels</option>' + ["Beginner", "Intermediate", "Advanced"].map(level =>
      '<option' + (level === difficulty ? " selected" : "") + '>' + level + '</option>').join("") + '</select>') +
    field("Search", '<input name="query" type="search" maxlength="50" placeholder="Search missions or skills" value="' + escape(query) + '">') +
    '<button class="button secondary">Apply filters</button></form><div class="mission-grid">' +
    (shown.length ? shown.map(mission => missionCard(mission, save)).join("") : empty("No missions match these filters.")) + '</div>';
}

function radar(skillCounts) {
  const center = [150, 132];
  const point = (i, amount) => {
    const angle = i * Math.PI * 2 / skills.length - Math.PI / 2;
    return [center[0] + Math.cos(angle) * amount, center[1] + Math.sin(angle) * amount];
  };
  const anglePlot = radius => skills.map((_, i) => point(i, radius).join(",")).join(" ");
  const short = ["Business", "Finance", "Digital", "Talk", "Problem solving", "Design", "Productivity"];
  const values = skills.map((skill, i) => point(i, 82 * (skillCounts[skill] / missions.filter(mission => mission.skills.includes(skill)).length)).join(",")).join(" ");
  return '<svg class="radar" role="img" aria-label="' + escape(skills.map(skill => skill + " " + skillCounts[skill]).join(", ")) +
    '" viewBox="0 0 300 245">' + [22,42,62,82].map(radius => '<polygon points="' + anglePlot(radius) + '" fill="none" stroke="#38415a"/>').join("") +
    skills.map((_, i) => '<polyline points="' + center.join(",") + ' ' + point(i, 82).join(",") + '" stroke="#38415a"/>').join("") +
    '<polygon points="' + values + '" fill="#9b76ff" fill-opacity=".29" stroke="#b893ff" stroke-width="2"/>' +
    '<circle cx="150" cy="132" r="3" fill="#a884ff"/>' + short.map((label, i) => {
      const [x,y] = point(i, 100);
      return '<text x="' + x + '" y="' + (y + 3) + '" fill="#b7bfd4" text-anchor="middle" font-size="10">' + label + '</text>';
    }).join("") + '</svg>';
}

function activity(save) {
  const now = new Date();
  const days = Array.from({ length: 28 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - 27 + index);
    const day = dayKey(date), count = save.activity[day] ?? 0;
    return '<li class="' + (count ? "did-play" : "") + '" title="' + day + ' · ' + count + ' finished" aria-label="' + day + ' · ' +
      count + ' missions finished">' + (count || date.getDate()) + '</li>';
  });
  return '<ol class="activity" aria-label="Mission finishes over the last 28 days">' + days.join("") + '</ol>';
}

export function dashboard(save) {
  const player = progression(save);
  const remaining = missions.filter(mission => !Object.hasOwn(save.completed, mission.id));
  const resume = remaining.find(mission => save.runs[mission.id]) ?? remaining[0];
  const bySkills = [...remaining].sort((a, b) =>
    b.skills.reduce((sum, skill) => sum + player.skillCounts[skill], 0) - a.skills.reduce((sum, skill) => sum + player.skillCounts[skill], 0));
  const date = dayKey().replaceAll("-", "");
  const dailyList = remaining.length ? remaining : missions;
  const daily = dailyList[Number(date) % dailyList.length];
  const explored = Object.entries(save.careerHistory).sort((a, b) => b[1].date.localeCompare(a[1].date)).slice(0, 4);
  return '<div class="dashboard-welcome"><div class="dashboard-hero"><p class="eyebrow"><span class="signal"></span>MISSION CONTROL</p><h1>Welcome, ' +
    escape(save.profile.name) + '.</h1><p>' + (resume ? 'Your next learning objective is ready.' : 'You’ve completed every launch mission. Revisit a scenario to test a different approach.') +
    '</p>' + link(resume ? "Continue learning" : "Replay a mission", resume ? "#/mission/" + resume.id : "#/missions", "primary", "play") +
    '</div><article class="panel player-panel"><div class="player-top"><a class="avatar large" href="#/settings" aria-label="Edit local profile">' + escape(save.profile.avatar) +
    '</a><div><span class="eyebrow">LEVEL ' + player.level + '</span><h2>' + player.rank + '</h2></div></div><div class="progress" role="progressbar" aria-label="XP toward next level" aria-valuenow="' +
    Math.round(player.percent) + '"><span style="width:' + player.percent + '%"></span></div><p class="muted">' + player.xp + ' XP total · ' +
    (player.level === 10 ? 'Highest rank' : player.next + ' XP for next level') + '</p></article></div>' +
    '<div class="stat-grid"><div class="panel stat">' + icon("flag") + '<strong>' + player.completed.length + ' / ' + missions.length + '</strong><span>Missions completed</span></div><div class="panel stat">' +
    icon("map") + '<strong>' + worlds.filter(world => world.available).length + '</strong><span>Playable districts</span></div><div class="panel stat">' + icon("trophy") + '<strong>' + player.badges.length + ' / ' +
    badges.length + '</strong><span>Achievements</span></div></div>' +
    '<div class="dashboard-grid"><article class="panel"><h2>Skill development</h2>' + radar(player.skillCounts) + link("View skill trees", "#/skills", "text-button") +
    '</article><article class="panel"><h2>Learning activity</h2><p class="muted">The last 28 days</p>' + activity(save) + '</article>' +
    '<article class="panel"><p class="eyebrow">OPTIONAL DAILY CHALLENGE</p><h2>' + daily.title + '</h2><p>' + daily.minutes + ' min · ' + daily.level +
    '</p>' + link("View challenge", "#/mission/" + daily.id, "secondary", "play") + '</article><article class="panel"><h2>Personal learning goal</h2><form data-form="goal">' +
    field("What would you like to practise?", '<textarea name="goal" rows="3" maxlength="160" placeholder="Example: Learn to build a budget">' + escape(save.profile.goal) +
    '</textarea>') + '<button class="button secondary">Save goal</button></form></article>' +
    '<article class="panel"><h2>Recent achievements</h2>' + (player.badges.length ? '<ul class="plain-list">' + player.badges.slice(-4).reverse().map(badge =>
      '<li>' + icon(badge.icon, 17) + badge.name + '</li>').join("") + '</ul>' : empty("Your first completed mission earns a badge.")) +
    link("All achievements", "#/achievements", "text-button") + '</article><article class="panel"><h2>Career exploration history</h2>' +
    (explored.length ? '<ul class="plain-list">' + explored.map(([key, item]) => {
      const career = careers.find(entry => entry.id === key);
      return career ? '<li><a href="#/careers/' + key + '">' + career.name + '</a><span>' + escape(item.likes || item.date) + '</span></li>' : "";
    }).join("") + '</ul>' : empty("Open a career profile to start your history.")) + link("Explore careers", "#/careers", "text-button") + '</article></div>' +
    '<div class="section-head app-section"><div><h2>Recommended missions</h2><p>' + (player.completed.length ? 'Continue building related skills.' : 'Start with a launch mission.') +
    '</p></div>' + link("All missions", "#/missions", "secondary") + '</div><div class="mission-grid">' +
    (bySkills.length ? bySkills.slice(0, 3).map(mission => missionCard(mission, save)).join("") : empty("All launch missions are complete.")) +
    '</div><div class="section-head app-section"><div><h2>Unlocked worlds</h2></div></div><div class="world-grid">' +
    worlds.filter(world => world.available).map(world => worldCard(world)).join("") + '</div>';
}

export function skillPage(save) {
  return heading("YOUR PROGRESS", "Skill Trees", "Complete the missions connected to a skill to unlock its nodes.") +
    '<div class="skill-grid">' + skills.map((skill, index) => '<article class="panel skill-tree"><h2><span class="tile-icon">' +
      icon(["briefcase", "chart", "cpu", "users", "target", "palette", "calendar"][index]) + '</span>' + skill + '</h2><ol>' +
      missions.filter(mission => mission.skills.includes(skill)).map(mission => {
        const unlocked = Object.hasOwn(save.completed, mission.id);
        return '<li><a href="#/mission/' + mission.id + '"><span class="skill-node' + (unlocked ? " unlocked" : "") + '">' +
          icon(unlocked ? "check" : "lock", 15) + '</span><span><strong>' + mission.title +
          '</strong><small>' + (unlocked ? "Unlocked" : "Complete mission to unlock") + '</small></span></a></li>';
      }).join("") + '</ol></article>').join("") + '</div>';
}

export function achievements(save) {
  return heading("YOUR PROGRESS", "Achievements", "Earn badges by completing mission objectives. Download earned badges as images without profile details.") +
    '<div class="feature-grid">' + badges.map(badge => {
      const earned = badge.earn(save);
      return '<article class="panel badge-card' + (earned ? " earned" : "") + '"><span class="tile-icon">' + icon(badge.icon, 24) +
        '</span><span class="difficulty">' + (earned ? "Earned" : "Locked") + '</span><h2>' + badge.name + '</h2><p>' + badge.description +
        '</p>' + (earned ? button("Download badge", "badge-image", "secondary", badge.id, "download") : "") + '</article>';
    }).join("") + '</div>';
}

export function careerPage(save, id) {
  const career = careers.find(item => item.id === id);
  if (!career) return heading("CAREER EXPLORATION", "Career Explorer", "Compare workplace tasks and reflect on the activities you enjoy.") +
    '<div class="feature-grid">' + careers.map(item => '<article class="feature"><span class="tile-icon">' + icon(item.icon) +
      '</span><h2>' + item.name + '</h2><p>' + item.summary + '</p>' + link("View profile", "#/careers/" + item.id, "text-button") + '</article>').join("") + '</div>';
  const saved = save.careerHistory[id] ?? {};
  return '<p class="breadcrumbs"><a href="#/careers">Career Explorer</a> / ' + career.name + '</p>' +
    heading("CAREER PROFILE", career.name, career.summary) + '<div class="dashboard-grid">' +
    [["Responsibilities", career.duties], ["Relevant skills", career.skills], ["Common workplace tools", career.tools], ["Example task", career.task], ["Education pathways", career.path]]
      .map(([label, copy]) => '<article class="panel"><h2>' + label + '</h2><p>' + copy + '</p></article>').join("") +
    '<article class="panel"><h2>Your reflection</h2><form data-form="reflection" data-id="' + id + '">' +
    field("How did this sound?", '<select name="likes"><option value="">Select a reaction</option>' + ["Loved it", "Curious", "Less interested"].map(item =>
      '<option' + (item === saved.likes ? " selected" : "") + '>' + item + '</option>').join("") + '</select>') +
    field("What parts interested you?", '<textarea name="reflection" rows="3" maxlength="300">' + escape(saved.reflection) + '</textarea>') +
    '<button class="button secondary">Save reflection</button></form></article></div><div class="section-head app-section"><h2>Try the work</h2></div><div class="mission-grid">' +
    career.missions.map(key => missionCard(missionById[key], save)).join("") + '</div>';
}

export function settings(save, installPossible) {
  return heading("ON THIS DEVICE", "Settings", "Customize SkillVerse and manage your progress.") +
    '<div class="dashboard-grid settings-grid"><article class="panel"><h2>Local profile</h2><form data-form="profile">' +
    field("Nickname", '<input name="name" value="' + escape(save.profile.name) + '" maxlength="24" required autocomplete="off">') +
    field("Avatar", '<select name="avatar">' + avatars.map(avatar => '<option' + (avatar === save.profile.avatar ? " selected" : "") + '>' + avatar + '</option>').join("") +
    '</select>') + '<button class="button primary">Save profile</button></form></article><article class="panel"><h2>Experience</h2><form data-form="preferences">' +
    field("Animation", '<select name="motion">' + [["system", "Follow system"], ["reduce", "Reduce motion"], ["full", "Full motion"]].map(([value, label]) =>
      '<option value="' + value + '"' + (save.settings.motion === value ? " selected" : "") + '>' + label + '</option>').join("") + '</select>') +
    field("SkillOS wallpaper", '<select name="wallpaper">' + wallpapers.map(wallpaper =>
      '<option' + (save.settings.wallpaper === wallpaper ? " selected" : "") + '>' + wallpaper + '</option>').join("") + '</select>') +
    '<label class="check-field"><input type="checkbox" name="sound"' + (save.settings.sound ? " checked" : "") + '> Completion sound</label>' +
    '<button class="button primary">Save preferences</button></form></article><article class="panel"><h2>Progress data</h2><p>SkillVerse stores your progress locally. Clearing website data can erase it. Importing a backup replaces the progress on this device.</p>' +
    '<div class="button-row">' + button("Export JSON", "export", "secondary", "", "download") +
    '<label class="button secondary">Import JSON<input class="sr-only" type="file" accept=".json,application/json" data-import></label>' +
    button("Reset progress", "reset", "danger") + '</div></article><article class="panel"><h2>Offline and installation</h2>' +
    '<p>When the offline cache is ready, you can play the core missions without a connection. Use your browser’s install option where available.</p>' +
    (installPossible ? button("Install SkillVerse", "install", "secondary", "", "download") : "") +
    '<p class="muted" data-offline-ready>Preparing offline support…</p></article></div>';
}
