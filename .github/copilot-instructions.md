# Copilot Instructions for AsTeRICS Grid

## Project Overview
- **AsTeRICS Grid** is a browser-based, grid-based AAC (Augmentative and Alternative Communication) and smart home control app.
- Built for accessibility: supports mouse, touch, keyboard, switch, and eye gaze input.
- Major features: customizable grids, text-to-speech, symbol search, smart home/media integration, offline/online sync, and multi-language support.

## Architecture & Key Components
- **Frontend:** Pure JavaScript (ES6), Vue.js (classic, not Vue 3 composition API), jQuery, and custom modules in `src/js/`.
- **Main entry:** `src/js/mainScript.js` initializes services, Vue, and routing.
- **Routing:** Custom router in `src/js/router.js` (uses Navigo), views in `src/vue-components/views/`.
- **Data:** Local storage (offline), PouchDB/CouchDB (online), with sync logic in `src/js/service/data/`.
- **Internationalization:** Managed via `src/js/service/i18nService.js` and `lang/` resources.
- **Build output:** Bundled to `app/build/` via Webpack.

## Developer Workflows
- **Install:** `yarn install`
- **Dev server:** `npm run start` (serves at http://localhost:9095, hot reloads JS)
- **Build:** `npm run build` (outputs to `app/build/`)
- **Test:** `npm run test` (Jest)
- **Release:** `npm run release` (deploys to gh-pages)
- **Start with local CouchDB:** `npm run start-auth` (requires CouchDB running)

## Project-Specific Patterns & Conventions
- **Grid logic:** Grids, elements, and user data are modeled in `src/js/model/` and manipulated via services in `src/js/service/`.
- **Views:** All major UI is in Vue SFCs under `src/vue-components/views/`.
- **Routing:** Hash-based, with custom logic for navigation, locking, and view switching in `router.js`.
- **Offline-first:** All features work offline; online sync is optional and encrypted.
- **Accessibility:** UI and navigation are designed for switch/eye gaze; avoid breaking keyboard navigation.
- **Internationalization:** All user-facing strings must use i18nService.
- **Service Worker:** Registered only in production (see `mainScript.js`).

## Integration Points
- **CouchDB/PouchDB:** For user data sync and authentication.
- **Matrix:** For in-app chat/messenger.
- **ARASAAC/OpenSymbols:** For symbol search APIs.
- **openHAB/HomeAssistant:** For smart home integration via HTTP actions.
- **Media APIs:** radio-browser.info, podcastindex.org, YouTube.

## References
- Main entry: `src/js/mainScript.js`
- Routing: `src/js/router.js`
- Data model: `src/js/model/`
- Views: `src/vue-components/views/`
- Build config: `webpack.config.js`, `babel.config.cjs`
- User/Dev docs: `README.md`, `docs/documentation_dev/README.md`, `docs/documentation_user/README.md`

---

**When in doubt, check the developer documentation in `docs/documentation_dev/` and follow the patterns in `src/js/` and `src/vue-components/`.**
