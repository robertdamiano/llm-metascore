# llm-metascore

A static page showing the Artificial Analysis Intelligence Index and Coding Agent Index, rebuilt daily.

Data comes from [OpenRouter's benchmarks API](https://openrouter.ai/docs/api/api-reference/benchmarks/list-benchmarks). It has one entry per model, so [Artificial Analysis](https://artificialanalysis.ai) lists more.

## Local use

```bash
npm install
npm test
OPENROUTER_API_KEY=... npm run build   # writes dist/index.html
```

## Deploy

`.github/workflows/deploy.yml` runs on pushes to `main`, daily, and on demand. If a fetch fails or returns too few rows, the run fails and the last good page stays live.

Repository secrets:

- `OPENROUTER_API_KEY`
- `GOOGLE_APPLICATION_CREDENTIALS`

The workflow also commits `.github/keepalive` after 50 quiet days, so GitHub does not disable the schedule.

## Moving from the old app

After the first deploy, run the **Remove old backend** workflow once to delete the old Cloud Functions and block Firestore access.

## License

MIT
