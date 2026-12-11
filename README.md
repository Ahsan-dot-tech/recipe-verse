# RecipeVerse
A six-view Ionic React application for finding recipes and planning a week of meals. No account, server database or private API key is required. Discover recipes beginning with A, search by name, narrow results by category and cuisine, save a card, and assign a recipe to a calendar date.

## Install and run
Extract the archive. In `submission/app`, use Node.js 22.12 or later and npm. The verified environment used Node 24.22.3. Installation requires npm registry access. Live recipes and their photos require TheMealDB connectivity.
```sh
npm ci
npm test
npm run build
npm run preview
```
Open the local URL printed by Vite (normally http://127.0.0.1:4173). Stop the server with Ctrl+C. For development, run `npm run dev`. On a static host, serve dist/ at the origin root and rewrite unknown non-asset paths to index.html so that a direct /planner link works. The old recipe and planner hash bookmarks at / remain supported.

## Production and browser checks
Vite packages the Ionic and React runtime, CSS, cover image and application code into dist/. The checked-in lockfile records the dependency tree. React 18.3.1, Ionic React and Ionic React Router 8.7.11, React Router DOM 5.3.4, Ionicons 7.4.0 and Vite 7.3.1 are declared in package.json. No framework CDN is used. Native date, number and text controls keep the meal form keyboard-operable.
```sh
npm run build
npx playwright install chromium
npm run test:e2e
```
On Linux, Playwright may need browser system libraries (`npx playwright install --with-deps chromium`). The test runner starts its own production preview on port 4174. Leave that port free. To use an existing Chromium executable, set CHROMIUM_PATH to its full path. The recorded run used a packaged headless Chromium binary with this override. API responses are controlled in the automated browser suite. The live provider check is documented separately.

## Source map
- src/main.jsx — notebook context, restoration, cross-tab storage events, Ionic shell, router outlet and recovery UI
- src/pages/recipes.js and planner.js — discovery, search, details, favourites, preferences and meal editing
- src/ui.js — reusable Ionic cards, loading status, selectors and abortable request hook
- src/api.js and model.js — service requests, normalization, date arithmetic, validation and storage boundaries
- src/style.css and assets/ — responsive palette, layouts and editorial cover
- vite.config.js, playwright.config.js, test/core.test.js and e2e/notebook.spec.js — build and executable verification

## Recipe service
Educational V1 base: https://www.themealdb.com/api/json/v1/1/
- search.php?f=a supplies the discovery index. The home page shows the first eight returned entries.
- search.php?s=Arrabiata searches by name. Empty input restores the A index.
- lookup.php?i=52771 retrieves full details by ID. The form can use this recipe immediately from its detail page.
- Category, cuisine and alphabetic sorting apply to the current results. Filters are reset when a new search is submitted. Recipe text and classifications originate with the provider. Servings record the user's plan and do not rescale ingredients.
- The educational test key is embedded by design. Recheck the provider's terms before public release.

## Try the main workflow
Search for Arrabiata; open Spicy Arrabiata Penne; save it; choose Plan this meal. Set a date, choose Dinner and three servings. Add a note, submit, then reload. Edit or remove the entry. Preferences changes the theme and date formatting. Clearing this site's storage clears its notebook. Different browsers, ports and host names have different storage.

## Testing and troubleshooting
Run npm test for the 13 model and service tests. Tests stub fetch only inside the test process. The application has no fixture-data fallback. The assessment workbook records browser observations separately. For a manual recovery check, visit Explore with the application already loaded, disable network in browser developer tools, submit a new search, then restore connectivity and press Retry. If startup fails, check that the build is served over HTTP and its generated assets are accessible. If cards do not load, check TheMealDB connectivity and retry. If storage is blocked, the application displays a warning and retains changes in memory for the session.
The browser stores one versioned notebook at recipeverse.v1. It is local, unencrypted and synchronizes other tabs through storage events; simultaneous writes still use last-write-wins semantics. Cached favourites preserve card metadata; opening fresh instructions still needs the API. Date localisation covers the planner and date preview. The UI text is English. Physical device and assistive-technology tests remain for the group.

## Team and Git
Suggested two-person division: one member owns discovery, navigation and accessibility review; the second owns planning, storage and QA. Both perform peer review and demonstrate their work. For three students, give integration testing, accessibility and release evidence to the third member with concrete implementation changes. These roles are proposals. Record actual names, work and commit references in the report.
The supplied bundle preserves the original assistant baseline and the actual technical revision. From the extracted archive root, run:
```sh
git clone --branch main support/RecipeVerse.bundle recipeverse-checkout
cd recipeverse-checkout
git status --short --branch
git log -2 --oneline
npm ci
npm test
npm run build
```
The cloned repository contains the app at its root. The bundle includes HEAD and refs/heads/main. The group should record its own commits and reviews when it extends the baseline. Its repository URL and contribution evidence belong in the highlighted report fields.

## References
Ionic React: https://ionicframework.com/docs/react/overview
React context: https://react.dev/reference/react/useContext
TheMealDB terms and V1 endpoints: https://www.themealdb.com/api.php
Web Storage: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
