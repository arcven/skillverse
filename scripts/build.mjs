import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { careers, worlds } from "../src/content/catalog.js";
import { guides } from "../src/content/guides.js";
import { missionById, missions } from "../src/content/missions.js";
import { escape, icon } from "../src/ui/components.js";
import { landing } from "../src/ui/public.js";
import { pwaIcon } from "./icons.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(project, "dist");
const pagesHost = /^https:\/\/(?:[a-z0-9-]+\.)?([a-z0-9-]+\.pages\.dev)\/?$/i.exec(process.env.CF_PAGES_URL ?? "")?.[1];
const base = new URL(process.env.SKILLVERSE_URL ?? (pagesHost ? "https://" + pagesHost + "/" : "http://localhost:4173/"));
if (!["https:", "http:"].includes(base.protocol)) throw new Error("SKILLVERSE_URL must be an HTTP or HTTPS URL.");
if (base.search || base.hash || base.username || base.password) throw new Error("SKILLVERSE_URL must be a clean base URL.");
if (!base.pathname.endsWith("/")) base.pathname += "/";
const [responseHeaders, redirects] = await Promise.all([
  readFile(resolve(project, "public/_headers"), "utf8"),
  readFile(resolve(project, "public/_redirects"), "utf8")
]);
const browserPolicy = responseHeaders.match(/^\s*Content-Security-Policy: ([^\r\n]+)$/m)?.[1]
  ?.split(";").map(directive => directive.trim()).filter(directive => !directive.startsWith("frame-ancestors ")).join("; ");
const privacy = '<meta name="referrer" content="no-referrer">' +
  (browserPolicy ? '<meta http-equiv="Content-Security-Policy" content="' + escape(browserPolicy) + '">' : "");
const files = [];
const pathFormat = filename => filename.replaceAll("\\", "/");
const social = '<meta property="og:image" content="' + escape(new URL("assets/icon-512.png", base)) + '">' +
  '<meta property="og:image:width" content="512"><meta property="og:image:height" content="512">' +
  '<meta property="og:image:alt" content="The SkillVerse cube and orbit logo"><meta name="twitter:card" content="summary">';

async function emit(filename, data) {
  await writeFile(resolve(output, filename), data);
  files.push(filename);
}

async function copySource(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const source = resolve(directory, entry.name);
    const target = pathFormat(relative(project, source));
    if (entry.isDirectory()) {
      await mkdir(resolve(output, target), { recursive: true });
      await copySource(source);
    } else if (entry.isFile() && /\.(?:js|svg|png)$/.test(entry.name)) {
      await cp(source, resolve(output, target));
      files.push(target);
    }
  }
}

function documentPage({ title, description, target, body, path }) {
  const canonical = new URL(path, base);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    privacy + '<title>' + escape(title) + ' | SkillVerse</title><meta name="description" content="' + escape(description) + '">' +
    '<link rel="canonical" href="' + escape(canonical) + '"><meta property="og:type" content="article"><meta property="og:title" content="' + escape(title) + '">' +
    '<meta property="og:description" content="' + escape(description) + '"><meta property="og:url" content="' + escape(canonical) + '">' +
    social +
    '<meta name="theme-color" content="#080b16"><link rel="icon" href="../../assets/icon.svg"><link rel="stylesheet" href="../../styles.css"></head><body>' +
    '<header class="public-header"><div class="frame public-nav"><a class="brand" href="../../"><img src="../../assets/icon.svg" width="36" height="36" alt="">SkillVerse</a>' +
    '<a class="button primary" href="../../#/dashboard">Enter SkillVerse</a></div></header><main class="guide-page frame"><article>' +
    '<div class="page-intro"><h1>' + escape(title) + '</h1><p>' + escape(description) + '</p></div>' + body +
    '<div class="button-row"><a class="button primary" href="../../#/mission/' + target + '">' + icon("play", 16) +
    'Play mission</a><a class="button secondary" href="../../#/guides">All practice guides</a></div></article></main></body></html>\n';
}

await mkdir(output, { recursive: true });
for (const dir of ["assets", "src"]) {
  await mkdir(resolve(output, dir), { recursive: true });
  await copySource(resolve(project, dir));
}
for (const size of [192, 512]) await emit("assets/icon-" + size + ".png", pwaIcon(size));
for (const file of ["styles.css", "manifest.webmanifest"]) await emit(file, await readFile(resolve(project, file)));
await emit("_headers", responseHeaders);
await emit("_redirects", redirects);
await emit("404.html", '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  privacy + '<title>Page unavailable | SkillVerse</title><meta name="robots" content="noindex"><link rel="stylesheet" href="' +
  escape(base.pathname) + 'styles.css"></head><body><main class="guide-page frame"><div class="page-intro"><h1>Page unavailable</h1>' +
  '<p>Explore a new world or return to your mission dashboard.</p></div><a class="button primary" href="' +
  escape(base.pathname) + '">Return to SkillVerse</a></main></body></html>\n');
