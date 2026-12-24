# Calculation Methodology

`@eco-infra/light-llm-emissions-calculation-engine` is an **operational LLM inference energy and emissions estimation engine**. This document describes how the engine derives its factor data, calculates operational electricity consumption and greenhouse gas emissions, and scopes its assumptions and limitations.

---

## 1. Scope & Exclusions

The engine estimates **operational energy-related emissions** ($E \times I$) for LLM inference calls:

- **Included:** Electricity consumed during active LLM inference (prefill and decode) multiplied by annual, location-based electricity grid carbon intensity.
- **Excluded:** Embodied hardware emissions ($M$), model training, data-centre construction, networking outside the inference boundary, and a complete lifecycle Software Carbon Intensity ($\text{SCI} = (E \times I + M) / R$) score.
- **Cached input tokens:** Energy associated with cached input token processing is excluded from the estimate. Cached input tokens are not assumed to consume zero energy; their energy contribution (e.g., memory access, data movement, and KV-cache reads) is outside the current calculation model.

---

## 2. Data Derivation

The engine separates model inference energy (`Wh / 1,000 tokens`) from electricity grid carbon intensity (`kgCO₂e / kWh`) so each layer can be maintained and updated independently.

### Model Energy Factors (`data/models.json`)

- **Representative estimates, not direct telemetry:** Bundled model factors are sourced from the Green Software Foundation `sci-for-ai` reference dataset. Upstream GSF figures are representative **order-of-magnitude estimates** combining workload calibrations, comparable-model proxies, and tier-based assumptions rather than direct per-model hardware measurements.
- **Split prefill & decode coefficients:** Each model entry provides separate `inputWhPer1000Tokens` (prefill) and `outputWhPer1000Tokens` (decode) values. Where upstream observations only measure aggregate request energy across mixed input and output tokens, individual prefill/decode coefficients rely on upstream allocation assumptions rather than independent two-equation identification.
- **Energy boundaries:** Every factor records an `energyBoundary` (`accelerator`, `server`, or `facility`):
  - `accelerator` — GPU/TPU accelerator energy only.
  - `server` — Accelerator plus host server overhead, excluding facility PUE.
  - `facility` — Server energy including data-centre facility overhead (PUE).
  - **Bundled registry caveat:** All 17 model entries in the bundled `data/models.json` are labelled `facility` based on the GSF `sci-for-ai` dataset framing, even though the upstream `ModelEnergyProfile` schema does not attach a per-model boundary field. Callers should treat bundled `facility` labels as dataset-level assumed boundaries rather than independently instrumented per-model measurements, and should not apply an additional PUE multiplier on top of `facility`-labelled factors.

### Model-Family Fallback Factors (`data/model-families.json`)

- **Operational estimation tiers:** `small`, `mid`, `frontier`, and `unknown` are operational estimation tiers corresponding to the GSF `sci-for-ai` groupings in `data/model-families.json`, not universal parameter-count or model-size definitions.
- **Median derivation:** Family fallback factors are calculated using the median of the available model-specific energy coefficients in `data/models.json` for that tier (`small`: 5 models, `mid`: 5 models, `frontier`: 7 models, `unknown`: median across all 17 registered models). This provides a robust representative estimate of the current registry, reducing sensitivity to unusually high or low values. It does **not** establish an unbiased estimate of the true energy consumption of all models within that family, as the median depends on the composition of the curated registry (including estimated and proxy entries).
- Each family entry records `sampleSize`, `membership`, `derivationDate`, and `source`.

### Grid Carbon Intensity (`data/carbon-intensity.json`)

- **Annual location-based averages:** Factors represent **2024 annual, `location-based`** grid carbon intensity in `kgCO2ePerKWh`. Electricity carbon intensity does not currently account for hourly grid intensity, marginal emissions factors, or market-based electricity procurement.
- **Supported regions:** The engine accepts ISO 3166-1 alpha-2 country codes and explicit registry region keys, but only regions present in the bundled registry have specific carbon-intensity factors. Unsupported regions fall back to `world-average`.
  - Bundled keys (`v0.1.0`): `world-average`, `BE`, `FI`, `SG`, `us-central1`, `us-west1`, `europe-west1`, `europe-north1`, `asia-south1`, `asia-southeast1`.
  - Each entry records `source`, `year`, and `methodology` (note: source URLs, dataset versions, and retrieval dates are not yet populated in `data/carbon-intensity.json`).

### Evidence Type, Confidence & Uncertainty

The engine distinguishes three separate properties:

| Property | Purpose |
| --- | --- |
| `evidenceType` | How the number was derived (`measured`, `estimated`, or `proxy`). |
| `confidence` | Qualitative reliability of the evidence (`very-low`, `low`, `medium`, or `high`) per [`metadata/confidence-criteria.md`](./metadata/confidence-criteria.md). |
| `uncertainty` | Optional source-provided numerical range (`lowerWhPer1000Tokens`, `centralWhPer1000Tokens`, `upperWhPer1000Tokens`). |

