# Repository Guidelines

- `src/build.mjs` fetches both indexes from OpenRouter and writes `dist/index.html`.
- `src/render.mjs` validates rows and renders both pages. Escape all API text.
- `src/free-lib.js` and `src/free-page.js` drive the free models page and run in the browser. API text goes in through `textContent` only.
- `test/` uses `node:test`. Run `npm test` before committing.
- No framework, server, database or runtime dependencies. Keep it that way.
- Credit Artificial Analysis and OpenRouter on the page.
