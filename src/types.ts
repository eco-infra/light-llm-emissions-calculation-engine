export type ModelFamily = "small" | "mid" | "frontier" | "unknown"

export type EvidenceType = "measured" | "estimated" | "proxy"

export type ConfidenceLevel = "very-low" | "low" | "medium" | "high"

export type EnergyBoundary = "accelerator" | "server" | "facility"

export type MatchType = "exact" | "alias" | "family" | "unknown"

export type CarbonIntensityMethodology = "location-based" | "market-based"

export interface UncertaintyWhRange {
  lowerWhPer1000Tokens: number
  centralWhPer1000Tokens: number
  upperWhPer1000Tokens: number
}

export interface EnergyFactors {
  /** Estimated energy consumed per 1,000 input tokens in Watt-hours. */
  inputWhPer1000Tokens: number
  /** Estimated energy consumed per 1,000 output tokens in Watt-hours. */
  outputWhPer1000Tokens: number
  /** Optional source-provided uncertainty ranges (never fabricated when absent). */
  uncertainty?: {
    input: UncertaintyWhRange
    output: UncertaintyWhRange
  }
}

export interface ConfidenceBounds {
  lower: number
  central: number
  upper: number
}

export interface FactorSourceMetadata {
  /** Human-readable name of the publication or dataset. */
  name: string
  /** Canonical URL of the original source. */
  url: string
  /** ISO date string (YYYY-MM-DD) when the source was published, or null if unknown. */
  publishedDate: string | null
  /** ISO date string (YYYY-MM-DD) when the data was retrieved. */
  accessedDate: string | null
  /** Dataset or factor version identifier. */
  factorVersion: string
  /** Data reuse license (e.g. "CC-BY-4.0", "MIT", "ISC"). */
  license: string
}

export interface ModelFactorEntry {
  modelId: string
  provider: string
  family: ModelFamily
  energyFactors: EnergyFactors
  evidenceType: EvidenceType
  confidence: ConfidenceLevel
  source: FactorSourceMetadata
  energyBoundary: EnergyBoundary
  notes?: string
}

export interface ModelRegistryData {
  version: string
  models: Record<string, ModelFactorEntry>
  aliases: Record<string, string>
}

export interface ModelFamilyEntry {
  family: ModelFamily
  energyFactors: EnergyFactors
  evidenceType: EvidenceType
  confidence: ConfidenceLevel
  source: FactorSourceMetadata
  energyBoundary: EnergyBoundary
  /** Number of verified models used to derive this family's median factor. */
  sampleSize?: number
  /** Canonical model IDs included in the derivation sample. */
  membership?: string[]
  /** ISO date (YYYY-MM-DD) when the family median was derived. */
  derivationDate?: string
  notes?: string
}

export interface ModelFamilyRegistryData {
  version: string
  families: Record<ModelFamily, ModelFamilyEntry>
}

export interface CarbonIntensityEntry {
  region: string
  kgCO2ePerKWh: number
  source: string
  year: number | null
  methodology: CarbonIntensityMethodology
  notes?: string
}

export interface CarbonIntensityRegistryData {
  version: string
  regions: Record<string, CarbonIntensityEntry>
}

export interface ResolvedModelProfile {
  requestedModel: string
  canonicalModelId: string | null
  provider: string | null
  family: ModelFamily
  matchType: MatchType
  confidence: ConfidenceLevel
  evidenceType: EvidenceType
  energyBoundary: EnergyBoundary
  energyFactors: EnergyFactors
  source: FactorSourceMetadata
}

export interface EmissionsEstimateInput {
  /** Model identifier (canonical, alias, or provider-specific). */
  model: string
  /**
   * Number of active input (prefill) tokens. Must be a non-negative finite integer.
   * Cached input tokens must be excluded by the caller/adapter before calling `estimateEmissions`.
   */
  inputTokens: number
  /**
   * Number of output (decode) tokens. Must be a non-negative finite integer.
   * Reasoning/thinking tokens must be merged into `outputTokens` by the caller; do not double-count.
   */
  outputTokens: number
  /** Optional ISO 3166-1 alpha-2 or registry grid region key (defaults to "world-average"). */
  region?: string
  /** Optional unique inference call identifier for deduplication during aggregation. */
  callId?: string
  /** Optional model family hint when the model is not in the registry. */
  familyHint?: Exclude<ModelFamily, "unknown">
}

export interface EmissionsEstimateResult {
  model: string
  callId?: string
  tokens: {
    input: number
    output: number
    total: number
  }
  energy: {
    estimatedWh: number
  }
  emissions: {
    estimatedKgCO2e: number
    estimatedGramsCO2e: number
  }
  /** Present only when the underlying factor source provides uncertainty bounds. */
  confidenceInterval?: {
    energyWh: ConfidenceBounds
    emissionsKgCO2e: ConfidenceBounds
    emissionsGramsCO2e: ConfidenceBounds
  }
  carbonIntensity: {
    region: string
    kgCO2ePerKWh: number
    methodology: CarbonIntensityMethodology
    source: string
    fallbackUsed: boolean
  }
  modelResolution: {
    canonicalModelId: string | null
    family: ModelFamily
    matchType: MatchType
    confidence: ConfidenceLevel
    energyBoundary: EnergyBoundary
  }
  methodology: {
    type: "estimated-token-energy"
    boundary: "operational-inference"
  }
  provenance: {
    factorSource: string
    factorSourceUrl: string
    factorVersion: string
    registryVersion: string
    uncertaintyStatus: "provided" | "no_uncertainty_provided"
  }
}

export interface SessionAggregateResult {
  callCount: number
  deduplication: {
    duplicatesSkipped: number
    missingCallIdSkipped: number
    callIdsProcessed: string[]
  }
  warnings: string[]
  tokens: {
    input: number
    output: number
    total: number
  }
  energy: {
    estimatedWh: number
  }
  emissions: {
    estimatedKgCO2e: number
    estimatedGramsCO2e: number
  }
  confidenceInterval?: {
    energyWh: ConfidenceBounds
    emissionsKgCO2e: ConfidenceBounds
    emissionsGramsCO2e: ConfidenceBounds
  }
  modelResolution: {
    confidence: ConfidenceLevel | null
    energyBoundary: EnergyBoundary | null
  }
  provenance: {
    sources: string[]
    boundaries: EnergyBoundary[]
    confidenceMixed: boolean
    notes?: string
  }
}

function assertNonNegativeInteger(value: unknown, fieldName: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new RangeError(`${fieldName} must be a non-negative finite integer`)
  }
}

/**
 * Validates runtime input for emissions estimation.
 * Throws TypeError or RangeError with a descriptive message on invalid input.
 */
export function validateEstimateInput(input: EmissionsEstimateInput): void {
  if (typeof input !== "object" || input === null) {
    throw new TypeError("input must be a non-null object")
  }
  if (typeof input.model !== "string" || input.model.trim().length === 0) {
    throw new TypeError("model must be a non-empty string")
  }
  assertNonNegativeInteger(input.inputTokens, "inputTokens")
  assertNonNegativeInteger(input.outputTokens, "outputTokens")

  if (input.region !== undefined && (typeof input.region !== "string" || input.region.trim().length === 0)) {
    throw new TypeError("region must be a non-empty string when provided")
  }
  if (input.callId !== undefined && (typeof input.callId !== "string" || input.callId.trim().length === 0)) {
    throw new TypeError("callId must be a non-empty string when provided")
  }
}
