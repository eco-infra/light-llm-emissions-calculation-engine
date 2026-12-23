# @eco-infra/light-llm-emissions-calculation-engine

Lightweight LLM emissions calculation engine for the Eco Infra ecosystem.

## Install

```bash
npm install @eco-infra/light-llm-emissions-calculation-engine
```

## Usage

```ts
import { calculateEmissions } from "@eco-infra/light-llm-emissions-calculation-engine"

const { kgCo2e } = calculateEmissions({
  energyKwh: 2,
  gridIntensityGramsPerKwh: 250,
})
```

## Development

```bash
npm install
npm run build
npm test
```

## Publishing

The package is scoped to the `eco-infra` npm org and published publicly:

```bash
npm login
npm publish
```

`prepublishOnly` runs the build and test suite before publishing, and `files` limits the tarball to `dist/`, `README.md`, and `LICENSE`.
