# Interactive research article — presentation and verification

Date: 3 December 2026. This is a presentation-only layer. No statistical model, archived research CSV, original forecast, or one-page scenario was changed.

## Design reference
The supplied Gender, Nation, Migration lecture HTML uses Source Serif 4 for body text, Inter for headings, a warm paper background, a deep-blue hero, sticky horizontally scrolling navigation, a reading progress indicator, wide SVG charts with hover tooltips and expandable tables, responsive breakpoints, and system/light/dark theme styles. The research article uses an independent dark teal and warm paper identity, system sans-serif/Georgia fallbacks with no external font requests, a consistent belief/affiliation/attendance palette (blue/teal/ochre), and distinct encodings where sex or joint profiles are compared. No KSE logo, lecture prose, institutional artwork or lecturer photographs are reused. The author is identified by the repository owner handle because the connected profile does not expose a verified full name.

## Implementation
- index.html: single English research article with 13 anchored sections and visible caveats.
- site.css: responsive, light/dark/system theme, keyboard focus, reduced-motion and print styles.
- site.js: parses 13 existing CSVs, renders native SVG and accessible tables, loads SCENARIO.md, provides pointer/focus/touch tooltips, controls and reading progress. No new statistical estimates; only display formatting, totals and already-described differences. No dependencies, no external trackers.
- .nojekyll: serve static assets and CSVs without a build step.

## Tests actually performed
- Fetched the committed JavaScript, HTML, CSS and all 13 CSV inputs from GitHub. JavaScript syntax checked using a JS runtime.
- Executed actual chart/table rendering functions with a minimal DOM stand-in at simulated container widths of 960, 600, 320 and 280 CSS pixels. 504 assertions passed: unique IDs and anchor targets; hero point/range values; historical dimension/flagged-wave combinations; both cohort views, all available cohort/wave choices, both N thresholds; both decomposition groupings; both gender years; three scenario buttons and their exact CSV values; three range formulas; and finite chart coordinates. This checks program logic and generated markup, not browser layout, event dispatch, accessibility tree or actual pointer/touch behavior.
- Verified 61 unique element IDs and 17 in-page anchor references. All 26 distinct relative HTML asset/data links resolve to existing repository files; all six repository document/code blob-link destinations exist. Also verified SCENARIO.md and selection_summary.csv used by the runtime. External academic links were carried over from the existing README and were not individually revalidated during this presentation task.
- Confirmed MY_FORECAST.md blob SHA remains 587c69aea051bbe65214d5df7d6ca7138ed7236b (same as previously checked original file).
- Confirmed responsive, dark/system and print CSS rules are present. A real visual rendering, actual desktop/mobile browser interaction, printed page inspection, and live Pages network test were not possible in the assistant runtime (Python/container unavailable; Pages address could not be opened). No screenshot or live deployment is claimed.

## Publish / preview
GitHub repository Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main → Folder: /(root) → Save. Expected project URL: https://vladyslavrak25-ship-it.github.io/sociology-hw/. The available GitHub connector does not expose Pages configuration; the owner must enable it. Check the displayed Pages status/URL, then open the site and test the controls. Official instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Local preview: run `python -m http.server 8000` from the repo root and visit http://localhost:8000/ (Ctrl+C stops the server). Use an HTTP server rather than opening index.html directly because browser file-origin rules may block fetch.
