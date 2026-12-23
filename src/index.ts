export * from "./types.js"
export * from "./provenance.js"
export * from "./model-lookup.js"
export * from "./family-fallback.js"
export * from "./carbon-intensity.js"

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
 * Placeholder calculation using a simple energy x grid-intensity factor.
 * Replace with the real AI emissions model once factors are defined.
 */
export function calculateEmissions(input: EmissionsInput): EmissionsResult {
  return {
    kgCo2e: (input.energyKwh * input.gridIntensityGramsPerKwh) / 1000,
  }
}
