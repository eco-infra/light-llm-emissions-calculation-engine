# Confidence & Evidence Criteria

This document defines the qualitative `confidence` levels and `evidenceType` classifications used across `@eco-infra/light-llm-emissions-calculation-engine` factor registries.

## Confidence Levels (`confidence`)

| Level | Criteria |
| --- | --- |
| `very-low` | Generic fallback (`unknown` model), or unverified/generic estimate without model-specific evidence. |
| `low` | Model-family fallback (`small`, `mid`, `frontier`) with documented derivation and sample metadata. |
| `medium` | Specific model factor from a published, citable dataset (e.g. Green Software Foundation `sci-for-ai`) with source, date, and energy boundary. |
| `high` | Instrumented / empirical measurement for the exact model, same provider configuration, and same reference period. |

## Evidence Types (`evidenceType`)

| Type | Criteria |
| --- | --- |
| `measured` | Direct hardware/software telemetry or instrumented benchmark measurement on the target model. |
| `estimated` | Model-specific energy estimate calibrated from published benchmarks or model-card data. |
| `proxy` | Derived from comparable-size open-weights models or family-level representative medians. |
