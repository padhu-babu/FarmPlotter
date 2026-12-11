export type SoilCalculationMode = "new_fill" | "refresh";
export type SoilBlendPreset = "standard" | "mels_mix" | "premium";
export type SoilTexture = "sandy" | "loam" | "clay" | "field_row";

export interface AgronomicWarning {
  level: "warning" | "info";
  message: string;
}

export interface SoilMixInput {
  width_m: number;
  height_m: number;
  depth_cm?: number;
  mode?: SoilCalculationMode;
  blendPreset?: SoilBlendPreset;
  mulchDepth_cm?: number;
  isClaySoil?: boolean;
  compostEc_dSm?: number;
}

export interface SoilBlendBreakdown {
  label: string;
  topsoilPct: number;
  compostPct: number;
  aerationPct: number;
}

export const SOIL_BLENDS: Record<SoilBlendPreset, SoilBlendBreakdown> = {
  standard: {
    label: "Standard Raised Bed (60/30/10)",
    topsoilPct: 60,
    compostPct: 30,
    aerationPct: 10,
  },
  mels_mix: {
    label: "Mel's Mix (33/33/34)",
    topsoilPct: 33,
    compostPct: 33,
    aerationPct: 34,
  },
  premium: {
    label: "Premium Loam Rich (40/40/20)",
    topsoilPct: 40,
    compostPct: 40,
    aerationPct: 20,
  },
};

export interface SoilMixResult {
  areaSqM: number;
  rawVolume_L: number;
  adjustedVolume_L: number;
  volume_m3: number;
  bags40L: number;
  estimatedWeight_kg: number;
  topsoil_L: number;
  compost_L: number;
  aeration_L: number;
  mulchVolume_L: number;
  mulchVolume_m3: number;
  mulchBags50L: number;
  purchaseGuidance: string;
  warnings: AgronomicWarning[];
}

export function calculateSoilAndMulch(input: SoilMixInput): SoilMixResult {
  const widthCm = Math.max(1, input.width_m * 100);
  const heightCm = Math.max(1, input.height_m * 100);
  const depthCm = Math.max(1, input.depth_cm ?? 30);
  const mode = input.mode ?? "new_fill";
  const blend = SOIL_BLENDS[input.blendPreset ?? "standard"];
  const mulchDepthCm = Math.max(0, input.mulchDepth_cm ?? 8);
  const isClaySoil = input.isClaySoil ?? false;
  const compostEc = input.compostEc_dSm ?? 0;

  const areaSqM = (widthCm * heightCm) / 10000;
  const rawVolume_L = (widthCm * heightCm * depthCm) / 1000;
  const settlingMultiplier = mode === "new_fill" ? 1.1 : 1.0;
  const adjustedVolume_L = rawVolume_L * settlingMultiplier;
  const volume_m3 = adjustedVolume_L / 1000;
  const bags40L = Math.ceil(adjustedVolume_L / 40);
  const estimatedWeight_kg = adjustedVolume_L * 0.85;

  const topsoil_L = (adjustedVolume_L * blend.topsoilPct) / 100;
  const compost_L = (adjustedVolume_L * blend.compostPct) / 100;
  const aeration_L = (adjustedVolume_L * blend.aerationPct) / 100;

  const mulchVolume_L = (widthCm * heightCm * mulchDepthCm) / 1000;
  const mulchVolume_m3 = mulchVolume_L / 1000;
  const mulchBags50L = mulchVolume_L > 0 ? Math.ceil(mulchVolume_L / 50) : 0;

  let purchaseGuidance = "Car-portable (<200 L)";
  if (adjustedVolume_L >= 800) {
    purchaseGuidance = "Bulk delivery recommended (≥800 L / ≥0.8 m³)";
  } else if (adjustedVolume_L >= 200) {
    purchaseGuidance = "Standard bagged purchase (200–800 L)";
  }

  const warnings: AgronomicWarning[] = [];
  if (mode === "new_fill") {
    if (depthCm < 20) {
      warnings.push({
        level: "warning",
        message:
          "Root-depth warning: depth <20 cm may stunt crops. Use 15–25 cm for greens/herbs/strawberries, ≥30 cm for general veggies, or 35–45 cm for taproots.",
      });
    } else if (depthCm < 30) {
      warnings.push({
        level: "info",
        message:
          "Shallow bed (20–29 cm): suitable for greens, herbs, and strawberries; use ≥30 cm for general vegetables or 35–45 cm for taproots (carrots, parsnips).",
      });
    } else if (depthCm > 60) {
      warnings.push({
        level: "info",
        message:
          "Deep bed (>60 cm): consider Hügelkultur base layering (logs/branches below soil) to reduce fill volume and cost.",
      });
    }
  } else {
    warnings.push({
      level: "info",
      message:
        "Existing Bed Refresh: blend topsoil and compost rather than topping up purely with compost every year to avoid overly organic-heavy soil.",
    });
  }

  if (isClaySoil) {
    warnings.push({
      level: "warning",
      message:
        "Clay guardrail: never mix sand into clay soil (risks concrete-like compaction). Top with 3–4 in (8–10 cm) wood/bark chip mulch instead.",
    });
  }

  if (compostEc > 10) {
    warnings.push({
      level: "warning",
      message: `High salinity guardrail: compost EC (${compostEc.toFixed(1)} dS/m) exceeds 10 dS/m—leach or dilute before seeding/transplanting.`,
    });
  }

  return {
    areaSqM: Number(areaSqM.toFixed(2)),
    rawVolume_L: Number(rawVolume_L.toFixed(1)),
    adjustedVolume_L: Number(adjustedVolume_L.toFixed(1)),
    volume_m3: Number(volume_m3.toFixed(2)),
    bags40L,
    estimatedWeight_kg: Math.round(estimatedWeight_kg),
    topsoil_L: Number(topsoil_L.toFixed(1)),
    compost_L: Number(compost_L.toFixed(1)),
    aeration_L: Number(aeration_L.toFixed(1)),
    mulchVolume_L: Number(mulchVolume_L.toFixed(1)),
    mulchVolume_m3: Number(mulchVolume_m3.toFixed(2)),
    mulchBags50L,
    purchaseGuidance,
    warnings,
  };
}

