# Calculation Methodology

This document describes how `@eco-infra/light-llm-emissions-calculation-engine` derives its factor data and calculates operational LLM inference energy and greenhouse gas emissions.

---

## 1. Data Derivation

The engine separates model inference energy (`Wh / 1,000 tokens`) from electricity grid carbon intensity (`kgCO₂e / kWh`) so each layer can be maintained and updated independently.

### Model Energy Factors (`data/models.json`)

- **Split prefill & decode factors:** Each model entry provides separate `inputWhPer1000Tokens` (prefill) and `outputWhPer1000Tokens` (decode) values.
- **Primary source:** Bundled model factors are sourced from the Green Software Foundation `sci-for-ai` reference dataset (calibrated from published inference benchmarks).
- **Native energy boundaries:** Every factor records its published `energyBoundary` (`accelerator`, `server`, or `facility`):
  - `accelerator` — GPU/TPU accelerator energy only.
  - `server` — Accelerator plus host server overhead, excluding facility PUE.
  - `facility` — Server energy including data-centre facility overhead (PUE).
  Factors are stored at their native boundary without applying a default or fabricated PUE multiplier. Callers requiring facility-level figures from `accelerator` or `server` factors must apply their own documented PUE outside the engine.

### Model-Family Fallback Factors (`data/model-families.json`)

- Representative factors for `small`, `mid`, `frontier`, and `unknown` are derived as the **median** of verified model-specific factors in `data/models.json` for that tier (`unknown` uses the median across verified models).
- Using medians keeps central estimates unbiased; conservatism is expressed through `confidence` and uncertainty bounds rather than inflating central factors.
- Each family entry records `sampleSize`, `membership`, `derivationDate`, and `source`.

### Grid Carbon Intensity (`data/carbon-intensity.json`)

- Factors represent annual **`location-based`** grid carbon intensity in `kgCO2ePerKWh`.
- Entries are keyed by `world-average`, ISO 3166-1 alpha-2 country codes (e.g., `FI`, `GB`, `US`), and explicit registry region keys, with `source`, `year`, and `methodology` recorded per entry.

### Confidence, Evidence & Uncertainty

- Every factor records `evidenceType` (`measured` | `estimated` | `proxy`) and `confidence` (`very-low` | `low` | `medium` | `high`) per [`metadata/confidence-criteria.md`](./metadata/confidence-criteria.md).
- When a primary source provides `lowerWhPer1000Tokens`, `centralWhPer1000Tokens`, and `upperWhPer1000Tokens`, those bounds are preserved in `energyFactors.uncertainty`. When absent, no uncertainty range is fabricated.

---

## 2. Calculation Model

### Input Token Contract

- **`inputTokens`:** Active input (prefill) tokens only. Cached input tokens are excluded by the caller/adapter before calling the engine.
- **`outputTokens`:** Total output (decode) tokens, with any separately reported reasoning/thinking tokens merged into `outputTokens` by the caller (never double-counted).

### Model Resolution Chain

`resolveModelProfile` resolves a requested model identifier through a deterministic 4-tier chain:

1. **`exact`:** Exact match against a canonical `provider/model-name` key in `data/models.json`.
2. **`alias`:** Match via curated `aliases` in `data/models.json` or deterministic ID normalisation (lowercasing, whitespace/underscore normalisation, provider-prefix or date-suffix stripping).
3. **`family`:** Explicit caller-supplied `familyHint` (`small` | `mid` | `frontier`). Model-name substrings (e.g., `mini`, `flash`, `large`) are never used to infer model size.
4. **`unknown`:** Generic fallback to the `unknown` entry in `data/model-families.json` (`confidence: "very-low"`).

### Region Resolution

`getCarbonIntensity` looks up `region` case-insensitively in `data/carbon-intensity.json`. When `region` is omitted or not found, it falls back to `world-average` and sets `fallbackUsed: true` (never inferring a deployment region from provider identity).

### Single-Call Energy & Emissions Equations

For a resolved model profile $(E_{\text{in}}, E_{\text{out}})$ and grid carbon intensity $I$ (`kgCO2ePerKWh`):

$$\text{estimatedWh} = \left(\frac{\text{inputTokens}}{1000} \times E_{\text{in}}\right) + \left(\frac{\text{outputTokens}}{1000} \times E_{\text{out}}\right)$$

$$\text{estimatedKgCO2e} = \left(\frac{\text{estimatedWh}}{1000}\right) \times I$$

$$\text{estimatedGramsCO2e} = \text{estimatedWh} \times I$$

When `energyFactors.uncertainty` is present on the resolved factor, the same linear equations are evaluated at `lower`, `central`, and `upper` bounds to produce `confidenceInterval` (`provenance.uncertaintyStatus: "provided"`). Otherwise `confidenceInterval` is omitted (`provenance.uncertaintyStatus: "no_uncertainty_provided"`).

### Session Aggregation

`aggregateEmissions` combines multiple single-call estimates into a session total:

- **Deduplication:** Sums each unique `callId` once (`deduplication.duplicatesSkipped` counts repeats). Estimates without a `callId` are skipped with a warning (`deduplication.missingCallIdSkipped`) to prevent silent double-counting.
- **Uncertainty propagation:** If every included call has a `confidenceInterval`, bounds are summed linearly (`lower = sum(lower)`, `central = sum(central)`, `upper = sum(upper)`); otherwise `confidenceInterval` is omitted.
- **Mixed-confidence & boundary summary:** Aggregate `modelResolution.confidence` is the **minimum** confidence across included calls (`very-low < low < medium < high`), and `modelResolution.energyBoundary` is the **most specific** boundary present (`accelerator > server > facility`). Distinct sources and boundaries are listed in `provenance`.
