# SkillVerse

SkillVerse is a free browser game for practicing workplace skills. Work through 15 interactive missions across the Entrepreneur and Technology districts using a simulated desktop and ten virtual apps.

**[Play SkillVerse](https://arcven.github.io/skillverse/)**

- Start with **Your First Startup** from the homepage, or enter the world to explore the districts and career profiles.
- Use virtual tools to work through mission objectives and track your progress. Saves stay in your browser.
- Keep playing offline after the site caches the app.

## Run locally

1. Clone the public repository or extract the source archive to a writable folder. Install Node.js 22 or later.
2. Open a terminal in the SkillVerse folder.
3. Run `npm ci`, `npm run build` and `npm run preview`. On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution is restricted.
4. Open [the local preview](http://127.0.0.1:4173/) and choose **Enter SkillVerse**. Choose **Play this mission** on the homepage to try Your First Startup straight away.

`npm run dev` rebuilds and serves the project. Run `npm run build` after edits and restart the preview server if you changed hosting rules. Stop the server with **Ctrl+C**. The browser app uses native JavaScript modules, IndexedDB, SVG and CSS and has zero runtime package dependencies. Serve it over HTTP on localhost or over HTTPS on a host so the modules and service worker can run.

## Build and deploy

The public site builds and deploys from `main` through GitHub Actions. See [hosting, rollback and backup](DEPLOYMENT.md) for GitHub Pages and Cloudflare Pages instructions.

1. Set `SKILLVERSE_URL` to the HTTPS base URL where you intend to host the site. Include the base directory if serving under a subpath. The PowerShell form is `$env:SKILLVERSE_URL = 'https://your-domain.example/'`.
2. Run `npm run build`. Upload the **contents** of `dist/` to that host.
3. Serve nested `index.html` files at their directory URLs. The app uses hash routes, so it does not need an SPA fallback. Let browsers revalidate `sw.js` when checking for an update.
4. Visit the root URL, a page under `learn/` and a page under `preview/`. In Settings, verify the offline message. Reload offline after the service worker activates.

The build generates a sitemap, robots file, canonical URLs, Open Graph metadata, application icons, nine static practice guides and a static preview for every mission. The supplied build’s canonical URLs use a localhost placeholder. Use the production value above before submitting a sitemap to search engines. Hosting requires static files only.

## Verify

- `npm run lint` checks browser code, build tools and tests. `npm run typecheck` strictly checks the mission catalog and its simulation and formula dependencies.

- `npm test` runs Node’s built-in test runner. Tests cover one valid solution and an empty-run rejection for each mission, financial calculations, the spreadsheet parser, XP, badge criteria, imported saves and virtual windows.
- `npm run test:browser` runs a fresh Chromium session through the Chrome DevTools Protocol. It builds and starts the site on a temporary loopback port. Install Chromium, Chrome or Edge and set `CHROME_PATH` if the executable is in a non-default directory. Set `SKILLVERSE_SCREENSHOT_DIR` to save browser screenshots to a directory you own.

## Project guide

| Location | Purpose |
| --- | --- |
| `src/content/` | Mission definitions, world and career data, and public guides |
| `src/core/` | Simulation calculations, spreadsheet evaluation, mission validation, progression and IndexedDB |
| `src/os/` | SkillOS window management, application rendering and objective display |
| `src/ui/` | Public pages, workspace screens, shared controls and procedural world art |
| `src/main.js` | Routing, event handling, accessibility focus and service worker integration |
| `scripts/` | Build, static preview, icons and browser test runner |

[Write a new mission](docs/MISSIONS.md) · [Asset licensing](docs/ASSETS.md) · [Feature status and limits](docs/STATUS.md)

## Contribute

Fork the project to experiment. For a pull request, describe the player-facing change, include steps to reproduce any bug, and report which checks passed. Use fictional data in examples and issue reports.

If you enjoy a mission, star the repository to find SkillVerse again and follow its development.

## License

The source and original project assets are available under the [MIT License](LICENSE).
