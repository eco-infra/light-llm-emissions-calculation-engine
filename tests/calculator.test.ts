import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { aggregateEmissions, estimateEmissions } from "../src/calculator.js"
import type {
  CarbonIntensityRegistryData,
  ModelFamilyRegistryData,
  ModelRegistryData,
} from "../src/types.js"

const sampleSource = {
  name: "Green Software Foundation",
  url: "https://github.com/Green-Software-Foundation/reference-implementations",
  publishedDate: "2025-01-01",
  accessedDate: "2026-12-23",
  factorVersion: "0.1.0",
  license: "MIT",
}

const mockModels: ModelRegistryData = {
  version: "0.1.0-test",
  models: {
    "openai/gpt-4o-mini": {
      modelId: "openai/gpt-4o-mini",
      provider: "openai",
      family: "small",
      energyFactors: { inputWhPer1000Tokens: 0.2, outputWhPer1000Tokens: 0.8 },
      evidenceType: "estimated",
      confidence: "medium",
      source: sampleSource,
      energyBoundary: "facility",
    },
    "anthropic/claude-sonnet": {
      modelId: "anthropic/claude-sonnet",
      provider: "anthropic",
      family: "mid",
      energyFactors: { inputWhPer1000Tokens: 0.5, outputWhPer1000Tokens: 2.0 },
      evidenceType: "estimated",
      confidence: "medium",
      source: sampleSource,
      energyBoundary: "facility",
    },
  },
  aliases: {
    "gpt-4o-mini": "openai/gpt-4o-mini",
  },
}

const mockFamilies: ModelFamilyRegistryData = {
  version: "0.1.0-test",
  families: {
    small: {
      family: "small",
      energyFactors: { inputWhPer1000Tokens: 0.2, outputWhPer1000Tokens: 0.8 },
      evidenceType: "proxy",
      confidence: "low",
      source: sampleSource,
      energyBoundary: "facility",
    },
    mid: {
      family: "mid",
      energyFactors: { inputWhPer1000Tokens: 0.5, outputWhPer1000Tokens: 2.0 },
      evidenceType: "proxy",
      confidence: "low",
      source: sampleSource,
      energyBoundary: "facility",
    },
    frontier: {
      family: "frontier",
      energyFactors: { inputWhPer1000Tokens: 1.5, outputWhPer1000Tokens: 4.5 },
      evidenceType: "proxy",
      confidence: "low",
      source: sampleSource,
      energyBoundary: "facility",
    },
    unknown: {
      family: "unknown",
      energyFactors: { inputWhPer1000Tokens: 1.0, outputWhPer1000Tokens: 3.0 },
      evidenceType: "proxy",
      confidence: "very-low",
      source: sampleSource,
      energyBoundary: "facility",
    },
  },
}

const mockIntensity: CarbonIntensityRegistryData = {
  version: "0.1.0-test",
  regions: {
    "world-average": {
      region: "world-average",
      kgCO2ePerKWh: 0.5,
      source: "IEA / GSF",
      year: 2024,
      methodology: "location-based",
    },
    GB: {
      region: "GB",
      kgCO2ePerKWh: 0.2,
      source: "DESNZ",
      year: 2024,
      methodology: "location-based",
    },
  },
}

const registries = {
  modelRegistry: mockModels,
  familyRegistry: mockFamilies,
  carbonIntensityRegistry: mockIntensity,
}

describe("estimateEmissions", () => {
  it("calculates Wh, kgCO2e, and gCO2e from separate input/output token factors", () => {
    const result = estimateEmissions(
      {
        model: "gpt-4o-mini",
        inputTokens: 2000,
        outputTokens: 1000,
        region: "GB",
        callId: "call-1",
      },
      registries,
    )

    // E_Wh = (2000/1000 * 0.2) + (1000/1000 * 0.8) = 0.4 + 0.8 = 1.2 Wh
    // CO2e_kg = (1.2 / 1000) * 0.2 = 0.00024 kg
    // CO2e_g = 1.2 * 0.2 = 0.24 g
    assert.ok(Math.abs(result.energy.estimatedWh - 1.2) < 1e-12)
    assert.ok(Math.abs(result.emissions.estimatedKgCO2e - 0.00024) < 1e-12)
    assert.ok(Math.abs(result.emissions.estimatedGramsCO2e - 0.24) < 1e-12)
    assert.equal(result.tokens.total, 3000)
    assert.equal(result.modelResolution.matchType, "alias")
    assert.equal(result.modelResolution.canonicalModelId, "openai/gpt-4o-mini")
    assert.equal(result.carbonIntensity.region, "GB")
    assert.equal(result.carbonIntensity.fallbackUsed, false)
    assert.equal(result.provenance.factorSource, "Green Software Foundation")
  })
})

describe("aggregateEmissions", () => {
  it("sums multiple models and deduplicates duplicate callIds", () => {
    const call1 = estimateEmissions(
      { model: "openai/gpt-4o-mini", inputTokens: 1000, outputTokens: 1000, callId: "c1" },
      registries,
    )
    const call1Duplicate = estimateEmissions(
      { model: "openai/gpt-4o-mini", inputTokens: 1000, outputTokens: 1000, callId: "c1" },
      registries,
    )
    const call2 = estimateEmissions(
      { model: "anthropic/claude-sonnet", inputTokens: 2000, outputTokens: 500, callId: "c2" },
      registries,
    )

    const summary = aggregateEmissions([call1, call1Duplicate, call2])
    assert.equal(summary.callCount, 2)
    assert.deepEqual(summary.deduplicatedCallIds, ["c1", "c2"])
    assert.equal(summary.tokens.input, 3000)
    assert.equal(summary.tokens.output, 1500)
    assert.equal(summary.tokens.total, 4500)
    // call1 = 1.0 Wh, call2 = 1.0 + 1.0 = 2.0 Wh -> total 3.0 Wh
    assert.ok(Math.abs(summary.energy.estimatedWh - 3.0) < 1e-12)
    assert.ok(Math.abs(summary.emissions.estimatedGramsCO2e - 1.5) < 1e-12)
  })
})
