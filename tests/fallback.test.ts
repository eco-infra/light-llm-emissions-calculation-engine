import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { estimateEmissions } from "../src/calculator.js"

describe("bundled registry fallback & end-to-end estimation", () => {
  it("estimates emissions for an exact canonical model", () => {
    const result = estimateEmissions({
      model: "openai/gpt-4o-mini",
      inputTokens: 3716,
      outputTokens: 3072,
    })

    assert.equal(result.modelResolution.matchType, "exact")
    assert.equal(result.modelResolution.confidence, "medium")
    // 3.716 * 0.012 + 3.072 * 0.059 = 0.044592 + 0.181248 = 0.22584 Wh (~0.226 Wh)
    assert.ok(Math.abs(result.energy.estimatedWh - 0.22584) < 1e-9)
    assert.equal(result.carbonIntensity.region, "world-average")
    assert.equal(result.carbonIntensity.fallbackUsed, false)
  })

  it("estimates emissions for a known alias", () => {
    const result = estimateEmissions({
      model: "claude-sonnet-4-6",
      inputTokens: 1000,
      outputTokens: 1000,
      region: "europe-north1",
    })

    assert.equal(result.modelResolution.matchType, "alias")
    assert.equal(result.modelResolution.canonicalModelId, "anthropic/claude-sonnet-4-6")
    assert.equal(result.carbonIntensity.region, "europe-north1")
    assert.equal(result.carbonIntensity.kgCO2ePerKWh, 0.058)
  })

  it("uses model-family fallback when familyHint is provided for an unlisted model", () => {
    const result = estimateEmissions({
      model: "custom-provider/my-small-model",
      inputTokens: 1000,
      outputTokens: 1000,
      familyHint: "small",
    })

    assert.equal(result.modelResolution.matchType, "family")
    assert.equal(result.modelResolution.family, "small")
    assert.equal(result.modelResolution.confidence, "low")
  })

  it("uses generic unknown fallback when model is unlisted and no familyHint is given", () => {
    const result = estimateEmissions({
      model: "completely/unknown-model",
      inputTokens: 1000,
      outputTokens: 1000,
    })

    assert.equal(result.modelResolution.matchType, "unknown")
    assert.equal(result.modelResolution.family, "unknown")
    assert.equal(result.modelResolution.confidence, "very-low")
  })
})
