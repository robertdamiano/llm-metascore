# llm-metascore

A static page showing the Artificial Analysis Intelligence Index and Coding Agent Index, rebuilt on an hourly schedule (GitHub often runs it far less often).

A second page, `/free`, shows which free OpenCode Zen and OpenRouter models are healthy. OpenRouter health loads live in the browser. Zen status and scores are captured at each build, so run the deploy workflow by hand for a fresh Zen check.

Data comes from [OpenRouter's benchmarks API](https://openrouter.ai/docs/api/api-reference/benchmarks/list-benchmarks). It has one entry per model, so [Artificial Analysis](https://artificialanalysis.ai) lists more.

## Local use

```bash
npm install
npm test
OPENROUTER_API_KEY=... npm run build   # writes dist/index.html
```

## Deploy

`.github/workflows/deploy.yml` runs on pushes to `main`, hourly (best effort), and on demand. If a fetch fails or returns too few rows, the run fails and the last good page stays live.

Repository secrets:

- `OPENROUTER_API_KEY`
- `GOOGLE_APPLICATION_CREDENTIALS`

The workflow also commits `.github/keepalive` after 50 quiet days, so GitHub does not disable the schedule.

## License

MIT
