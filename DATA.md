<!-- AUTO-GENERATED FILE. Do not edit directly; run `npm run docs:data` after updating `data/*.json`. -->

# Emissions Factor Data Registry

Human-readable reference generated from `data/models.json`, `data/model-families.json`, and `data/carbon-intensity.json`.

To regenerate this file after editing any JSON registry:

```bash
npm run docs:data
```

## 1. Model Energy Factors (`data/models.json` — v0.1.0)

Total canonical models: **17**

| Model ID | Provider | Family | Input (Wh / 1k) | Output (Wh / 1k) | Boundary | Evidence | Confidence | Source | License | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `anthropic/claude-haiku-4-5` | anthropic | small | 0.01 | 0.055 | facility | proxy | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Estimated from comparable-size open-weights benchmarks. |
| `anthropic/claude-opus-4-6` | anthropic | frontier | 0.22 | 1.3 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship-class compute. |
| `anthropic/claude-opus-4-7` | anthropic | frontier | 0.25 | 1.5 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship class (Apr 2026). |
| `anthropic/claude-sonnet-4-6` | anthropic | mid | 0.04 | 0.25 | facility | proxy | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Estimated from comparable-size open-weights benchmarks. |
| `google/gemini-2.0-flash` | google | small | 0.012 | 0.06 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Mini-tier comparable to gpt-4o-mini. |
| `google/gemini-2.5-flash` | google | mid | 0.05 | 0.3 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Mid-tier flash, similar profile to gpt-4o. |
| `google/gemini-2.5-flash-lite` | google | small | 0.01 | 0.055 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Lite tier comparable to nano-class models. |
| `google/gemini-2.5-pro` | google | frontier | 0.18 | 1.1 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship-class reasoning. |
| `google/gemini-3-flash-preview` | google | mid | 0.08 | 0.5 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Newer flash generation. |
| `google/gemini-3.1-pro-preview` | google | frontier | 0.25 | 1.5 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship reasoning model (Feb 2026). |
| `openai/gpt-4o` | openai | mid | 0.045 | 0.3 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Mid-tier ~5x gpt-4o-mini calibrated value. |
| `openai/gpt-4o-mini` | openai | small | 0.012 | 0.059 | facility | estimated | medium | [Green Software Foundation — SCI for AI (calibrated from EcoLogits 0.10)](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Calibrated from EcoLogits 0.10 measurement (3,716 in + 3,072 out = 0.226 Wh). |
| `openai/gpt-5.4` | openai | frontier | 0.18 | 1.1 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship class. |
| `openai/gpt-5.4-mini` | openai | mid | 0.05 | 0.3 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Mini flagship, ~5x mini-tier energy. |
| `openai/gpt-5.4-nano` | openai | small | 0.01 | 0.055 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Nano-tier comparable to gpt-4o-mini. |
| `openai/gpt-5.5` | openai | frontier | 0.25 | 1.5 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Flagship class (Apr 2026). |
| `openai/gpt-5.5-pro` | openai | frontier | 0.5 | 3 | facility | estimated | medium | [Green Software Foundation — SCI for AI](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Pro reasoning variant. |

### Model Aliases

Total aliases: **18**

| Alias | Canonical Model ID |
| --- | --- |
| `claude-haiku-4-5` | `anthropic/claude-haiku-4-5` |
| `claude-opus-4-6` | `anthropic/claude-opus-4-6` |
| `claude-opus-4-7` | `anthropic/claude-opus-4-7` |
| `claude-sonnet-4-6` | `anthropic/claude-sonnet-4-6` |
| `gemini-2.0-flash` | `google/gemini-2.0-flash` |
| `gemini-2.5-flash` | `google/gemini-2.5-flash` |
| `gemini-2.5-flash-lite` | `google/gemini-2.5-flash-lite` |
| `gemini-2.5-pro` | `google/gemini-2.5-pro` |
| `gemini-3-flash-preview` | `google/gemini-3-flash-preview` |
| `gemini-3.1-pro-preview` | `google/gemini-3.1-pro-preview` |
| `gpt-4o` | `openai/gpt-4o` |
| `gpt-4o-mini` | `openai/gpt-4o-mini` |
| `gpt-5.4` | `openai/gpt-5.4` |
| `gpt-5.4-mini` | `openai/gpt-5.4-mini` |
| `gpt-5.4-nano` | `openai/gpt-5.4-nano` |
| `gpt-5.5` | `openai/gpt-5.5` |
| `gpt-5.5-pro` | `openai/gpt-5.5-pro` |
| `OpenAI GPT-4o Mini` | `openai/gpt-4o-mini` |

## 2. Model Family Fallbacks (`data/model-families.json` — v0.1.0)

| Family | Input (Wh / 1k) | Output (Wh / 1k) | Boundary | Evidence | Confidence | Source | License | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `small` | 0.01 | 0.055 | facility | proxy | low | [Green Software Foundation — SCI for AI (Small-tier median)](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Median of 5 small-tier models in data/models.json. |
| `mid` | 0.05 | 0.3 | facility | proxy | low | [Green Software Foundation — SCI for AI (Mid-tier median)](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Median of 5 mid-tier models in data/models.json. |
| `frontier` | 0.25 | 1.5 | facility | proxy | low | [Green Software Foundation — SCI for AI (Frontier-tier median)](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Median of 7 frontier-tier models in data/models.json. |
| `unknown` | 0.05 | 0.3 | facility | proxy | very-low | [Green Software Foundation — SCI for AI (All-models median fallback)](https://github.com/Green-Software-Foundation/reference-implementations/blob/main/specifications/sci-for-ai/gsf/llm-inference/src/sci_for_ai/energy.py) | MIT | Median across all 17 verified models in data/models.json. |

## 3. Electricity Carbon Intensity (`data/carbon-intensity.json` — v0.1.0)

| Region | kgCO₂e / kWh | Methodology | Year | Source | Notes |
| --- | --- | --- | --- | --- | --- |
| `world-average` | 0.475 | location-based | 2024 | Green Software Foundation — SCI for AI (IEA global average) | Default global fallback when deployment region is unknown. |
| `asia-south1` | 0.708 | location-based | 2024 | Green Software Foundation — SCI for AI (Mumbai) | — |
| `asia-southeast1` | 0.408 | location-based | 2024 | Green Software Foundation — SCI for AI (Singapore) | — |
| `BE` | 0.167 | location-based | 2024 | Green Software Foundation — SCI for AI (Belgium) | — |
| `europe-north1` | 0.058 | location-based | 2024 | Green Software Foundation — SCI for AI (Finland) | — |
| `europe-west1` | 0.167 | location-based | 2024 | Green Software Foundation — SCI for AI (Belgium) | — |
| `FI` | 0.058 | location-based | 2024 | Green Software Foundation — SCI for AI (Finland) | — |
| `SG` | 0.408 | location-based | 2024 | Green Software Foundation — SCI for AI (Singapore) | — |
| `us-central1` | 0.413 | location-based | 2024 | Green Software Foundation — SCI for AI (Google Cloud Iowa) | — |
| `us-west1` | 0.078 | location-based | 2024 | Green Software Foundation — SCI for AI (Google Cloud Oregon) | — |
