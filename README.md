# @eco-infra/light-llm-emissions-calculation-engine

[![CI](https://github.com/eco-infra/light-llm-emissions-calculation-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/eco-infra/light-llm-emissions-calculation-engine/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@eco-infra/light-llm-emissions-calculation-engine)](https://www.npmjs.com/package/@eco-infra/light-llm-emissions-calculation-engine)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](./LICENSE)

Lightweight, offline-first, agent-agnostic TypeScript library for LLM emissions tracking, estimating operational carbon footprint (`CO2e`) and energy consumption (`Wh`) of LLM inference from token usage.

See [LLM Emissions Tracking](https://eco-infra.com/llm-emissions-tracking), [AI Agent Emissions Tracking](https://eco-infra.com/ai-agent-emissions-tracking), and [EcoInfra Resources](https://eco-infra.com/resources) for methodology guides and ecosystem integrations.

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

### Expected Output Structure (`estimateEmissions`)

```json
{
  "model": "openai/gpt-4o-mini",
  "callId": "call-1",
  "tokens": { "input": 6218, "output": 1200, "total": 7418 },
  "energy": { "estimatedWh": 0.145416 },
  "emissions": {
    "estimatedKgCO2e": 0.0000109062,
    "estimatedGramsCO2e": 0.0109062
  },
  "carbonIntensity": {
    "region": "FI",
    "kgCO2ePerKWh": 0.075,
    "methodology": "location-based",
    "source": "Ember / EEA (Finland)",
    "fallbackUsed": false
  },
  "modelResolution": {
    "canonicalModelId": "openai/gpt-4o-mini",
    "family": "small",
    "matchType": "exact",
    "confidence": "medium",
    "energyBoundary": "facility"
  },
  "methodology": {
    "type": "estimated-token-energy",
    "boundary": "operational-inference"
  },
  "provenance": {
    "factorSource": "Green Software Foundation — SCI for AI (calibrated from EcoLogits 0.10)",
    "factorSourceUrl": "https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py",
    "factorVersion": "gsf-sci-for-ai-2026-04",
    "registryVersion": "0.1.0",
    "uncertaintyStatus": "no_uncertainty_provided"
  }
}
```

## Practical Use Cases

- **Measure LLM API call carbon footprint:** Estimate operational `Wh` and `gCO2e` / `kgCO2e` for LLM inference calls in Node.js and TypeScript backends without external API dependencies.
- **Power AI agent emissions trackers:** Serve as the deterministic calculation core for CLI and TUI plugins such as [`agent-llm-emissions-tracker`](https://github.com/eco-infra/agent-llm-emissions-tracker).
- **Compare regional grid carbon intensity:** Evaluate location-based emissions across regions using ISO 3166-1 alpha-2 country codes (such as `FI`, `US`, `DE`, or `world-average`).
- **Aggregate multi-step sessions:** Deduplicate multi-turn agent workflows and RAG pipelines by `callId` with conservative confidence and uncertainty aggregation.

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

## Methodology Summary

The engine separates operational inference estimation into two deterministic, offline layers: per-1,000-token prefill/decode energy factors (`Wh`) and location-based regional grid carbon intensity (`kgCO₂e / kWh`). Factors are stored at their native `energyBoundary` (`accelerator`, `server`, or `facility`) without fabricated PUE multipliers, and every result surfaces `matchType`, `confidence`, and full source provenance. See [METHODOLOGY.md](./METHODOLOGY.md) for the complete V1 specification, token handling rules, and aggregation semantics.

## Factor Registry & Versioning

Bundled datasets live in `data/` with zero runtime network dependencies:

- `data/models.json` — Canonical model energy factors (`inputWhPer1000Tokens`, `outputWhPer1000Tokens`, optional `uncertainty`, `energyBoundary`, `confidence`, `evidenceType`, `source`) and curated `aliases`.
- `data/model-families.json` — Derived median fallback factors for `small`, `mid`, `frontier`, and `unknown` families with `sampleSize`, `membership`, and `derivationDate`.
- `data/carbon-intensity.json` — Regional `location-based` grid intensities (`kgCO2ePerKWh`) keyed by `world-average`, ISO 3166-1 alpha-2 country codes, and registry region keys.

### Adding New Model Factors

All factor additions must cite a primary publication or benchmark, use an ISC-compatible license (`MIT`, `Apache-2.0`, `ISC`, `CC0`, `CC-BY-4.0`; non-commercial datasets like `CC BY-NC-SA` are excluded), and include complete `source` metadata (`name`, `url`, `publishedDate`, `accessedDate`, `factorVersion`, `license`) plus `energyBoundary`, `evidenceType`, and `confidence`. After editing `data/*.json`, run `npm run docs:data` to regenerate `DATA.md` and `npm test` to run schema and provenance validation. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full checklist.

### Dataset Versioning Policy

Each `data/*.json` file carries a semantic `version` field (surfaced in results as `provenance.registryVersion`) alongside per-entry `source.factorVersion` strings. Factor updates that revise existing numbers or schemas bump the registry `version` and package version, while `npm run docs:data -- --check` enforces that `DATA.md` stays in sync with `data/*.json`.

## Documentation & Data

- [METHODOLOGY.md](./METHODOLOGY.md) — Single source of truth for V1 calculation methodology, boundaries, confidence criteria, and traceability.
- [DATA.md](./DATA.md) — Auto-generated reference tables for all bundled models, aliases, family medians, and carbon-intensity regions.
- [metadata/confidence-criteria.md](./metadata/confidence-criteria.md) — Formal definitions for `confidence` and `evidenceType`.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Guide for code contributions and adding verified emissions factors.
- [SECURITY.md](./SECURITY.md) — Vulnerability reporting policy.
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Community standards.
- [LLM Emissions Tracking](https://eco-infra.com/llm-emissions-tracking) — EcoInfra's guide to LLM carbon footprint and energy estimation.
- [AI Agent Emissions Tracking](https://eco-infra.com/ai-agent-emissions-tracking) — Tracking emissions from AI coding agents.
- [EcoInfra Resources](https://eco-infra.com/resources) — Practical articles on measuring LLM and AI agent energy consumption.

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

`prepublishOnly` runs the build and test suite before publishing, and `files` includes `dist/`, `data/`, `metadata/`, `DATA.md`, `METHODOLOGY.md`, `README.md`, and `LICENSE`.