const home = await readFile(resolve(project, "index.html"), "utf8");
const structuredData = JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: "SkillVerse",
  applicationCategory: "EducationalApplication", operatingSystem: "Web browser", url: base.href,
  offers: { "@type": "Offer", price: 0, priceCurrency: "INR" }, isAccessibleForFree: true });
const metadata = '<link rel="canonical" href="' + escape(base.href) + '"><meta property="og:url" content="' + escape(base.href) +
  '">' + social +
  '<script type="application/ld+json">' + structuredData.replaceAll("<", "\\u003c") + '</script>';
const publicIndex = '<noscript><nav aria-label="Practice guides"><h2>Practice guides</h2><ul>' + guides.map(guide =>
  '<li><a href="./learn/' + guide.slug + '/">' + escape(guide.title) + '</a></li>').join("") + '</ul></nav></noscript>';
const renderedHome = home.replace(/<div id="app">.*?<\/div>/s, () => '<div id="app">' + landing() + '</div>');
await emit("index.html", renderedHome.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + privacy)
  .replace("</head>", metadata + "</head>").replace("</body>", publicIndex + "</body>"));
const urls = [base.href];
for (const guide of guides) {
  const path = "learn/" + guide.slug + "/";
  await mkdir(resolve(output, path), { recursive: true });
  const mission = missionById[guide.mission];
  await emit(path + "index.html", documentPage({ ...guide, path, target: mission.id,
    body: '<h2>Try this</h2>' + guide.paragraphs.map(paragraph => '<p>' + escape(paragraph) + '</p>').join("") +
    '<h2>Mission preview</h2><p>' + escape(mission.story) + '</p><p><a class="button text-button" href="../../preview/' +
    mission.id + '/">Read the complete brief</a></p>' }));
  urls.push(new URL(path, base).href);
}
for (const mission of missions) {
  const path = "preview/" + mission.id + "/";
  await mkdir(resolve(output, path), { recursive: true });
  await emit(path + "index.html", documentPage({ title: mission.title, description: mission.story, target: mission.id, path,
    body: '<p>' + mission.level + ' · ' + mission.minutes + ' minutes · ' + mission.xp + ' XP</p><h2>Skills practised</h2><ul>' +
    mission.skills.map(skill => '<li>' + escape(skill) + '</li>').join("") + '</ul><h2>Getting started</h2><p>' + escape(mission.hint) + '</p>' }));
  urls.push(new URL(path, base).href);
}
await emit("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  urls.map(url => "<url><loc>" + escape(url) + "</loc></url>").join("\n") + "</urlset>\n");
await emit("robots.txt", "User-agent: *\nAllow: /\nSitemap: " + new URL("sitemap.xml", base).href + "\n");

// Static hosts such as GitHub Pages do not interpret the Cloudflare redirects file.
const routeIds = {
  "/missions/:world": worlds.map(world => world.id),
  "/mission/:id": missions.map(mission => mission.id),
  "/careers/:id": careers.map(career => career.id)
};
for (const rule of redirects.trim().split(/\r?\n/)) {
  const [source, target] = rule.split(/\s+/);
  for (const id of routeIds[source] ?? [""]) {
    const route = source.slice(1).replace(/:[a-z]+/, id);
    const destination = escape(base.pathname + target.slice(1).replace(/:[a-z]+/, id));
    await mkdir(resolve(output, route), { recursive: true });
    await writeFile(resolve(output, route, "index.html"), '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=' + destination +
      '"><title>Open SkillVerse</title></head><body><a href="' + destination + '">Open SkillVerse</a></body></html>\n');
  }
}

const hash = createHash("sha256");
for (const file of [...files].sort()) {
  hash.update(file);
  hash.update(await readFile(resolve(output, file)));
}
const cache = "skillverse-" + hash.digest("hex").slice(0, 16);
const precache = files.filter(file => !file.startsWith("_") && file !== "404.html")
  .map(file => "./" + file.replace(/(?:^|\/)index\.html$/, match => match.startsWith("/") ? "/" : ""));
await emit("sw.js", `const PREFIX = "skillverse:" + self.registration.scope + ":";
const CACHE = PREFIX + ${JSON.stringify(cache)};
const SHELL = ${JSON.stringify(precache)};
self.addEventListener("install", event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(SHELL.map(path => new Request(path, { cache: "reload" }))))
));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener("message", event => {
  if (event.data === "apply-update") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.registration.scope)) return;
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    try { return await fetch(event.request); }
    catch {
      return new Response("This SkillVerse page was not cached.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  })());
});
`);
console.log("Built SkillVerse to dist/ with " + urls.length + " public pages and offline cache " + cache + ".");
