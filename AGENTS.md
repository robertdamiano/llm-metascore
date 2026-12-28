# Repository Guidelines

- `src/build.mjs` fetches both indexes from OpenRouter and writes `dist/index.html`.
- `src/render.mjs` validates rows and renders the page. Escape all API text.
- `test/` uses `node:test`. Run `npm test` before committing.
- No framework, server, database or runtime dependencies. Keep it that way.
- Credit Artificial Analysis and OpenRouter on the page.
