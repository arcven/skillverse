# Author a SkillVerse mission

Add a definition to `src/content/missions.js`. The mission engine and directory consume the same catalog, and the build produces an indexable preview page for each definition.

## Definition

Use a stable lowercase ID with hyphens, the name of a playable world, and the existing level, skill and app names. The starter level range is 50–100 XP, intermediate 100–200 XP and advanced 200–400 XP. Reserve 400–500 XP for major challenges.

Each mission supplies a story, minutes, skills, required apps, a hint, completion feedback and a pure `check(run)` function. The function returns one object with a `label` and boolean `pass` for every objective. `initial` can seed a spreadsheet or files. `mail` adds fictional messages with stable IDs. `fields` adds structured inputs to Business Dashboard. `preview(run)` can call a deterministic engine in `src/core/simulations.js` when a mission needs simulation results.

```js
{
  id: "ticket-total",
  title: "Total the Tickets",
  world: "technology",
  level: "Beginner",
  minutes: 3,
  xp: 50,
  skills: ["Digital literacy"],
  apps: ["spreadsheet"],
  story: "Use SUM in B1 to add the ticket counts in A1 and A2.",
  initial: { cells: { A1: "16", A2: "8" }, locked: ["A1", "A2"] },
  hint: "Start with =SUM(A1:A2).",
  feedback: "The range includes both data cells and updates when an input changes.",
  check: ({ cells }) => [{
    label: "Calculate the total using SUM in B1",
    pass: formulaMatches(cells, "B1", 24, "SUM")
  }]
}
```

Bind objectives to saved actions and results. Spreadsheet objectives can evaluate the formula and optionally require a function. File objectives should check IDs, folder parents and names. Mail objectives can check both a selected response and whether the player read its source message. Simulation objectives should reject invalid values before comparing results.

Add a failing run and a valid solution to the core tests. Check reward eligibility on replay and include any new state in save import validation. Mission IDs appear in profiles, links and local saves. If an ID needs to change after release, add a migration before shipping.

## Extension points

District availability lives in `src/content/catalog.js`. Career profiles reference mission IDs. New SkillOS applications register a key and a view, persist any new state through the save normalizer and handle commands through the workspace event controller. Product expansions can add new catalog entries and assets without modifying old mission saves. A future entitlement or payment integration would be a separate project.
