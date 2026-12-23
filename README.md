# @eco-infra/light-llm-emissions-calculation-engine

[![CI](https://github.com/eco-infra/light-llm-emissions-calculation-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/eco-infra/light-llm-emissions-calculation-engine/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@eco-infra/light-llm-emissions-calculation-engine)](https://www.npmjs.com/package/@eco-infra/light-llm-emissions-calculation-engine)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](./LICENSE)

Lightweight, offline-first, agent-agnostic TypeScript library for estimating operational carbon emissions of LLM inference from token usage.

## Features

- **Offline-first & deterministic:** Zero runtime network requests, external APIs, or databases.
- **Separated energy & grid layers:** Model energy factors (`Wh / 1,000 tokens`) and regional electricity carbon intensity (`kgCO₂e / kWh`) are stored independently.
- **Split prefill & decode accounting:** Separate energy factors for input and output tokens.
- **4-tier model resolution:** `exact` → `alias` / normalised ID → `family` fallback (`small` | `mid` | `frontier`) → `unknown` fallback.
- **Traceable provenance:** Every factor includes its source, URL, date, license, energy boundary, and confidence level.
- **Session aggregation:** `aggregateEmissions` deduplicates by `callId`, summarises mixed confidence conservatively, and aggregates uncertainty bounds linearly.

## Install

```bash
npm install @eco-infra/light-llm-emissions-calculation-engine
```

## Quick Start

```ts
import {
  aggregateEmissions,
  estimateEmissions,
} from "@eco-infra/light-llm-emissions-calculation-engine"

const call1 = estimateEmissions({
  model: "openai/gpt-4o-mini",
  inputTokens: 6218,
  outputTokens: 1200,
  region: "FI",     // optional ISO 3166-1 alpha-2 or registry key (defaults to "world-average")
  callId: "call-1", // optional, required for session aggregation
})

console.log(call1.energy.estimatedWh)
console.log(call1.emissions.estimatedGramsCO2e)
console.log(call1.modelResolution) // { canonicalModelId, family, matchType, confidence, energyBoundary }

const session = aggregateEmissions([call1])
console.log(session.emissions.estimatedKgCO2e)
console.log(session.deduplication) // { duplicatesSkipped, missingCallIdSkipped, callIdsProcessed }
```

## API Overview

- `estimateEmissions(input, options?)` — Estimates operational Wh, kgCO₂e, and gCO₂e for a single inference call.
- `aggregateEmissions(estimates)` — Sums tokens, energy, and emissions across calls, deduplicating by `callId` and skipping/warning on missing `callId`s.
- `lookupModel(modelId, registry?)` — Looks up a canonical model by exact ID, alias, or normalised identifier.
- `resolveModelProfile(modelId, options?)` — Resolves a model through the full 4-tier lookup & fallback chain.
- `getCarbonIntensity(region?, registry?)` — Looks up regional `kgCO₂e/kWh` with `world-average` fallback.
- `calculateEmissions(input)` — `@deprecated` (`@replacedBy estimateEmissions`) low-level helper retained for v0.1.0 migration compatibility.

## Token & Boundary Contract

- **Cached input tokens:** Exclude cached input tokens before passing `inputTokens` to `estimateEmissions`.
- **Reasoning / thinking tokens:** Merge reasoning/thinking tokens into `outputTokens` before calling `estimateEmissions` (never double-count).
- **Energy boundaries:** Each factor records its native `energyBoundary` (`accelerator`, `server`, or `facility`). The engine does not auto-apply PUE adjustments.

## Documentation & Data

- [DATA.md](./DATA.md) — Auto-generated reference tables for all bundled models, aliases, family medians, and carbon-intensity regions.
- [metadata/confidence-criteria.md](./metadata/confidence-criteria.md) — Formal definitions for `confidence` and `evidenceType`.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Guide for code contributions and adding verified emissions factors.
- [SECURITY.md](./SECURITY.md) — Vulnerability reporting policy.
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Community standards.

## Development

```bash
npm install
npm run docs:data -- --check
npm run typecheck
npm run build
npm test
```

## Publishing

The package is scoped to the `eco-infra` npm org and published publicly via GitHub Actions (`.github/workflows/publish.yml`) on every commit/merge to `main`:

1. Ensure the `NPM_TOKEN` repository secret is configured with publish access to `@eco-infra`.
2. Bump `version` in `package.json` in your PR. When the PR merges to `main`, CI verifies the build/tests, publishes the new version to `npmjs.org` (with provenance) and GitHub Packages, pushes the `v<version>` git tag, and creates a GitHub Release automatically (or skips publishing if that version is already on npm).

For local manual publishing:

```bash
npm login
npm publish --access public
```

`prepublishOnly` runs the build and test suite before publishing, and `files` includes `dist/`, `data/`, `metadata/`, `DATA.md`, `README.md`, and `LICENSE`.
