export * from "./types.js"
export * from "./provenance.js"
export * from "./model-lookup.js"
export * from "./family-fallback.js"
export * from "./carbon-intensity.js"
export * from "./calculator.js"

export interface EmissionsInput {
  /** Energy consumed in kilowatt-hours. */
  energyKwh: number
  /** Grid carbon intensity in grams of CO2e per kWh. */
  gridIntensityGramsPerKwh: number
}

export interface EmissionsResult {
  /** Estimated emissions in kilograms of CO2e. */
  kgCo2e: number
}

/**
 * @deprecated Use `estimateEmissions` for token-based LLM inference estimation.
 * @replacedBy estimateEmissions
 * Low-level energy x grid-intensity helper retained for v0.1.0 migration compatibility.
 */
export function calculateEmissions(input: EmissionsInput): EmissionsResult {
  return {
    kgCo2e: (input.energyKwh * input.gridIntensityGramsPerKwh) / 1000,
  }
}
