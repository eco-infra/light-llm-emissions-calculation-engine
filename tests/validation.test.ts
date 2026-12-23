import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getCarbonIntensity } from "../src/carbon-intensity.js"
import {
  getCarbonIntensityRegistry,
  getModelFamilyRegistry,
  getModelRegistry,
  validateCarbonIntensityEntry,
  validateFactorEntry,
} from "../src/provenance.js"
import { validateEstimateInput } from "../src/types.js"
import type { CarbonIntensityRegistryData } from "../src/types.js"

const mockRegistry: CarbonIntensityRegistryData = {
  version: "0.1.0-test",
  regions: {
    "world-average": {
      region: "world-average",
      kgCO2ePerKWh: 0.475,
      source: "IEA / GSF",
      year: 2024,
      methodology: "location-based",
    },
    GB: {
      region: "GB",
      kgCO2ePerKWh: 0.207,
      source: "DESNZ",
      year: 2024,
      methodology: "location-based",
    },
  },
}

describe("getCarbonIntensity", () => {
  it("loads world-average from the bundled data/carbon-intensity.json", () => {
    const result = getCarbonIntensity()
    assert.equal(result.region, "world-average")
    assert.equal(result.kgCO2ePerKWh, 0.475)
    assert.equal(result.fallbackUsed, false)
  })

  it("resolves regional intensity case-insensitively", () => {
    const result = getCarbonIntensity("gb", mockRegistry)
    assert.equal(result.region, "GB")
    assert.equal(result.kgCO2ePerKWh, 0.207)
    assert.equal(result.fallbackUsed, false)
  })

  it("falls back to world-average with fallbackUsed=true for unknown regions", () => {
    const result = getCarbonIntensity("MARS-1", mockRegistry)
    assert.equal(result.region, "world-average")
    assert.equal(result.fallbackUsed, true)
  })
})

describe("validateEstimateInput", () => {
  it("accepts valid input", () => {
    assert.doesNotThrow(() =>
      validateEstimateInput({
        model: "openai/gpt-4o-mini",
        inputTokens: 100,
        outputTokens: 50,
        region: "GB",
        callId: "call-1",
      }),
    )
  })

  it("rejects empty model or invalid token counts", () => {
    assert.throws(() => validateEstimateInput({ model: " ", inputTokens: 10, outputTokens: 5 }), TypeError)
    assert.throws(() => validateEstimateInput({ model: "m", inputTokens: -1, outputTokens: 5 }), RangeError)
    assert.throws(() => validateEstimateInput({ model: "m", inputTokens: 10, outputTokens: 1.5 }), RangeError)
    assert.throws(() => validateEstimateInput({ model: "m", inputTokens: Number.NaN, outputTokens: 0 }), RangeError)
  })
})

describe("bundled data/*.json provenance & schema integrity", () => {
  it("validates every model factor entry and alias target in data/models.json", () => {
    const registry = getModelRegistry()
    assert.ok(Object.keys(registry.models).length > 0, "models.json must not be empty")

    for (const [key, entry] of Object.entries(registry.models)) {
      assert.equal(entry.modelId, key, `modelId must match key "${key}"`)
      const errors = validateFactorEntry(entry, `models[${key}]`)
      assert.deepEqual(errors, [])
    }

    for (const [alias, target] of Object.entries(registry.aliases)) {
      assert.ok(
        registry.models[target] !== undefined,
        `alias "${alias}" points to missing canonical model "${target}"`,
      )
    }
  })

  it("validates all 4 model-family fallback entries in data/model-families.json", () => {
    const registry = getModelFamilyRegistry()
    for (const family of ["small", "mid", "frontier", "unknown"] as const) {
      const entry = registry.families[family]
      assert.ok(entry, `missing "${family}" family fallback`)
      assert.deepEqual(validateFactorEntry(entry, `families[${family}]`), [])
    }
  })

  it("validates all regional entries and world-average in data/carbon-intensity.json", () => {
    const registry = getCarbonIntensityRegistry()
    assert.ok(registry.regions["world-average"], "missing world-average baseline")
    for (const [region, entry] of Object.entries(registry.regions)) {
      assert.equal(entry.region, region)
      assert.deepEqual(validateCarbonIntensityEntry(entry, `regions[${region}]`), [])
    }
  })
})
