import { worlds } from "../content/catalog.js";
import { guides } from "../content/guides.js";
import { missionById, missions } from "../content/missions.js";
import { skills } from "../core/progress.js";
import { escape, icon, logo, link, missionLabel } from "./components.js";
import { worldArt } from "./world-art.js";

export function worldCard(world, detail = false) {
  return '<article class="world-card' + (world.available ? "" : " future") + '" style="--world:' + world.accent + '"><div class="world-image">' +
    worldArt(world.art) + '<span class="world-status">' + icon(world.available ? "bolt" : "lock", 13) + (world.available ? "Playable" : "Future expansion") +
    '</span><span class="world-symbol">' + icon(world.icon, 24) + '</span></div><div class="world-copy"><h3>' + world.title + '</h3><p>' +
    world.description + '</p>' + (detail && world.topics ? '<p class="topics">' + world.topics + '</p>' : "") +
    (world.available ? link("Explore district", "#/missions/" + world.id, "text-button") : '') + '</div></article>';
}

export function mapScene() {
  return '<div class="universe" data-universe>' + worldArt() +
    '<button type="button" class="map-pin entrepreneur" data-action="world-preview" data-id="entrepreneur" aria-pressed="false">' + icon("briefcase", 15) + 'Entrepreneur</button>' +
    '<button type="button" class="map-pin technology" data-action="world-preview" data-id="technology" aria-pressed="false">' + icon("cpu", 15) + 'Technology</button>' +
    '<button type="button" class="map-pin finance" data-action="world-preview" data-id="finance" aria-pressed="false">' + icon("chart", 15) + 'Finance</button>' +
    '<div class="map-readout" data-map-readout aria-live="polite"><span class="signal"></span>Select a district to preview it</div></div>';
}

const faqs = [
  ["How much does it cost?", "All fifteen launch missions, SkillOS, the world map and career profiles are free to use."],
  ["Do I need an account?", "You can start right away. Choose a nickname and avatar for the profile stored in this browser."],
  ["Where is my progress saved?", "SkillVerse saves your profile, work and mission results in this browser. Export a JSON backup from Settings when changing devices or before clearing website data."],
  ["Can I play on my phone or offline?", "SkillOS switches to full-screen apps on smaller devices. Once SkillVerse finishes preparing its offline cache on a supported browser, the core missions work without a connection."],
  ["Are the business results real?", "Every scenario uses fictional money, fixed rules and simulated outcomes. You can change a plan and run the same assumptions again."]
];

