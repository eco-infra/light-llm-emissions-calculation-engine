import { getCarbonIntensity } from "./carbon-intensity.js"
import { resolveModelProfile } from "./model-lookup.js"
import { getModelRegistry } from "./provenance.js"
import type {
  CarbonIntensityRegistryData,
  EmissionsEstimateInput,
  EmissionsEstimateResult,
  ModelFamilyRegistryData,
  ModelRegistryData,
  SessionAggregateResult,
} from "./types.js"
import { validateEstimateInput } from "./types.js"

export interface EstimateEmissionsOptions {
  modelRegistry?: ModelRegistryData
  familyRegistry?: ModelFamilyRegistryData
  carbonIntensityRegistry?: CarbonIntensityRegistryData
}

/**
 * Estimates operational LLM inference energy (Wh) and emissions (kg/g CO2e)
 * from input and output token counts.
 */
export function estimateEmissions(
  input: EmissionsEstimateInput,
  options: EstimateEmissionsOptions = {},
): EmissionsEstimateResult {
  validateEstimateInput(input)

  const modelRegistry = options.modelRegistry ?? getModelRegistry()
  const profile = resolveModelProfile(input.model, {
    familyHint: input.familyHint,
    modelRegistry,
    familyRegistry: options.familyRegistry,
  })
  const intensity = getCarbonIntensity(input.region, options.carbonIntensityRegistry)

  const estimatedWh =
    (input.inputTokens / 1000) * profile.energyFactors.inputWhPer1000Tokens +
    (input.outputTokens / 1000) * profile.energyFactors.outputWhPer1000Tokens

  const estimatedKgCO2e = (estimatedWh / 1000) * intensity.kgCO2ePerKWh
  const estimatedGramsCO2e = estimatedWh * intensity.kgCO2ePerKWh

  return {
    model: input.model,
    ...(input.callId !== undefined ? { callId: input.callId } : {}),
    tokens: {
      input: input.inputTokens,
      output: input.outputTokens,
      total: input.inputTokens + input.outputTokens,
    },
    energy: {
      estimatedWh,
    },
    emissions: {
      estimatedKgCO2e,
      estimatedGramsCO2e,
    },
    carbonIntensity: {
      region: intensity.region,
      kgCO2ePerKWh: intensity.kgCO2ePerKWh,
      methodology: intensity.methodology,
      source: intensity.source,
      fallbackUsed: intensity.fallbackUsed,
    },
    modelResolution: {
      canonicalModelId: profile.canonicalModelId,
      family: profile.family,
      matchType: profile.matchType,
      confidence: profile.confidence,
      energyBoundary: profile.energyBoundary,
    },
    methodology: {
      type: "estimated-token-energy",
      boundary: "operational-inference",
    },
    provenance: {
      factorSource: profile.source.name,
      factorSourceUrl: profile.source.url,
      factorVersion: profile.source.factorVersion,
      registryVersion: modelRegistry.version,
    },
  }
}

/**
 * Aggregates emissions across multiple inference call estimates.
 * When `callId` is present on estimates, duplicate `callId`s are counted only once.
 */
export function aggregateEmissions(
  estimates: readonly EmissionsEstimateResult[],
): SessionAggregateResult {
  const seenCallIds = new Set<string>()
  const deduplicatedCallIds: string[] = []

  let callCount = 0
  let inputTokens = 0
  let outputTokens = 0
  let totalTokens = 0
  let estimatedWh = 0
  let estimatedKgCO2e = 0
  let estimatedGramsCO2e = 0

  for (const estimate of estimates) {
    if (estimate.callId !== undefined) {
      if (seenCallIds.has(estimate.callId)) {
        continue
      }
      seenCallIds.add(estimate.callId)
      deduplicatedCallIds.push(estimate.callId)
    }

    callCount += 1
    inputTokens += estimate.tokens.input
    outputTokens += estimate.tokens.output
    totalTokens += estimate.tokens.total
    estimatedWh += estimate.energy.estimatedWh
    estimatedKgCO2e += estimate.emissions.estimatedKgCO2e
    estimatedGramsCO2e += estimate.emissions.estimatedGramsCO2e
  }

  return {
    callCount,
    deduplicatedCallIds,
    tokens: {
      input: inputTokens,
      output: outputTokens,
      total: totalTokens,
    },
    energy: {
      estimatedWh,
    },
    emissions: {
      estimatedKgCO2e,
      estimatedGramsCO2e,
    },
  }
}
