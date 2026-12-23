import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { calculateEmissions } from "../src/index.js"

describe("calculateEmissions", () => {
  it("converts energy and grid intensity into kg CO2e", () => {
    assert.deepEqual(
      calculateEmissions({ energyKwh: 2, gridIntensityGramsPerKwh: 250 }),
      { kgCo2e: 0.5 },
    )
  })
})
