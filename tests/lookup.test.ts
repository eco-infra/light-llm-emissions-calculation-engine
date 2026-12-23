import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { lookupModel, normalizeModelId, resolveModelProfile } from "../src/model-lookup.js"
import type { ModelFamilyRegistryData, ModelRegistryData } from "../src/types.js"

const sampleSource = {
  name: "Green Software Foundation",
  url: "https://github.com/Green-Software-Foundation/reference-implementations",
  publishedDate: "2025-01-01",
  accessedDate: "2026-12-23",
  factorVersion: "0.1.0",
  license: "MIT",
}

const mockModelRegistry: ModelRegistryData = {
  version: "0.1.0-test",
  models: {
    "openai/gpt-4o-mini": {
      modelId: "openai/gpt-4o-mini",
      provider: "openai",
      family: "small",
      energyFactors: { inputWhPer1000Tokens: 0.1, outputWhPer1000Tokens: 0.4 },
      evidenceType: "estimated",
      confidence: "medium",
      source: sampleSource,
      energyBoundary: "facility",
    },
  },
  aliases: {
    "gpt-4o-mini": "openai/gpt-4o-mini",
    "OpenAI GPT-4o Mini": "openai/gpt-4o-mini",
  },
}

const mockFamilyRegistry: ModelFamilyRegistryData = {
  version: "0.1.0-test",
  families: {
    small: {
      family: "small",
      energyFactors: { inputWhPer1000Tokens: 0.15, outputWhPer1000Tokens: 0.5 },
      evidenceType: "proxy",
      confidence: "low",
      source: sampleSource,
      energyBoundary: "facility",
    },
    mid: {
      family: "mid",
      energyFactors: { inputWhPer1000Tokens: 0.5, outputWhPer1000Tokens: 1.5 },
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
      energyFactors: { inputWhPer1000Tokens: 0.8, outputWhPer1000Tokens: 2.4 },
      evidenceType: "proxy",
      confidence: "very-low",
      source: sampleSource,
      energyBoundary: "facility",
    },
  },
}

describe("normalizeModelId", () => {
  it("normalises casing, whitespace, and underscores", () => {
    assert.equal(normalizeModelId("  OpenAI GPT-4o_Mini "), "openai-gpt-4o-mini")
    assert.equal(normalizeModelId("openai/gpt-4o-mini"), "openai/gpt-4o-mini")
  })
})

describe("lookupModel & resolveModelProfile", () => {
  it("resolves exact canonical model IDs", () => {
    const match = lookupModel("openai/gpt-4o-mini", mockModelRegistry)
    assert.equal(match?.matchType, "exact")
    assert.equal(match?.entry.modelId, "openai/gpt-4o-mini")
  })

  it("resolves known aliases and normalised identifiers", () => {
    const aliasMatch = lookupModel("gpt-4o-mini", mockModelRegistry)
    assert.equal(aliasMatch?.matchType, "alias")
    assert.equal(aliasMatch?.entry.modelId, "openai/gpt-4o-mini")

    const normMatch = lookupModel("  openai_gpt-4o  mini ", mockModelRegistry)
    assert.equal(normMatch?.matchType, "alias")
    assert.equal(normMatch?.entry.modelId, "openai/gpt-4o-mini")
  })

  it("falls back to familyHint when model is unknown, then generic unknown", () => {
    const familyProfile = resolveModelProfile("unlisted/model", {
      familyHint: "frontier",
      modelRegistry: mockModelRegistry,
      familyRegistry: mockFamilyRegistry,
    })
    assert.equal(familyProfile.matchType, "family")
    assert.equal(familyProfile.family, "frontier")
    assert.equal(familyProfile.confidence, "low")

    const unknownProfile = resolveModelProfile("unlisted/model", {
      modelRegistry: mockModelRegistry,
      familyRegistry: mockFamilyRegistry,
    })
    assert.equal(unknownProfile.matchType, "unknown")
    assert.equal(unknownProfile.family, "unknown")
    assert.equal(unknownProfile.confidence, "very-low")
  })
})