- **Known registry caveat (`v0.1.0`):** In the current bundled `data/models.json`, `anthropic/claude-haiku-4-5` and `anthropic/claude-sonnet-4-6` have `evidenceType: "proxy"` (derived from comparable-size open-weight benchmarks) alongside `confidence: "medium"`. Aligning `proxy` factors with `low` confidence or refining the criteria in `metadata/confidence-criteria.md` is tracked as a data-quality improvement.
- **Uncertainty bounds:** When a primary source provides `lower`, `central`, and `upper` bounds, those bounds are preserved in `energyFactors.uncertainty`. When absent, no uncertainty range is fabricated. The current bundled `data/models.json` does not supply `uncertainty` bounds.

---

## 3. Calculation Model

### Input Token Contract

- **`inputTokens`:** Active input (prefill) tokens only. Cached input tokens must be excluded by the caller/adapter before calling the engine (see [Scope & Exclusions](#1-scope--exclusions)).
- **`outputTokens`:** Total output (decode) tokens, with any separately reported reasoning/thinking tokens merged into `outputTokens` by the caller (never double-counted).

### Model Resolution Chain

`resolveModelProfile` resolves a requested model identifier through a deterministic 4-tier chain:

1. **`exact`:** Exact match against a canonical `provider/model-name` key in `data/models.json`.
2. **`alias`:** Match via curated `aliases` in `data/models.json` or deterministic ID normalisation (lowercasing, whitespace/underscore normalisation, provider-prefix or date-suffix stripping).
3. **`family`:** Explicit caller-supplied `familyHint` (`small` | `mid` | `frontier`). Model-name substrings (e.g., `mini`, `flash`, `large`) are never used to infer model size. A caller-provided `familyHint` is an estimation assumption, not model identification; different hints for the same model will yield materially different estimates.
4. **`unknown`:** Generic fallback to the `unknown` entry in `data/model-families.json` (`confidence: "very-low"`).

### Region Resolution

`getCarbonIntensity` looks up `region` case-insensitively in `data/carbon-intensity.json` (never inferring a deployment region from provider identity):

- If `region` matches a bundled key (including `"world-average"`), that entry is returned with `fallbackUsed: false`.
- If `region` is omitted or blank, the engine defaults to `world-average` and returns `fallbackUsed: false`.
- If a non-empty `region` other than `"world-average"` is provided and not found in the registry, the engine falls back to `world-average` and sets `fallbackUsed: true`.

### Single-Call Energy & Emissions Equations

For a resolved model profile $(E_{\text{in}}, E_{\text{out}})$ and grid carbon intensity $I$ (`kgCO2ePerKWh`), the engine uses a linear per-token model:

$$\text{estimatedWh} = \left(\frac{\text{inputTokens}}{1000} \times E_{\text{in}}\right) + \left(\frac{\text{outputTokens}}{1000} \times E_{\text{out}}\right)$$

$$\text{estimatedKgCO2e} = \left(\frac{\text{estimatedWh}}{1000}\right) \times I$$

$$\text{estimatedGramsCO2e} = \text{estimatedWh} \times I$$

- **Linearity assumption:** $E_{\text{in}}$ and $E_{\text{out}}$ are representative average rates, not universal physical constants for a model. Actual inference energy varies with context length, batch size, concurrency, accelerator hardware, quantisation, KV-cache utilisation, mixture-of-experts routing, and inference optimisations.
- **Uncertainty range output (`confidenceInterval`):** When `energyFactors.uncertainty` is present on the resolved factor, the same linear equations are evaluated at `lower`, `central`, and `upper` bounds to populate `confidenceInterval` (`provenance.uncertaintyStatus: "provided"`). Despite the legacy field name `confidenceInterval`, this output is a **source-provided uncertainty range**, not a statistical confidence interval (e.g., 95% CI), and carries no implied statistical coverage level. When `energyFactors.uncertainty` is absent (as in the current bundled `data/models.json`), `confidenceInterval` is omitted (`provenance.uncertaintyStatus: "no_uncertainty_provided"`).

### Session Aggregation

`aggregateEmissions` combines multiple single-call estimates into a session total:

- **Deduplication:** Sums each unique `callId` once (`deduplication.duplicatesSkipped` counts repeats). Estimates without a `callId` are skipped with a warning (`deduplication.missingCallIdSkipped`) to prevent silent double-counting.
- **Uncertainty propagation:** If every included call has a `confidenceInterval`, bounds are summed linearly component-wise (`lower = sum(lower)`, `central = sum(central)`, `upper = sum(upper)`), producing an outer uncertainty range rather than a statistical confidence interval; otherwise `confidenceInterval` is omitted.
- **Mixed-confidence & boundary summary:** Aggregate `modelResolution.confidence` is the **minimum** confidence across included calls (`very-low < low < medium < high`), and `modelResolution.energyBoundary` is currently set to the **most specific** boundary present (`accelerator > server > facility`), with all distinct sources and boundaries listed in `provenance`. Note that for custom registries mixing different boundaries (e.g., `accelerator` and `facility`), summing raw values does not yield a single homogeneous physical boundary—all bundled models currently use `facility`.