export interface DripTexturePreset {
  label: string;
  emitterSpacing_in: number;
  rowSpacing_in: number;
  emitterRate_gph: number;
  rationale: string;
}

export const DRIP_TEXTURE_PRESETS: Record<SoilTexture, DripTexturePreset> = {
  sandy: {
    label: "Sandy / Fast-Draining",
    emitterSpacing_in: 6,
    rowSpacing_in: 10,
    emitterRate_gph: 0.5,
    rationale: "Water drains vertically with narrow lateral wicking.",
  },
  loam: {
    label: "Loam / Raised-Bed Mix",
    emitterSpacing_in: 12,
    rowSpacing_in: 12,
    emitterRate_gph: 0.5,
    rationale: "Balanced capillary wetting across standard raised beds.",
  },
  clay: {
    label: "Clay / Heavy Soil",
    emitterSpacing_in: 12,
    rowSpacing_in: 16,
    emitterRate_gph: 0.5,
    rationale: "Wide lateral spread; 0.5 GPH avoids surface runoff.",
  },
  field_row: {
    label: "Field Row Crops",
    emitterSpacing_in: 12,
    rowSpacing_in: 36,
    emitterRate_gph: 0.24,
    rationale: "Low-flow 5/8 in drip tape allows long runs on 10–15 psi submains.",
  },
};

export interface DripIrrigationInput {
  width_m: number;
  height_m: number;
  soilTexture?: SoilTexture;
  emitterSpacing_in?: number;
  rowSpacing_in?: number;
  emitterRate_gph?: number;
  supplyFlow_gpm?: number;
  targetInches?: number;
  elevationGain_ft?: number;
  lateralAlongLongSide?: boolean;
}

export interface DripIrrigationResult {
  lateralCount: number;
  totalLateralLength_ft: number;
  emitterCount: number;
  bedFlow_gpm: number;
  designCapacity_gpm: number;
  utilizationPct: number;
  zonesNeeded: number;
  grossRate_inPerHr: number;
  netRate_inPerHr: number;
  runtimeMinutes: number;
  headLossPsi: number;
  recommendedTapeMil: string;
  warnings: AgronomicWarning[];
}

