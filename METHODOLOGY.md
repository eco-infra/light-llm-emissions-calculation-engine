# Calculation Methodology

This document is the single source of truth for the operational LLM inference emissions methodology implemented in `@eco-infra/light-llm-emissions-calculation-engine` (V1).

---

## 1. Overview & Separation of Layers

Operational inference emissions are estimated in two independent, deterministic layers:

1. **Inference Energy Layer (`Wh`):** Estimates electricity consumed by an inference call from active input (prefill) and output (decode) token counts using split per-1,000-token energy factors (`inputWhPer1000Tokens` and `outputWhPer1000Tokens`):
   $$\text{estimatedWh} = \left(\frac{\text{inputTokens}}{1000} \times E_{\text{in}}\right) + \left(\frac{\text{outputTokens}}{1000} \times E_{\text{out}}\right)$$
2. **Grid Carbon Intensity Layer (`kgCO₂e / kWh`):** Converts estimated energy into greenhouse gas emissions using a regional location-based grid carbon intensity factor:
   $$\text{estimatedKgCO2e} = \left(\frac{\text{estimatedWh}}{1000}\right) \times \text{kgCO2ePerKWh}$$
   $$\text{estimatedGramsCO2e} = \text{estimatedWh} \times \text{kgCO2ePerKWh}$$

Separating model energy from grid carbon intensity allows regional grid updates without altering model hardware factors, and keeps all calculations offline and deterministic with zero runtime network dependencies.

---

## 2. Energy Boundaries & PUE Policy (Kanzo `#313`)

Every factor entry in `data/models.json` and `data/model-families.json` must declare a closed-enum `energyBoundary`:

- `accelerator` — GPU/TPU accelerator energy only.
- `server` — Accelerator plus host server overhead, excluding facility PUE.
- `facility` — Server energy including data-centre facility overhead (PUE).

**V1 Canonical Boundary & No Default PUE:**

- The canonical V1 target boundary is **`server`** (the boundary most directly attributable to inference without inventing an unsourced PUE).
- The engine **never** applies a default or fabricated PUE multiplier to normalise factors across boundaries.
- Each factor is stored at its native published boundary (for example, bundled Green Software Foundation `sci-for-ai` factors are stored at their native `facility` boundary) and `modelResolution.energyBoundary` is surfaced in every result.
- Callers requiring facility-level figures from `accelerator` or `server` factors must apply their own documented PUE outside the engine.

---

## 3. Model Resolution & Family Classification Rules (Kanzo `#314`)

`resolveModelProfile(modelId, options?)` resolves an incoming model identifier through a strict 4-tier priority chain:

1. **`exact`:** Exact match on a canonical `provider/model-name` key in `data/models.json`.
2. **`alias`:** Match via curated `aliases` in `data/models.json` or deterministic ID normalisation (e.g. stripping provider prefixes or date suffixes to match a known canonical model).
3. **`family`:** If no model-specific factor exists, classify **only** via an explicit caller-supplied `familyHint` (`small` | `mid` | `frontier`) or curated alias mapping—never by inferring model size from marketing substrings in model names (such as `mini`, `flash`, or `large`).
4. **`unknown`:** If neither a registry match nor a valid `familyHint` is available, fall back to the `unknown` family entry in `data/model-families.json` (`confidence: "very-low"`).

**Fallback Factor Derivation:**
Family factors (`small`, `mid`, `frontier`, `unknown`) in `data/model-families.json` are derived as the **median** of verified model-specific factors in `data/models.json` (with `sampleSize`, `membership`, `source`, and `derivationDate` recorded). Using medians keeps central estimates unbiased while expressing conservatism through `confidence` and uncertainty bounds.

---

## 4. Carbon Intensity & Region Defaults (Kanzo `#315`)

`getCarbonIntensity(region?, registry?)` resolves grid carbon intensity from `data/carbon-intensity.json`:

- **Default region:** When `region` is omitted (or unknown, triggering `fallbackUsed: true`), V1 always defaults to **`world-average`** and reports `carbonIntensity.region: "world-average"`. The engine never infers a deployment region from the AI provider's identity.
- **Region identifier standard:** **ISO 3166-1 alpha-2** country codes (e.g., `GB`, `US`, `FI`) are the primary V1 standard, alongside any explicit keys in `data/carbon-intensity.json`. Live cloud-region or Electricity Maps zone mappings are out of scope for V1.
- **Methodology & dataset:** V1 is strictly **`location-based`** (market-based factors require supplier-specific data). Regional entries are sourced from openly licensed, annual datasets (Ember / IEA / GSF `sci-for-ai` references) with `source`, `year`, and `methodology` recorded per entry.

---

## 5. Token Handling Contract (Kanzo `#316`)

Callers and host adapters must normalise provider usage payloads before calling `estimateEmissions`:

- **Cached input tokens (excluded):** Caching is a serving-system detail, not model inference. Callers must strip cached input tokens and pass only **active** input tokens in `inputTokens`.
- **Reasoning / thinking tokens (merged into `outputTokens`):** Reasoning/thinking tokens must be merged into `outputTokens` before calling `estimateEmissions`. **Do not count reasoning tokens twice** if a provider reports them both inside `outputTokens` and as a separate breakdown field.

---

