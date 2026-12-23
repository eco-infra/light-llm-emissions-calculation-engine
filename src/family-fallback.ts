import { getModelFamilyRegistry } from "./provenance.js"
import type { ModelFamily, ModelFamilyRegistryData, ResolvedModelProfile } from "./types.js"

/**
 * Resolves a model-family or generic unknown fallback profile from the family registry.
 */
export function resolveFamilyFallback(
  modelId: string,
  familyHint?: Exclude<ModelFamily, "unknown">,
  familyRegistry: ModelFamilyRegistryData = getModelFamilyRegistry(),
): ResolvedModelProfile {
  if (familyHint) {
    const familyEntry = familyRegistry.families[familyHint]
    if (familyEntry) {
      return {
        requestedModel: modelId,
        canonicalModelId: null,
        provider: null,
        family: familyEntry.family,
        matchType: "family",
        confidence: familyEntry.confidence,
        evidenceType: familyEntry.evidenceType,
        energyBoundary: familyEntry.energyBoundary,
        energyFactors: familyEntry.energyFactors,
        source: familyEntry.source,
      }
    }
  }

  const unknownEntry = familyRegistry.families.unknown
  if (!unknownEntry) {
    throw new Error(
      `Cannot resolve fallback for model "${modelId}": no "unknown" fallback entry is populated in data/model-families.json`,
    )
  }

  return {
    requestedModel: modelId,
    canonicalModelId: null,
    provider: null,
    family: "unknown",
    matchType: "unknown",
    confidence: unknownEntry.confidence,
    evidenceType: unknownEntry.evidenceType,
    energyBoundary: unknownEntry.energyBoundary,
    energyFactors: unknownEntry.energyFactors,
    source: unknownEntry.source,
  }
}