export function calculateDripIrrigation(
  input: DripIrrigationInput
): DripIrrigationResult {
  const preset = DRIP_TEXTURE_PRESETS[input.soilTexture ?? "loam"];
  const emitterSpacing_in = Math.max(1, input.emitterSpacing_in ?? preset.emitterSpacing_in);
  const rowSpacing_in = Math.max(1, input.rowSpacing_in ?? preset.rowSpacing_in);
  const emitterRate_gph = Math.max(0.05, input.emitterRate_gph ?? preset.emitterRate_gph);
  const supplyFlow_gpm = Math.max(0.1, input.supplyFlow_gpm ?? 5.0);
  const targetInches = Math.max(0.1, input.targetInches ?? 1.0);
  const elevationGain_ft = Math.max(0, input.elevationGain_ft ?? 0);
  const lateralAlongLongSide = input.lateralAlongLongSide ?? true;

  const widthIn = Math.max(1, input.width_m / 0.0254);
  const lengthIn = Math.max(1, input.height_m / 0.0254);
  const runIn = lateralAlongLongSide
    ? Math.max(widthIn, lengthIn)
    : Math.min(widthIn, lengthIn);
  const spanIn = lateralAlongLongSide
    ? Math.min(widthIn, lengthIn)
    : Math.max(widthIn, lengthIn);

  const lateralCount = Math.max(1, Math.round(spanIn / rowSpacing_in));
  const emittersPerLateral = Math.max(1, Math.round(runIn / emitterSpacing_in));
  const totalLateralLength_ft = lateralCount * (runIn / 12);
  const emitterCount = lateralCount * emittersPerLateral;

  const bedFlow_gpm = (emitterCount * emitterRate_gph) / 60;
  const areaSqFt = (widthIn * lengthIn) / 144;
  const efficiency = 0.9;
  const safetyMargin = 0.8;

  const grossRate_inPerHr = areaSqFt > 0 ? (bedFlow_gpm * 96.25) / areaSqFt : 0;
  const netRate_inPerHr = grossRate_inPerHr * efficiency;
  const runtimeMinutes = netRate_inPerHr > 0 ? (60 * targetInches) / netRate_inPerHr : 0;

  const designCapacity_gpm = supplyFlow_gpm * safetyMargin;
  const zonesNeeded =
    designCapacity_gpm > 0
      ? Math.max(1, Math.ceil(bedFlow_gpm / designCapacity_gpm - 1e-9))
      : 1;
  const utilizationPct =
    designCapacity_gpm > 0 ? (bedFlow_gpm / designCapacity_gpm) * 100 : 0;
  const headLossPsi = elevationGain_ft / 2.31;

  const warnings: AgronomicWarning[] = [];
  if (utilizationPct > 100) {
    warnings.push({
      level: "warning",
      message: `Flow (${bedFlow_gpm.toFixed(2)} GPM) exceeds safe 80% supply budget (${designCapacity_gpm.toFixed(2)} GPM). Split into ${zonesNeeded} balanced irrigation zones.`,
    });
  }
  if (elevationGain_ft > 3) {
    warnings.push({
      level: "warning",
      message: `Elevation change (${elevationGain_ft.toFixed(1)} ft ≈ ${headLossPsi.toFixed(2)} psi head): use pressure-compensating (PC) emitters or separate zone regulators to keep emitter variance ≤10%.`,
    });
  }
  warnings.push({
    level: "info",
    message:
      "Install 200-mesh filtration at the manifold and size Schedule 40 PVC mains so flow velocity stays ≤5 ft/s.",
  });

  return {
    lateralCount,
    totalLateralLength_ft: Number(totalLateralLength_ft.toFixed(1)),
    emitterCount,
    bedFlow_gpm: Number(bedFlow_gpm.toFixed(3)),
    designCapacity_gpm: Number(designCapacity_gpm.toFixed(2)),
    utilizationPct: Number(utilizationPct.toFixed(1)),
    zonesNeeded,
    grossRate_inPerHr: Number(grossRate_inPerHr.toFixed(3)),
    netRate_inPerHr: Number(netRate_inPerHr.toFixed(3)),
    runtimeMinutes: Number(runtimeMinutes.toFixed(1)),
    headLossPsi: Number(headLossPsi.toFixed(2)),
    recommendedTapeMil:
      input.soilTexture === "field_row"
        ? "6–8 mil (seasonal) or 10–15 mil (multi-year)"
        : "10–15 mil multi-season tubing/tape",
    warnings,
  };
}