## 6. Confidence Criteria & Uncertainty Representation (Kanzo `#317`)

### Confidence & Evidence Classification

Formal definitions are maintained in [`metadata/confidence-criteria.md`](./metadata/confidence-criteria.md):

| `confidence` | Criteria |
| --- | --- |
| `very-low` | Generic fallback (`unknown` model), or unverified/generic estimate without model-specific evidence. |
| `low` | Model-family fallback (`small`, `mid`, `frontier`) with documented derivation and sample metadata. |
| `medium` | Specific model factor from a published, citable dataset (e.g., GSF `sci-for-ai`) with source, date, and energy boundary. |
| `high` | Instrumented / empirical measurement for the exact model, same provider configuration, and same reference period. |

Each factor also records `evidenceType`: `measured` | `estimated` | `proxy`.

### Licensing & Approved Sources

This package is published under the **ISC** license. Only license-compatible datasets (`MIT`, `Apache-2.0`, `ISC`, `CC0`, `CC-BY-4.0`) may be redistributed in `data/*.json`. Bundled V1 model factors use Green Software Foundation `sci-for-ai` (`MIT`). Datasets with non-commercial terms (such as `CC BY-NC-SA` CLEER materials) are excluded from direct redistribution and may only be cited as methodological references.

### Uncertainty Representation

- When a factor source provides `lowerWhPer1000Tokens`, `centralWhPer1000Tokens`, and `upperWhPer1000Tokens` bounds, `estimateEmissions` returns `confidenceInterval` with `{ lower, central, upper }` for `energyWh`, `emissionsKgCO2e`, and `emissionsGramsCO2e`, and sets `provenance.uncertaintyStatus: "provided"`.
- **No fabricated uncertainty:** If a factor has no source-provided bounds, `confidenceInterval` is omitted and `provenance.uncertaintyStatus` is `"no_uncertainty_provided"`.
- **Session aggregation:** `aggregateEmissions` aggregates `confidenceInterval` using a conservative, deterministic **linear sum of individual bounds** (never quadrature/RSS), and omits `confidenceInterval` if any included call lacks uncertainty bounds.

---

## 7. Session Aggregation & Deduplication (Kanzo `#318`)

`aggregateEmissions(estimates)` combines multiple `EmissionsEstimateResult` objects into a `SessionAggregateResult`:

- **Deduplication by `callId`:**
  - Each unique `callId` is counted once; duplicate `callId`s are skipped and counted in `deduplication.duplicatesSkipped`.
  - Estimates missing `callId` (or with a blank `callId`) are **skipped** rather than summed to prevent silent double-counting, incrementing `deduplication.missingCallIdSkipped` and adding a message to `warnings`.
  - Included IDs are returned in `deduplication.callIdsProcessed`.
- **Mixed-confidence & mixed-boundary summary rules:**
  - `modelResolution.confidence` is the **minimum** (most conservative) confidence across all included calls (`very-low < low < medium < high`).
  - `modelResolution.energyBoundary` is the **most specific** (lowest-level) boundary present, using precedence `accelerator > server > facility`.
  - `provenance.sources` and `provenance.boundaries` list all distinct contributing sources and boundaries, and `provenance.confidenceMixed` is set to `true` (with an explanatory `provenance.notes`) whenever multiple confidence levels are combined.

---

## 8. Public API Surface (Kanzo `#319`)

- **Primary API:**
  - `estimateEmissions(input, options?)` — Token-based single-call estimation with model resolution, carbon intensity lookup, and provenance.
  - `aggregateEmissions(estimates)` — Session-level deduplicated aggregation.
  - `lookupModel(modelId, registry?)` — Direct exact/alias/normalised lookup in `data/models.json`.
  - `resolveModelProfile(modelId, options?)` — Full 4-tier resolution (`exact` → `alias` → `family` → `unknown`).
  - `getCarbonIntensity(region?, registry?)` — Regional grid intensity lookup with `world-average` fallback.
- **Deprecated v0.1.0 API:**
  - `calculateEmissions({ energyKwh, gridIntensityGramsPerKwh })` is retained as a `@deprecated` (`@replacedBy estimateEmissions`) low-level helper for v0.1.0 migration compatibility. New integrations should use `estimateEmissions`.

---

## 9. Traceability

- **Docmost Specification:** *Light LLM Emissions Calculation Engine Spec and Methodology* (Eco-Infra space, slugId `z3gfEaF3fR`)
- **Kanzo Methodology & Docs Tickets:**
  - `eco-infra#313` — Energy boundary harmonisation and PUE adjustments
  - `eco-infra#314` — Model-family classification rules and fallback factor derivation
  - `eco-infra#315` — Carbon-intensity region codes, provider defaults, and primary dataset
  - `eco-infra#316` — V1 handling of cached input tokens and reasoning tokens
  - `eco-infra#317` — Approved factor datasets, licensing, confidence criteria, and uncertainty representation
  - `eco-infra#318` — Session aggregation deduplication and mixed-confidence summary rules
  - `eco-infra#319` — V1 backwards compatibility for `calculateEmissions`
  - `eco-infra#332` — Add `METHODOLOGY.md` to calc engine repo
  - `eco-infra#333` — Update `README.md` with V1 API and methodology summary
