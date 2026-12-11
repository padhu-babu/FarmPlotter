import { describe, expect, it } from "vitest";
import { calculateDripIrrigation, calculateSoilAndMulch } from "./agronomy";
import { toMeters } from "./geometry";

describe("calculateSoilAndMulch", () => {
  it("applies +10% settling factor in new_fill mode and splits blend accurately", () => {
    const res = calculateSoilAndMulch({
      width_m: toMeters(8, "ft"),
      height_m: toMeters(4, "ft"),
      depth_cm: 30,
      mode: "new_fill",
      blendPreset: "standard",
      mulchDepth_cm: 8,
    });

    expect(res.adjustedVolume_L).toBeCloseTo(res.rawVolume_L * 1.1, 0);
    expect(res.topsoil_L + res.compost_L + res.aeration_L).toBeCloseTo(
      res.adjustedVolume_L,
      0
    );
    expect(res.bags40L).toBe(Math.ceil(res.adjustedVolume_L / 40));
    expect(res.mulchVolume_L).toBeGreaterThan(0);
    expect(res.purchaseGuidance).toContain("Bulk delivery");
  });

  it("skips settling factor in refresh mode and triggers extension guardrails", () => {
    const shallow = calculateSoilAndMulch({
      width_m: 2,
      height_m: 1,
      depth_cm: 15,
      mode: "new_fill",
      isClaySoil: true,
      compostEc_dSm: 12,
    });
    expect(shallow.warnings.some((w) => w.message.includes("Root-depth warning"))).toBe(true);
    expect(shallow.warnings.some((w) => w.message.includes("Clay guardrail"))).toBe(true);
    expect(shallow.warnings.some((w) => w.message.includes("High salinity guardrail"))).toBe(true);

    const deepRefresh = calculateSoilAndMulch({
      width_m: 2,
      height_m: 1,
      depth_cm: 70,
      mode: "refresh",
    });
    expect(deepRefresh.adjustedVolume_L).toBeCloseTo(deepRefresh.rawVolume_L, 1);
    expect(deepRefresh.warnings.some((w) => w.message.includes("Existing Bed Refresh"))).toBe(true);
  });
});

describe("calculateDripIrrigation", () => {
  it("matches 4x8 ft raised-bed loam benchmark", () => {
    const res = calculateDripIrrigation({
      width_m: toMeters(8, "ft"),
      height_m: toMeters(4, "ft"),
      soilTexture: "loam",
      supplyFlow_gpm: 5,
      targetInches: 1.0,
      elevationGain_ft: 0,
    });

    expect(res.lateralCount).toBe(4);
    expect(res.totalLateralLength_ft).toBeCloseTo(32, 1);
    expect(res.emitterCount).toBe(32);
    expect(res.bedFlow_gpm).toBeCloseTo(0.267, 2);
    expect(res.grossRate_inPerHr).toBeCloseTo(0.802, 2);
    expect(res.runtimeMinutes).toBeCloseTo(83.1, 0);
    expect(res.zonesNeeded).toBe(1);
  });

  it("matches 100x30 ft field row crop benchmark & flags multi-zone / elevation warnings", () => {
    const res = calculateDripIrrigation({
      width_m: toMeters(100, "ft"),
      height_m: toMeters(30, "ft"),
      soilTexture: "field_row",
      supplyFlow_gpm: 3.0,
      targetInches: 1.0,
      elevationGain_ft: 6,
    });

    expect(res.lateralCount).toBe(10);
    expect(res.totalLateralLength_ft).toBeCloseTo(1000, 1);
    expect(res.bedFlow_gpm).toBeCloseTo(4.0, 2);
    expect(res.grossRate_inPerHr).toBeCloseTo(0.128, 2);
    expect(res.runtimeMinutes).toBeCloseTo(519.5, 0);
    expect(res.zonesNeeded).toBe(2);
    expect(res.warnings.some((w) => w.message.includes("Split into 2 balanced"))).toBe(true);
    expect(res.warnings.some((w) => w.message.includes("pressure-compensating"))).toBe(true);
  });
});
