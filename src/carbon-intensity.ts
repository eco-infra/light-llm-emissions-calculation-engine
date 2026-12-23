import { getCarbonIntensityRegistry } from "./provenance.js"
import type { CarbonIntensityEntry, CarbonIntensityRegistryData } from "./types.js"

export interface CarbonIntensityLookupResult extends CarbonIntensityEntry {
  fallbackUsed: boolean
}

const DEFAULT_REGION = "world-average"

/**
 * Looks up electricity carbon intensity (kgCO2e/kWh) for a geographical region.
 * Falls back to "world-average" when region is omitted or not found in the registry.
 */
export function getCarbonIntensity(
  region?: string,
  registry: CarbonIntensityRegistryData = getCarbonIntensityRegistry(),
): CarbonIntensityLookupResult {
  const trimmed = region?.trim()

  if (trimmed && trimmed.length > 0) {
    const exact = registry.regions[trimmed]
    if (exact) {
      return { ...exact, fallbackUsed: false }
    }

    const lowered = trimmed.toLowerCase()
    for (const [key, entry] of Object.entries(registry.regions)) {
      if (key.toLowerCase() === lowered) {
        return { ...entry, fallbackUsed: false }
      }
    }
  }

  const fallback = registry.regions[DEFAULT_REGION]
  if (!fallback) {
    throw new Error(`Missing "${DEFAULT_REGION}" entry in data/carbon-intensity.json`)
  }

  return {
    ...fallback,
    fallbackUsed: Boolean(trimmed && trimmed.length > 0 && trimmed.toLowerCase() !== DEFAULT_REGION),
  }
}
