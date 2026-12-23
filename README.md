# @eco-infra/light-llm-emissions-calculation-engine

Lightweight, offline-first TypeScript library for estimating operational carbon emissions of LLM inference from token usage.

## Install

```bash
npm install @eco-infra/light-llm-emissions-calculation-engine
```

## Usage

```ts
import {
  aggregateEmissions,
  estimateEmissions,
} from "@eco-infra/light-llm-emissions-calculation-engine"

const call1 = estimateEmissions({
  model: "openai/gpt-4o-mini",
  inputTokens: 6218,
  outputTokens: 1200,
  region: "europe-north1", // optional, defaults to "world-average"
  callId: "call-1",        // optional, used for session deduplication
})

console.log(call1.energy.estimatedWh)
console.log(call1.emissions.estimatedGramsCO2e)
console.log(call1.modelResolution) // { canonicalModelId, family, matchType, confidence, energyBoundary }

const session = aggregateEmissions([call1])
console.log(session.emissions.estimatedKgCO2e)
```

### Token & Boundary Contract

- **Cached input tokens:** Exclude cached input tokens before passing `inputTokens` to `estimateEmissions`.
- **Reasoning / thinking tokens:** Merge reasoning/thinking tokens into `outputTokens` before calling `estimateEmissions` (never double-count).
- **Energy boundaries:** Each factor records its native `energyBoundary` (`accelerator`, `server`, or `facility`). The engine does not auto-apply PUE adjustments.
- **Migration:** `estimateEmissions` is the recommended V1 API. The v0.1.0 `calculateEmissions` helper is retained as `@deprecated` for migration convenience only and is scheduled for removal in a future major version.

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

## Publishing

The package is scoped to the `eco-infra` npm org and published publicly via GitHub Actions (`.github/workflows/publish.yml`):

1. Ensure the `NPM_TOKEN` repository secret is configured with publish access to `@eco-infra`.
2. Bump `version` in `package.json` and push a matching `v*` tag (e.g. `v0.2.0`) or trigger the workflow manually via `workflow_dispatch`.

For local manual publishing:

```bash
npm login
npm publish --access public
```

`prepublishOnly` runs the build and test suite before publishing, and `files` includes `dist/`, `data/`, `metadata/`, `DATA.md`, `README.md`, and `LICENSE`.
