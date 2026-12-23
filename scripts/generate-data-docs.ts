import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import type {
  CarbonIntensityRegistryData,
  ModelFamily,
  ModelFamilyRegistryData,
  ModelRegistryData,
} from "../src/types.js"

const ROOT_DIR = resolve(import.meta.dirname, "..")
const DATA_DIR = resolve(ROOT_DIR, "data")
const OUTPUT_PATH = resolve(ROOT_DIR, "DATA.md")

function readJson<T>(filename: string): T {
  const raw = readFileSync(resolve(DATA_DIR, filename), "utf8")
  return JSON.parse(raw) as T
}

function escapeCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "—"
  }
  return String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ")
}

function formatTable(headers: string[], rows: string[][]): string {
  const headerLine = `| ${headers.join(" | ")} |`
  const separatorLine = `| ${headers.map(() => "---").join(" | ")} |`
  const bodyLines = rows.map((row) => `| ${row.join(" | ")} |`)
  return [headerLine, separatorLine, ...bodyLines].join("\n")
}

export function generateDataMarkdown(): string {
  const modelsRegistry = readJson<ModelRegistryData>("models.json")
  const familiesRegistry = readJson<ModelFamilyRegistryData>("model-families.json")
  const intensityRegistry = readJson<CarbonIntensityRegistryData>("carbon-intensity.json")

  const sortedModels = Object.values(modelsRegistry.models).sort((a, b) =>
    a.modelId.localeCompare(b.modelId),
  )
  const sortedAliases = Object.entries(modelsRegistry.aliases).sort(([a], [b]) =>
    a.localeCompare(b),
  )

  const familyOrder: ModelFamily[] = ["small", "mid", "frontier", "unknown"]
  const orderedFamilies = familyOrder
    .map((key) => familiesRegistry.families[key])
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))

  const sortedRegions = Object.values(intensityRegistry.regions).sort((a, b) => {
    if (a.region === "world-average") return -1
    if (b.region === "world-average") return 1
    return a.region.localeCompare(b.region)
  })

  const modelRows = sortedModels.map((m) => [
    `\`${escapeCell(m.modelId)}\``,
    escapeCell(m.provider),
    escapeCell(m.family),
    escapeCell(m.energyFactors.inputWhPer1000Tokens),
    escapeCell(m.energyFactors.outputWhPer1000Tokens),
    escapeCell(m.energyBoundary),
    escapeCell(m.evidenceType),
    escapeCell(m.confidence),
    `[${escapeCell(m.source.name)}](${m.source.url})`,
    escapeCell(m.source.license),
    escapeCell(m.notes),
  ])

  const aliasRows = sortedAliases.map(([alias, canonical]) => [
    `\`${escapeCell(alias)}\``,
    `\`${escapeCell(canonical)}\``,
  ])

  const familyRows = orderedFamilies.map((f) => [
    `\`${escapeCell(f.family)}\``,
    escapeCell(f.energyFactors.inputWhPer1000Tokens),
    escapeCell(f.energyFactors.outputWhPer1000Tokens),
    escapeCell(f.energyBoundary),
    escapeCell(f.evidenceType),
    escapeCell(f.confidence),
    `[${escapeCell(f.source.name)}](${f.source.url})`,
    escapeCell(f.source.license),
    escapeCell(f.notes),
  ])

  const regionRows = sortedRegions.map((r) => [
    `\`${escapeCell(r.region)}\``,
    escapeCell(r.kgCO2ePerKWh),
    escapeCell(r.methodology),
    escapeCell(r.year),
    escapeCell(r.source),
    escapeCell(r.notes),
  ])

  const sections: string[] = [
    "<!-- AUTO-GENERATED FILE. Do not edit directly; run `npm run docs:data` after updating `data/*.json`. -->",
    "",
    "# Emissions Factor Data Registry",
    "",
    "Human-readable reference generated from `data/models.json`, `data/model-families.json`, and `data/carbon-intensity.json`.",
    "",
    "To regenerate this file after editing any JSON registry:",
    "",
    "```bash",
    "npm run docs:data",
    "```",
    "",
    `## 1. Model Energy Factors (\`data/models.json\` — v${modelsRegistry.version})`,
    "",
    `Total canonical models: **${sortedModels.length}**`,
    "",
    formatTable(
      [
        "Model ID",
        "Provider",
        "Family",
        "Input (Wh / 1k)",
        "Output (Wh / 1k)",
        "Boundary",
        "Evidence",
        "Confidence",
        "Source",
        "License",
        "Notes",
      ],
      modelRows,
    ),
    "",
    "### Model Aliases",
    "",
    `Total aliases: **${sortedAliases.length}**`,
    "",
    formatTable(["Alias", "Canonical Model ID"], aliasRows),
    "",
    `## 2. Model Family Fallbacks (\`data/model-families.json\` — v${familiesRegistry.version})`,
    "",
    formatTable(
      [
        "Family",
        "Input (Wh / 1k)",
        "Output (Wh / 1k)",
        "Boundary",
        "Evidence",
        "Confidence",
        "Source",
        "License",
        "Notes",
      ],
      familyRows,
    ),
    "",
    `## 3. Electricity Carbon Intensity (\`data/carbon-intensity.json\` — v${intensityRegistry.version})`,
    "",
    formatTable(
      ["Region", "kgCO₂e / kWh", "Methodology", "Year", "Source", "Notes"],
      regionRows,
    ),
    "",
  ]

  return sections.join("\n")
}

function main(): void {
  const isCheck = process.argv.includes("--check")
  const generated = generateDataMarkdown()

  if (isCheck) {
    let existing = ""
    try {
      existing = readFileSync(OUTPUT_PATH, "utf8")
    } catch {
      console.error("DATA.md does not exist. Run `npm run docs:data` to generate it.")
      process.exit(1)
    }

    if (existing !== generated) {
      console.error("DATA.md is out of date with data/*.json. Run `npm run docs:data` to update it.")
      process.exit(1)
    }

    console.log("DATA.md is up to date.")
    return
  }

  writeFileSync(OUTPUT_PATH, generated, "utf8")
  console.log("Updated DATA.md from data/*.json.")
}

main()
