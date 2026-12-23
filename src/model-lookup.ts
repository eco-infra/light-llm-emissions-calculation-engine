import { resolveFamilyFallback } from "./family-fallback.js"
import { getModelFamilyRegistry, getModelRegistry } from "./provenance.js"
import type {
  ModelFactorEntry,
  ModelFamily,
  ModelFamilyRegistryData,
  ModelRegistryData,
  ResolvedModelProfile,
} from "./types.js"

/**
 * Normalises a model identifier for alias and case-insensitive matching.
 * Preserves "/" provider separators while collapsing whitespace and underscores to "-".
 */
export function normalizeModelId(modelId: string): string {
  return modelId
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
}

export interface ModelLookupMatch {
  entry: ModelFactorEntry
  matchType: "exact" | "alias"
}

/**
 * Looks up a model in the model registry by exact canonical ID, alias, or normalised ID.
 * Returns null if no matching model entry exists.
 */
export function lookupModel(
  modelId: string,
  registry: ModelRegistryData = getModelRegistry(),
): ModelLookupMatch | null {
  const trimmed = modelId.trim()
  if (trimmed.length === 0) {
    return null
  }

  const exact = registry.models[trimmed]
  if (exact) {
    return { entry: exact, matchType: "exact" }
  }

  const directAliasTarget = registry.aliases[trimmed]
  if (directAliasTarget && registry.models[directAliasTarget]) {
    return { entry: registry.models[directAliasTarget], matchType: "alias" }
  }

  const normalized = normalizeModelId(trimmed)

  for (const [aliasKey, canonicalId] of Object.entries(registry.aliases)) {
    if (normalizeModelId(aliasKey) === normalized && registry.models[canonicalId]) {
      return { entry: registry.models[canonicalId], matchType: "alias" }
    }
  }

  for (const [canonicalId, entry] of Object.entries(registry.models)) {
    if (normalizeModelId(canonicalId) === normalized) {
      return { entry, matchType: "alias" }
    }
  }

  return null
}

export interface ResolveModelProfileOptions {
  familyHint?: Exclude<ModelFamily, "unknown">
  modelRegistry?: ModelRegistryData
  familyRegistry?: ModelFamilyRegistryData
}

/**
 * Resolves a model identifier to energy factors and provenance using the 4-tier priority:
 * 1. Exact model match
 * 2. Known model alias / normalised match
 * 3. Model-family fallback (when familyHint is provided)
 * 4. Generic unknown-model fallback
 */
export function resolveModelProfile(
  modelId: string,
  options: ResolveModelProfileOptions = {},
): ResolvedModelProfile {
  const modelRegistry = options.modelRegistry ?? getModelRegistry()
  const familyRegistry = options.familyRegistry ?? getModelFamilyRegistry()

  const match = lookupModel(modelId, modelRegistry)
  if (match) {
    const { entry, matchType } = match
    return {
      requestedModel: modelId,
      canonicalModelId: entry.modelId,
      provider: entry.provider,
      family: entry.family,
      matchType,
      confidence: entry.confidence,
      evidenceType: entry.evidenceType,
      energyBoundary: entry.energyBoundary,
      energyFactors: entry.energyFactors,
      source: entry.source,
    }
  }

  return resolveFamilyFallback(modelId, options.familyHint, familyRegistry)
}
