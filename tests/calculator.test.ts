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
      energyFactors: {
        inputWhPer1000Tokens: 0.2,
        outputWhPer1000Tokens: 0.8,
        uncertainty: {
          input: { lowerWhPer1000Tokens: 0.15, centralWhPer1000Tokens: 0.2, upperWhPer1000Tokens: 0.25 },
          output: { lowerWhPer1000Tokens: 0.6, centralWhPer1000Tokens: 0.8, upperWhPer1000Tokens: 1.0 },
        },
      },
      evidenceType: "estimated",
      confidence: "medium",
      source: sampleSource,
      energyBoundary: "facility",
    },
    "anthropic/claude-sonnet": {
      modelId: "anthropic/claude-sonnet",
      provider: "anthropic",
      family: "mid",
      energyFactors: {
        inputWhPer1000Tokens: 0.5,
        outputWhPer1000Tokens: 2.0,
        uncertainty: {
          input: { lowerWhPer1000Tokens: 0.4, centralWhPer1000Tokens: 0.5, upperWhPer1000Tokens: 0.6 },
          output: { lowerWhPer1000Tokens: 1.6, centralWhPer1000Tokens: 2.0, upperWhPer1000Tokens: 2.4 },
        },
      },
      evidenceType: "estimated",
      confidence: "low",
      source: { ...sampleSource, name: "Secondary Source" },
      energyBoundary: "server",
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
  it("calculates Wh, kgCO2e, gCO2e, and confidenceInterval when uncertainty is provided", () => {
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

    assert.ok(Math.abs(result.energy.estimatedWh - 1.2) < 1e-12)
    assert.ok(Math.abs(result.emissions.estimatedKgCO2e - 0.00024) < 1e-12)
    assert.ok(Math.abs(result.emissions.estimatedGramsCO2e - 0.24) < 1e-12)
    assert.ok(result.confidenceInterval)
    assert.ok(Math.abs(result.confidenceInterval.energyWh.lower - 0.9) < 1e-12)
    assert.ok(Math.abs(result.confidenceInterval.energyWh.upper - 1.5) < 1e-12)
    assert.equal(result.provenance.uncertaintyStatus, "provided")
  })

  it("omits confidenceInterval and marks no_uncertainty_provided when absent", () => {
    const result = estimateEmissions(
      { model: "unlisted", inputTokens: 1000, outputTokens: 1000, callId: "c-u" },
      registries,
    )
    assert.equal(result.confidenceInterval, undefined)
    assert.equal(result.provenance.uncertaintyStatus, "no_uncertainty_provided")
  })
})

describe("aggregateEmissions", () => {
  it("deduplicates callIds, skips missing callId with warning, and applies mixed-confidence/boundary rules", () => {
    const call1 = estimateEmissions(
      { model: "openai/gpt-4o-mini", inputTokens: 1000, outputTokens: 1000, callId: "c1" },
      registries,
    )
    const call1Duplicate = estimateEmissions(
      { model: "openai/gpt-4o-mini", inputTokens: 1000, outputTokens: 1000, callId: "c1" },
      registries,
    )
    const call2 = estimateEmissions(
      { model: "anthropic/claude-sonnet", inputTokens: 1000, outputTokens: 1000, callId: "c2" },
      registries,
    )
    const missingCallId = estimateEmissions(
      { model: "openai/gpt-4o-mini", inputTokens: 500, outputTokens: 500 },
      registries,
    )

    const summary = aggregateEmissions([call1, call1Duplicate, call2, missingCallId])
    assert.equal(summary.callCount, 2)
    assert.equal(summary.deduplication.duplicatesSkipped, 1)
    assert.equal(summary.deduplication.missingCallIdSkipped, 1)
    assert.deepEqual(summary.deduplication.callIdsProcessed, ["c1", "c2"])
    assert.equal(summary.warnings.length, 1)

    // call1 = 1.0 Wh (bounds 0.75..1.25), call2 = 2.5 Wh (bounds 2.0..3.0) -> total 3.5 Wh (2.75..4.25)
    assert.ok(Math.abs(summary.energy.estimatedWh - 3.5) < 1e-12)
    assert.ok(summary.confidenceInterval)
    assert.ok(Math.abs(summary.confidenceInterval.energyWh.lower - 2.75) < 1e-12)
    assert.ok(Math.abs(summary.confidenceInterval.energyWh.upper - 4.25) < 1e-12)

    // Mixed confidence: medium + low -> minimum = low
    assert.equal(summary.modelResolution.confidence, "low")
    assert.equal(summary.provenance.confidenceMixed, true)
    // Mixed boundary: facility + server -> most specific = server
    assert.equal(summary.modelResolution.energyBoundary, "server")
    assert.deepEqual(summary.provenance.sources, ["Green Software Foundation", "Secondary Source"])
  })
})