export function landing() {
  const sample = missionById["first-startup"];
  return '<header class="public-header"><div class="frame public-nav">' + logo() + '<nav aria-label="Main">' +
    '<a href="#/worlds">Worlds</a><a href="#/missions">Missions</a><a href="#/careers">Careers</a><a href="#/desktop">SkillOS</a></nav>' +
    link("Enter SkillVerse", "#/dashboard", "primary nav-enter") +
    '<details class="mobile-menu"><summary aria-label="Navigation">' + icon("menu") + '</summary><nav aria-label="Mobile main"><a href="#/worlds">Worlds</a><a href="#/missions">Missions</a><a href="#/careers">Careers</a><a href="#/desktop">SkillOS</a></nav></details></div></header>' +
    '<main id="main" tabindex="-1"><section class="hero"><div class="frame hero-layout"><div class="hero-copy">' +
    '<p class="hero-kicker"><span class="signal"></span>REAL SKILLS. VIRTUAL WORLDS.</p><h1>Don’t just learn<br class="desktop-break"> about the real world.<br><em>Experience it.</em></h1>' +
    '<p class="hero-description">Enter interactive virtual worlds, explore careers, solve realistic challenges and develop skills that actually matter.</p>' +
    '<div class="button-row">' + link("Enter SkillVerse", "#/dashboard", "primary hero-cta", "rocket") + link("Explore Worlds", "#/worlds", "secondary hero-cta", "map") +
    '</div></div>' + mapScene() + '</div></section>' +
    '<div class="quick-strip"><div class="frame"><span>' + icon("target", 18) + '<b>' + missions.length + '</b> playable missions</span><span>' + icon("monitor", 18) +
    'Hands-on virtual desktop</span><span>' + icon("shield", 18) + 'Free · No account required</span></div></div>' +
    '<section class="frame landing-section"><div class="section-head"><div><p class="eyebrow">THE WORLD MAP</p><h2>Choose your world.</h2><p>Step into a district and try the work for yourself.</p></div>' +
    link("View world map", "#/worlds", "secondary", "map") + '</div><div class="world-grid landing-worlds">' + worlds.slice(0, 3).map(world => worldCard(world)).join("") + '</div></section>' +
    '<section class="frame landing-section"><div class="sample-card"><div><p class="eyebrow">PLAY A SAMPLE MISSION</p><h2>' + sample.title +
    '</h2><p>What can you build with ₹50,000 in fictional capital? Pick a product, set your price and see what your choices do to cash and profit.</p><div class="button-row">' +
    link("Play this mission", "#/mission/" + sample.id, "primary", "play") + '</div></div><div class="sample-meta"><span class="tile-icon">' + icon("briefcase", 32) +
    '</span>' + missionLabel(sample) + '<span>' + icon("clock", 17) + '8 min</span><span class="xp">' + icon("bolt", 17) + '+85 XP</span></div></div></section>' +
    '<section class="frame landing-section"><div class="section-head"><div><p class="eyebrow">HOW IT WORKS</p><h2>Learn by doing.</h2></div></div><div class="feature-grid">' +
    feature("map", "Pick a district", "Explore startup operations or put your digital skills to work.") +
    feature("monitor", "Use the tools", "Read the brief, open the apps you need and complete real tasks inside SkillOS.") +
    feature("trophy", "Build your skills", "Earn XP for completed objectives and follow your progress across seven skill trees.") +
    '</div><ul class="landing-skills" aria-label="Skills you can develop">' + skills.map(skill => '<li>' + escape(skill) + '</li>').join("") +
    '</ul></section><section class="frame landing-section"><div class="feature-top"><div><p class="eyebrow">CAREER EXPLORER</p><h2>Try the work. Find what interests you.</h2><p>Compare ten careers, see the tools people use and reflect on the activities you enjoyed.</p></div>' +
    link("Explore careers", "#/careers", "secondary", "users") + '</div><div class="feature-grid">' +
    [missionById["turnaround"], missionById["spreadsheet-master"], missionById["safety"]].map(mission =>
      '<a class="feature mini-mission" href="#/mission/' + mission.id + '"><span class="eyebrow">FEATURED CHALLENGE</span><strong>' + mission.title +
      '</strong><span class="muted">' + mission.minutes + ' min · ' + mission.xp + ' XP</span></a>').join("") + '</div></section>' +
    '<section class="frame landing-section faq" id="questions"><p class="eyebrow">BEFORE YOU PLAY</p><h2>Frequently asked questions</h2>' +
    faqs.map(([question, answer]) => '<details><summary>' + question + icon("chevron", 18) + '</summary><p>' + answer + '</p></details>').join("") +
    '</section><section class="frame landing-section" id="privacy"><div class="feature-top"><div><p class="eyebrow">PRIVACY</p><h2>Your progress stays with you.</h2>' +
    '<p>SkillVerse stores your nickname, work and achievements on this device. Export a backup anytime from Settings.</p></div>' +
    link("Privacy and settings", "#/settings", "secondary", "shield") + '</div></section></main>' +
    '<footer class="public-footer"><div class="frame">' + logo() + '<p>Real Skills. Virtual Worlds.</p><a href="#/settings">Privacy</a><a href="#/guides">Practice guides</a></div></footer>';
}

function feature(glyph, title, copy) {
  return '<article class="feature"><span class="tile-icon">' + icon(glyph) + '</span><h3>' + title + '</h3><p>' + copy + '</p></article>';
}

export function practiceGuides() {
  return '<div class="page-intro"><p class="eyebrow">SKILLVERSE LIBRARY</p><h1>Practice guides</h1><p>Read a short walkthrough before trying a related mission.</p></div><div class="feature-grid">' +
    guides.map(guide => '<a class="feature mini-mission" href="./learn/' + escape(guide.slug) + '/"><strong>' +
      escape(guide.title) + '</strong><span>' + escape(guide.description) + '</span></a>').join("") +
    '</div><div class="section-head app-section"><h2>Mission previews</h2></div><ul class="preview-index">' + missions.map(mission =>
      '<li><a href="./preview/' + mission.id + '/">' + escape(mission.title) + '</a></li>').join("") + '</ul>';
}
