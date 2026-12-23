# Contributing to `@eco-infra/light-llm-emissions-calculation-engine`

Thank you for your interest in contributing! This project is being prepared for open-source collaboration and aims to provide a lightweight, transparent, offline-first calculation layer for estimating operational LLM inference emissions.

---

## Core Design Standards

All code and data contributions must uphold these principles:

1. **Offline-first & zero runtime network calls:** Never add HTTP clients, external API calls, or database dependencies to the core engine.
2. **Agent-agnostic:** Keep the core package free of host-specific logic (OpenCode, Claude Code, Codex, MCP, etc.). Host integrations belong in separate adapter packages.
3. **Deterministic & strictly typed:** Target Node.js `>=20`, TypeScript `strict: true`, and ESM (`NodeNext`).
4. **Honest estimation:** Never present estimated values as direct hardware measurements. Surface `matchType`, `confidence`, `energyBoundary`, and `provenance` accurately.
5. **Minimal dependencies:** Keep runtime dependencies at zero unless there is a compelling, well-justified need.

---

## Development Workflow

1. **Branch from `main`** using a descriptive branch name:
   - `feat/...` for new features or model/region additions
   - `fix/...` for bug fixes
   - `docs/...` for documentation updates
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Make your changes** and add or update unit tests in `tests/*.test.ts` using Node's built-in `node:test` and `node:assert/strict`.
4. **Verify locally before opening a PR:**
   ```bash
   npm run typecheck
   npm run build
   npm test
   npm run docs:data -- --check
   ```
5. **Open a Pull Request** against `main` with a clear summary of what changed, why, and how it was verified.

---

## Updating Emissions Factor Data (`data/*.json`)

Because every number returned by the engine must be defensible and traceable, data contributions follow strict provenance and licensing rules.

### 1. Required Provenance & Licensing

- **No unverified factors:** Never invent or guess energy or carbon-intensity values. Every entry must cite a primary publication, benchmark, or reference dataset.
- **License compatibility:** This package is published under the **ISC** license. Do **not** bundle datasets with incompatible or non-commercial licenses (such as `CC BY-NC-SA`) without explicit written permission or a compatible license. Compatible sources include `MIT`, `Apache-2.0`, `ISC`, `CC0`, and `CC-BY-4.0` (with attribution).
- **Mandatory metadata on every model/family factor:**
  - `modelId` (must match the JSON key, formatted as `provider/model-name`)
  - `provider` and `family` (`small` | `mid` | `frontier` | `unknown`)
  - `energyFactors.inputWhPer1000Tokens` and `energyFactors.outputWhPer1000Tokens` (non-negative finite numbers)
  - `evidenceType` (`measured` | `estimated` | `proxy`)
  - `confidence` (`very-low` | `low` | `medium` | `high`)
  - `energyBoundary` (`accelerator` | `server` | `facility`) — do not mix boundaries silently
  - `source`: `name`, `url`, `publishedDate`, `accessedDate`, `factorVersion`, `license`
- **Mandatory metadata on every carbon-intensity entry:**
  - `region` (must match the JSON key)
  - `kgCO2ePerKWh` (non-negative finite number)
  - `source`, `year`, and `methodology` (`location-based` | `market-based`)

### 2. Regenerate `DATA.md`

Whenever you edit `data/models.json`, `data/model-families.json`, or `data/carbon-intensity.json`, regenerate `DATA.md` and commit it alongside your JSON changes:

```bash
npm run docs:data
```

Do not edit `DATA.md` by hand; `npm run docs:data -- --check` will fail if `DATA.md` is out of sync with `data/*.json`.

### 3. Run Validation Tests

`tests/validation.test.ts` automatically checks every entry in `data/*.json` for valid energy boundaries, non-negative numbers, complete provenance metadata, and valid alias targets. Ensure `npm test` passes before submitting your PR.
