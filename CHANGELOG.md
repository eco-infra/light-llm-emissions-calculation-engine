# Changelog

All notable changes to `@eco-infra/light-llm-emissions-calculation-engine` are documented in this file.

## [Unreleased]

### Added
- Core TypeScript interfaces, runtime input validation, and provenance metadata validators (`src/types.ts`, `src/provenance.ts`).
- 4-tier model lookup (`exact` → `alias`/normalised → `family` fallback → `unknown` fallback) and regional carbon-intensity lookup (`src/model-lookup.ts`, `src/family-fallback.ts`, `src/carbon-intensity.ts`).
- `estimateEmissions` and `aggregateEmissions` with `callId` deduplication, mixed-confidence/boundary rules, and linear-sum `confidenceInterval` support (`src/calculator.ts`).
- MIT-licensed Green Software Foundation `sci-for-ai` V1 factor datasets (`data/models.json`, `data/model-families.json`, `data/carbon-intensity.json`).
- Automated `DATA.md` generator (`npm run docs:data`), `metadata/confidence-criteria.md`, `CONTRIBUTING.md`, GitHub Actions CI & npm publish workflows, and open-source templates/governance files.

### Deprecated
- `calculateEmissions` is retained as a `@deprecated` low-level helper (`@replacedBy estimateEmissions`) for v0.1.0 migration compatibility.

## [0.1.0] - 2026-12-23

### Added
- Initial package scaffold with placeholder `calculateEmissions` helper.
