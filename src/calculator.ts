import { getCarbonIntensity } from "./carbon-intensity.js"
import { resolveModelProfile } from "./model-lookup.js"
import { getModelRegistry } from "./provenance.js"
import type {
  CarbonIntensityRegistryData,
  ConfidenceBounds,
  ConfidenceLevel,
  EmissionsEstimateInput,
  EmissionsEstimateResult,
  EnergyBoundary,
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

const CONFIDENCE_RANK: Record<ConfidenceLevel, number> = {
  "very-low": 0,
  low: 1,
  medium: 2,
  high: 3,
}

const BOUNDARY_SPECIFICITY_RANK: Record<EnergyBoundary, number> = {
  accelerator: 0,
  server: 1,
  facility: 2,
}

function addBounds(target: ConfidenceBounds, addition: ConfidenceBounds): void {
  target.lower += addition.lower
  target.central += addition.central
  target.upper += addition.upper
}

/**
 * Estimates operational LLM inference energy (Wh) and emissions (kg/g CO2e)
 * from active input and output token counts.
 *
 * Contract:
 * - Cached input tokens must be excluded by the caller before calling `estimateEmissions`.
 * - Reasoning/thinking tokens must be merged into `outputTokens` by the caller (never double-counted).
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

  const uncertainty = profile.energyFactors.uncertainty
  const confidenceInterval = uncertainty
    ? (() => {
        const lowerWh =
          (input.inputTokens / 1000) * uncertainty.input.lowerWhPer1000Tokens +
          (input.outputTokens / 1000) * uncertainty.output.lowerWhPer1000Tokens
        const centralWh =
          (input.inputTokens / 1000) * uncertainty.input.centralWhPer1000Tokens +
          (input.outputTokens / 1000) * uncertainty.output.centralWhPer1000Tokens
        const upperWh =
          (input.inputTokens / 1000) * uncertainty.input.upperWhPer1000Tokens +
          (input.outputTokens / 1000) * uncertainty.output.upperWhPer1000Tokens

        return {
          energyWh: { lower: lowerWh, central: centralWh, upper: upperWh },
          emissionsKgCO2e: {
            lower: (lowerWh / 1000) * intensity.kgCO2ePerKWh,
            central: (centralWh / 1000) * intensity.kgCO2ePerKWh,
            upper: (upperWh / 1000) * intensity.kgCO2ePerKWh,
          },
          emissionsGramsCO2e: {
            lower: lowerWh * intensity.kgCO2ePerKWh,
            central: centralWh * intensity.kgCO2ePerKWh,
            upper: upperWh * intensity.kgCO2ePerKWh,
          },
        }
      })()
    : undefined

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
    ...(confidenceInterval ? { confidenceInterval } : {}),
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
      uncertaintyStatus: uncertainty ? "provided" : "no_uncertainty_provided",
    },
  }
}

/**
 * Aggregates emissions across multiple inference call estimates.
 * - Deduplicates by `callId`; estimates missing `callId` are skipped with a warning.
 * - Summarises mixed confidence conservatively (minimum confidence) and mixed
 *   energy boundaries by most-specific boundary (`accelerator > server > facility`).
 * - Aggregates `confidenceInterval` via linear sum of bounds when all included calls provide it.
 */
export function aggregateEmissions(
  estimates: readonly EmissionsEstimateResult[],
): SessionAggregateResult {
  const seenCallIds = new Set<string>()
  const callIdsProcessed: string[] = []
  const warnings: string[] = []
  const sources = new Set<string>()
  const boundaries = new Set<EnergyBoundary>()
  const confidences = new Set<ConfidenceLevel>()

  let callCount = 0
  let duplicatesSkipped = 0
  let missingCallIdSkipped = 0
  let inputTokens = 0
  let outputTokens = 0
  let totalTokens = 0
  let estimatedWh = 0
  let estimatedKgCO2e = 0
  let estimatedGramsCO2e = 0

  let minConfidence: ConfidenceLevel | null = null
  let mostSpecificBoundary: EnergyBoundary | null = null

  let allHaveConfidenceInterval = true
  const energyBounds: ConfidenceBounds = { lower: 0, central: 0, upper: 0 }
  const kgBounds: ConfidenceBounds = { lower: 0, central: 0, upper: 0 }
  const gBounds: ConfidenceBounds = { lower: 0, central: 0, upper: 0 }

  for (const estimate of estimates) {
    if (estimate.callId === undefined || estimate.callId.trim().length === 0) {
      missingCallIdSkipped += 1
      warnings.push(
        `Skipped estimate for model "${estimate.model}" because callId is missing (potential duplicate).`,
      )
      continue
    }

    if (seenCallIds.has(estimate.callId)) {
      duplicatesSkipped += 1
      continue
    }

    seenCallIds.add(estimate.callId)
    callIdsProcessed.push(estimate.callId)

    callCount += 1
    inputTokens += estimate.tokens.input
    outputTokens += estimate.tokens.output
    totalTokens += estimate.tokens.total
    estimatedWh += estimate.energy.estimatedWh
    estimatedKgCO2e += estimate.emissions.estimatedKgCO2e
    estimatedGramsCO2e += estimate.emissions.estimatedGramsCO2e

    sources.add(estimate.provenance.factorSource)
    boundaries.add(estimate.modelResolution.energyBoundary)
    confidences.add(estimate.modelResolution.confidence)

    if (
      minConfidence === null ||
      CONFIDENCE_RANK[estimate.modelResolution.confidence] < CONFIDENCE_RANK[minConfidence]
    ) {
      minConfidence = estimate.modelResolution.confidence
    }

    if (
      mostSpecificBoundary === null ||
      BOUNDARY_SPECIFICITY_RANK[estimate.modelResolution.energyBoundary] <
        BOUNDARY_SPECIFICITY_RANK[mostSpecificBoundary]
    ) {
      mostSpecificBoundary = estimate.modelResolution.energyBoundary
    }

    if (estimate.confidenceInterval && allHaveConfidenceInterval) {
      addBounds(energyBounds, estimate.confidenceInterval.energyWh)
      addBounds(kgBounds, estimate.confidenceInterval.emissionsKgCO2e)
      addBounds(gBounds, estimate.confidenceInterval.emissionsGramsCO2e)
    } else {
      allHaveConfidenceInterval = false
    }
  }

  const confidenceMixed = confidences.size > 1

  return {
    callCount,
    deduplication: {
      duplicatesSkipped,
      missingCallIdSkipped,
      callIdsProcessed,
    },
    warnings,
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
    ...(callCount > 0 && allHaveConfidenceInterval
      ? {
          confidenceInterval: {
            energyWh: energyBounds,
            emissionsKgCO2e: kgBounds,
            emissionsGramsCO2e: gBounds,
          },
        }
      : {}),
    modelResolution: {
      confidence: minConfidence,
      energyBoundary: mostSpecificBoundary,
    },
    provenance: {
      sources: [...sources],
      boundaries: [...boundaries],
      confidenceMixed,
      ...(confidenceMixed
        ? {
            notes: `Mixed confidence levels (${[...confidences].join(", ")}); aggregate confidence set to minimum (${minConfidence}).`,
          }
        : {}),
    },
  }
}
