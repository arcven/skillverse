# Implemented features and limits

| Area | Included |
| --- | --- |
| Public experience | Homepage, interactive SVG world preview, two playable districts, four labeled future districts, nine practice guides and fifteen mission previews |
| SkillOS | Desktop windows, drag and resize, launcher and taskbar, minimize, maximize, close, local filesystem, app shortcuts, notifications and three wallpapers |
| Apps | Mail, spreadsheet, calculator, notes, File Explorer, calendar, task manager, local reference browser, Business Dashboard and Design Studio |
| Gameplay | Fifteen deterministic scenarios, validation against application state, hints, feedback, replay and first-completion XP |
| Progress | Ten levels and ranks, seven skill trees, nine achievements, daily optional challenge, recommendations, activity calendar, local profile and goals |
| Career Explorer | Ten profiles, related missions and optional local reflections |
| Storage and offline | Versioned IndexedDB saves, JSON backup and restore, confirmed reset, offline shell and missions, installation manifest and service worker update prompt |

## Launch scope

- Entrepreneur and Technology are the two playable districts. Some launch missions let players try tasks from other career areas. Dedicated Finance, Creator, Career and Engineering districts are labeled future expansions.
- SkillOS is a simulated environment with fictional mail, local reference pages and virtual files. Its worksheet is A1:H16 with arithmetic, percentages and SUM, AVERAGE, MIN and MAX. Sorting and filtering change worksheet visibility and display order while retaining cell addresses.
- Design Studio supports text, rectangles and circles with basic position, size and color controls. Calendar supports single-date events. Simulations model one launch or a short period using the documented assumptions.
- Progress is specific to the browser storage and site origin. Use a single active tab for editing and use JSON export and import to move across browsers or from a local preview to a hosted copy.
- The project uses dependency-free native modules with TypeScript declarations and checked JSDoc for the mission catalog, calculations and formula evaluator. The browser tests require a local Chromium-family browser. The test matrix does not cover full WCAG conformance or physical devices across platforms.
- The project includes a static bundle and deployment instructions. A hosted URL and search-engine indexing depend on deploying the bundle on your chosen host.
