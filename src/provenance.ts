import { readFileSync } from "node:fs"
import type {
  CarbonIntensityEntry,
  CarbonIntensityRegistryData,
  EnergyBoundary,
  FactorSourceMetadata,
  ModelFactorEntry,
  ModelFamilyEntry,
  ModelFamilyRegistryData,
  ModelRegistryData,
} from "./types.js"

const VALID_BOUNDARIES = new Set<EnergyBoundary>(["accelerator", "server", "facility"])

let cachedModels: ModelRegistryData | null = null
let cachedFamilies: ModelFamilyRegistryData | null = null
let cachedCarbonIntensity: CarbonIntensityRegistryData | null = null

function loadJsonFile<T>(relativePath: string): T {
  const fileUrl = new URL(relativePath, import.meta.url)
  const raw = readFileSync(fileUrl, "utf8")
  return JSON.parse(raw) as T
}

export function getModelRegistry(): ModelRegistryData {
  if (!cachedModels) {
    cachedModels = loadJsonFile<ModelRegistryData>("../data/models.json")
  }
  return cachedModels
}

export function getModelFamilyRegistry(): ModelFamilyRegistryData {
  if (!cachedFamilies) {
    cachedFamilies = loadJsonFile<ModelFamilyRegistryData>("../data/model-families.json")
  }
  return cachedFamilies
}

export function getCarbonIntensityRegistry(): CarbonIntensityRegistryData {
  if (!cachedCarbonIntensity) {
    cachedCarbonIntensity = loadJsonFile<CarbonIntensityRegistryData>("../data/carbon-intensity.json")
  }
  return cachedCarbonIntensity
}

/**
 * Validates required provenance metadata on a factor source.
 * Returns a list of validation error messages (empty when valid).
 */
export function validateFactorSource(source: FactorSourceMetadata, label: string): string[] {
  const errors: string[] = []
  if (!source || typeof source !== "object") {
    return [`${label}: missing source metadata`]
  }
  if (typeof source.name !== "string" || source.name.trim().length === 0) {
    errors.push(`${label}: source.name must be a non-empty string`)
  }
  if (typeof source.url !== "string" || source.url.trim().length === 0) {
    errors.push(`${label}: source.url must be a non-empty string`)
  }
  if (typeof source.factorVersion !== "string" || source.factorVersion.trim().length === 0) {
    errors.push(`${label}: source.factorVersion must be a non-empty string`)
  }
  if (typeof source.license !== "string" || source.license.trim().length === 0) {
    errors.push(`${label}: source.license must be a non-empty string`)
  }
  return errors
}

/**
 * Validates a model or model-family factor entry for completeness and provenance.
 */
export function validateFactorEntry(
  entry: ModelFactorEntry | ModelFamilyEntry,
  label: string,
): string[] {
  const errors: string[] = []
  if (!VALID_BOUNDARIES.has(entry.energyBoundary)) {
    errors.push(`${label}: invalid energyBoundary "${String(entry.energyBoundary)}"`)
  }
  const { inputWhPer1000Tokens, outputWhPer1000Tokens } = entry.energyFactors
  if (typeof inputWhPer1000Tokens !== "number" || !Number.isFinite(inputWhPer1000Tokens) || inputWhPer1000Tokens < 0) {
    errors.push(`${label}: inputWhPer1000Tokens must be a non-negative finite number`)
  }
  if (typeof outputWhPer1000Tokens !== "number" || !Number.isFinite(outputWhPer1000Tokens) || outputWhPer1000Tokens < 0) {
    errors.push(`${label}: outputWhPer1000Tokens must be a non-negative finite number`)
  }
  errors.push(...validateFactorSource(entry.source, label))
  return errors
}

/**
 * Validates a carbon-intensity registry entry.
 */
export function validateCarbonIntensityEntry(entry: CarbonIntensityEntry, label: string): string[] {
  const errors: string[] = []
  if (typeof entry.kgCO2ePerKWh !== "number" || !Number.isFinite(entry.kgCO2ePerKWh) || entry.kgCO2ePerKWh < 0) {
    errors.push(`${label}: kgCO2ePerKWh must be a non-negative finite number`)
  }
  if (typeof entry.source !== "string" || entry.source.trim().length === 0) {
    errors.push(`${label}: source must be a non-empty string`)
  }
  if (entry.methodology !== "location-based" && entry.methodology !== "market-based") {
    errors.push(`${label}: invalid methodology "${String(entry.methodology)}"`)
  }
  return errors
}
