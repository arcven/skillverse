# Development status

## Release 1.1.0

- The two launch districts include 15 missions and 10 SkillOS applications. Four districts are labeled as future expansions.
- The build prerenders the homepage, nine guides and fifteen mission previews. It produces canonical and social metadata, a sitemap, a manifest, install icons, an offline service worker and a branded 404.
- Cloudflare Pages headers and direct-route redirects are sourced from `public/`. They are included in `dist/` and exercised locally by the preview server and browser suite.
- The app uses native browser modules and IndexedDB. ESLint and TypeScript are development tools. Strict checking covers mission definitions, declared mission contracts and their simulation and formula dependencies.

## Deployment and verification

- See [Cloudflare Pages deployment](DEPLOYMENT.md) for Git integration, Direct Upload, HTTPS verification, updates and rollback.
- The core suite covers a valid and invalid run for every mission. The browser suite covers the apps, direct routes, mobile, persistence, backup restoration and offline mission completion using a local production build.
- Hosted TLS, production install behavior, search submission and performance measurements from the public origin require an active Cloudflare deployment.

[Feature scope and implementation limits](docs/STATUS.md)
