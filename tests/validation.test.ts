import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getCarbonIntensity } from "../src/carbon-intensity.js"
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
