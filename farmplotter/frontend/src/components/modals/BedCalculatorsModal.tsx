import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  ChevronDown,
  ChevronRight,
  Droplets,
  Info,
  Layers,
  Truck,
  X,
} from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import {
  calculateDripIrrigation,
  calculateSoilAndMulch,
  DRIP_TEXTURE_PRESETS,
  SOIL_BLENDS,
  type SoilBlendPreset,
  type SoilCalculationMode,
  type SoilTexture,
} from "../../utils/agronomy";
import { formatDimension } from "../../utils/geometry";
import { InfoTip } from "../common/InfoTip";
import { NumericInput } from "../common/NumericInput";

type CalcTab = "soil" | "drip";
type CalcScope = "selected" | "farm";
type DepthUnit = "cm" | "in";

const CM_PER_INCH = 2.54;

export function BedCalculatorsModal() {
  const open = useFarmStore((s) => s.calculatorsModalOpen);
  const setOpen = useFarmStore((s) => s.setCalculatorsModalOpen);
  const farm = useFarmStore((s) => s.farm);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const viewFilter = useFarmStore((s) => s.viewFilter);

  const [tab, setTab] = useState<CalcTab>("soil");
  const [scope, setScope] = useState<CalcScope>("selected");

  // Soil & Mulch inputs (stored canonically in cm)
  const [soilMode, setSoilMode] = useState<SoilCalculationMode>("new_fill");
  const [depthCm, setDepthCm] = useState(30);
  const [mulchDepthCm, setMulchDepthCm] = useState(8);
  const [depthUnit, setDepthUnit] = useState<DepthUnit>("cm");
  const [blendPreset, setBlendPreset] = useState<SoilBlendPreset>("standard");
  const [isClaySoil, setIsClaySoil] = useState(false);
  const [compostEc, setCompostEc] = useState(0);
  const [showSoilLab, setShowSoilLab] = useState(false);

  // Drip Irrigation inputs
  const [soilTexture, setSoilTexture] = useState<SoilTexture>("loam");
  const [emitterSpacingIn, setEmitterSpacingIn] = useState(12);
  const [rowSpacingIn, setRowSpacingIn] = useState(12);
  const [emitterRateGph, setEmitterRateGph] = useState(0.5);
  const [supplyFlowGpm, setSupplyFlowGpm] = useState(5.0);
  const [targetInches, setTargetInches] = useState(1.0);
  const [elevationGainFt, setElevationGainFt] = useState(0);
  const [showDripSpecs, setShowDripSpecs] = useState(false);

  const selectedTile = farm.tiles.find((t) => t.id === selectedTileId) ?? null;
  const scopedTiles = useMemo(() => {
    const visible =
      viewFilter === "all"
        ? farm.tiles
        : farm.tiles.filter((t) => t.status === viewFilter);
    if (scope === "selected" && selectedTile) return [selectedTile];
    return visible;
  }, [farm.tiles, viewFilter, scope, selectedTile]);

  const activeBlend = SOIL_BLENDS[blendPreset];

  const soilAggregate = useMemo(() => {
    if (scopedTiles.length === 0) return null;
    const perBed = scopedTiles.map((t) =>
      calculateSoilAndMulch({
        width_m: t.width_m,
        height_m: t.height_m,
        depth_cm: depthCm,
        mode: soilMode,
        blendPreset,
        mulchDepth_cm: mulchDepthCm,
        isClaySoil,
        compostEc_dSm: compostEc,
      })
    );
    const totalAdjustedL = perBed.reduce((s, r) => s + r.adjustedVolume_L, 0);
    const totalMulchL = perBed.reduce((s, r) => s + r.mulchVolume_L, 0);
    const first = perBed[0];
    return {
      areaSqM: Number(perBed.reduce((s, r) => s + r.areaSqM, 0).toFixed(2)),
      adjustedVolume_L: Math.round(totalAdjustedL),
      volume_m3: Number((totalAdjustedL / 1000).toFixed(2)),
      bags40L: Math.ceil(totalAdjustedL / 40),
      estimatedWeight_kg: Math.round(totalAdjustedL * 0.85),
      topsoil_L: Math.round(perBed.reduce((s, r) => s + r.topsoil_L, 0)),
      compost_L: Math.round(perBed.reduce((s, r) => s + r.compost_L, 0)),
      aeration_L: Math.round(perBed.reduce((s, r) => s + r.aeration_L, 0)),
      mulchVolume_L: Math.round(totalMulchL),
      mulchVolume_m3: Number((totalMulchL / 1000).toFixed(2)),
      mulchBags50L: totalMulchL > 0 ? Math.ceil(totalMulchL / 50) : 0,
      purchaseGuidance:
        totalAdjustedL >= 800
          ? "Bulk delivery recommended (≥800 L / ≥0.8 m³)"
          : totalAdjustedL >= 200
            ? "Standard bagged purchase (200–800 L)"
            : "Car-portable (<200 L)",
      warnings: first.warnings,
    };
  }, [
    scopedTiles,
    depthCm,
    soilMode,
    blendPreset,
    mulchDepthCm,
    isClaySoil,
    compostEc,
  ]);

  const dripAggregate = useMemo(() => {
    if (scopedTiles.length === 0) return null;
    const perBed = scopedTiles.map((t) =>
      calculateDripIrrigation({
        width_m: t.width_m,
        height_m: t.height_m,
        soilTexture,
        emitterSpacing_in: emitterSpacingIn,
        rowSpacing_in: rowSpacingIn,
        emitterRate_gph: emitterRateGph,
        supplyFlow_gpm: supplyFlowGpm,
        targetInches,
        elevationGain_ft: elevationGainFt,
      })
    );
    const totalFlowGpm = perBed.reduce((s, r) => s + r.bedFlow_gpm, 0);
    const totalAreaSqFt = scopedTiles.reduce(
      (s, t) => s + (t.width_m * t.height_m) / (0.3048 * 0.3048),
      0
    );
    const grossRateInPerHr =
      totalAreaSqFt > 0 ? (totalFlowGpm * 96.25) / totalAreaSqFt : 0;
    const netRateInPerHr = grossRateInPerHr * 0.9;
    const runtimeMinutes =
      netRateInPerHr > 0 ? (60 * targetInches) / netRateInPerHr : 0;
    const designCap = supplyFlowGpm * 0.8;
    const zonesNeeded = Math.max(1, Math.ceil(totalFlowGpm / designCap - 1e-9));
    const utilizationPct = (totalFlowGpm / designCap) * 100;

    const warnings = [...perBed[0].warnings.filter((w) => w.level === "info")];
    if (utilizationPct > 100) {
      warnings.unshift({
        level: "warning",
        message: `Total flow (${totalFlowGpm.toFixed(2)} GPM) exceeds safe 80% supply budget (${designCap.toFixed(2)} GPM). Split into ${zonesNeeded} balanced irrigation zones.`,
      });
    }
    if (elevationGainFt > 3) {
      warnings.unshift({
        level: "warning",
        message: `Elevation gain ${elevationGainFt.toFixed(1)} ft (~${(elevationGainFt / 2.31).toFixed(2)} psi head): use pressure-compensating (PC) emitters or zone regulators to stay within ≤10% discharge variance.`,
      });
    }

    return {
      lateralCount: perBed.reduce((s, r) => s + r.lateralCount, 0),
      totalLateralLength_ft: Number(
        perBed.reduce((s, r) => s + r.totalLateralLength_ft, 0).toFixed(1)
      ),
      emitterCount: perBed.reduce((s, r) => s + r.emitterCount, 0),
      bedFlow_gpm: Number(totalFlowGpm.toFixed(2)),
      designCapacity_gpm: Number(designCap.toFixed(2)),
      utilizationPct: Number(utilizationPct.toFixed(0)),
      zonesNeeded,
      grossRate_inPerHr: Number(grossRateInPerHr.toFixed(2)),
      runtimeMinutes: Number(runtimeMinutes.toFixed(1)),
      recommendedTapeMil: perBed[0].recommendedTapeMil,
      warnings,
    };
  }, [
    scopedTiles,
    soilTexture,
    emitterSpacingIn,
    rowSpacingIn,
    emitterRateGph,
    supplyFlowGpm,
    targetInches,
    elevationGainFt,
  ]);

  if (!open) return null;

  const handleTextureChange = (next: SoilTexture) => {
    setSoilTexture(next);
    const p = DRIP_TEXTURE_PRESETS[next];
    setEmitterSpacingIn(p.emitterSpacing_in);
    setRowSpacingIn(p.rowSpacing_in);
    setEmitterRateGph(p.emitterRate_gph);
  };

  const toDepthDisplay = (cmVal: number) =>
    depthUnit === "in"
      ? Number((cmVal / CM_PER_INCH).toFixed(1))
      : Number(cmVal.toFixed(1));
  const fromDepthDisplay = (val: number) =>
    depthUnit === "in" ? val * CM_PER_INCH : val;

  const hasSoilLabOverrides = isClaySoil || compostEc > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Soil, Mulch, and Drip Irrigation Calculators"
      className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/35 backdrop-blur-xs p-2.5 sm:p-4"
    >
      <div className="w-full max-w-[660px] max-h-[92dvh] min-w-0 bg-white border border-[#D1E7D8] rounded-2xl shadow-xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#D1E7D8] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C] shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14261C] truncate">
                {tab === "soil" ? "Soil & Mulch Calculator" : "Drip Irrigation Calculator"}
              </h2>
              <p className="text-[11px] text-[#4A6355] truncate">
                {scope === "selected" && selectedTile
                  ? `${selectedTile.style.label} • ${formatDimension(selectedTile.width_m, selectedTile.displayUnit)} × ${formatDimension(selectedTile.height_m, selectedTile.displayUnit)}`
                  : `Whole Farm • ${scopedTiles.length} visible bed${scopedTiles.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close calculators modal"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs & Scope Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F7FAF8] border-b border-[#D1E7D8] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex bg-white border border-[#D1E7D8] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setTab("soil")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === "soil"
                  ? "bg-[#1F7A4C] text-white"
                  : "text-[#4A6355] hover:text-[#14261C]"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Soil &amp; Mulch
            </button>
            <button
              type="button"
              onClick={() => setTab("drip")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === "drip"
                  ? "bg-[#1F7A4C] text-white"
                  : "text-[#4A6355] hover:text-[#14261C]"
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              Drip Irrigation
            </button>
          </div>

          <div className="inline-flex bg-white border border-[#D1E7D8] rounded-lg p-0.5 text-xs">
            <button
              type="button"
              disabled={!selectedTile}
              onClick={() => setScope("selected")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer disabled:opacity-45 ${
                scope === "selected" && selectedTile
                  ? "bg-[#ECF7F0] text-[#1F7A4C] font-semibold"
                  : "text-[#4A6355]"
              }`}
            >
              This Bed
            </button>
            <button
              type="button"
              onClick={() => setScope("farm")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                scope === "farm" || !selectedTile
                  ? "bg-[#ECF7F0] text-[#1F7A4C] font-semibold"
                  : "text-[#4A6355]"
              }`}
            >
              Whole Farm
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-3.5">
          {scopedTiles.length === 0 ? (
            <p className="text-xs text-[#4A6355] text-center py-6">
              Add at least one farm bed to calculate soil, mulch, or drip totals.
            </p>
          ) : tab === "soil" && soilAggregate ? (
            <>
              {/* Essentials 2x2 Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <label className="text-[11px] font-semibold text-[#14261C]">
                      Fill Scenario
                    </label>
                    <InfoTip
                      label="Fill Scenario"
                      side="bottom"
                      tip="New Fill adds +10% extra volume because loose raised-bed soil settles after watering. Use Bed Refresh to top up existing beds without extra settling allowance."
                    />
                  </div>
                  <div className="grid grid-cols-2 bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSoilMode("new_fill");
                        if (depthCm < 15) setDepthCm(30);
                      }}
                      className={`py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                        soilMode === "new_fill"
                          ? "bg-[#1F7A4C] text-white"
                          : "text-[#4A6355]"
                      }`}
                    >
                      New Fill (+10%)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSoilMode("refresh");
                        setDepthCm(5);
                      }}
                      className={`py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                        soilMode === "refresh"
                          ? "bg-[#1F7A4C] text-white"
                          : "text-[#4A6355]"
                      }`}
                    >
                      Bed Refresh
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <label className="text-[11px] font-semibold text-[#14261C]">
                      Soil Blend
                    </label>
                    <InfoTip
                      label="Soil Blend"
                      align="right"
                      side="bottom"
                      tip="Splits total soil by volume into Topsoil (mineral base), Compost (nutrients & biology), and Aeration (perlite, pumice, or vermiculite for fluffy drainage)."
                    />
                  </div>
                  <select
                    value={blendPreset}
                    onChange={(e) => setBlendPreset(e.target.value as SoilBlendPreset)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                  >
                    {Object.entries(SOIL_BLENDS).map(([id, b]) => (
                      <option key={id} value={id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <label className="text-[11px] font-semibold text-[#14261C]">
                        {soilMode === "new_fill" ? "Bed Depth" : "Top-Up Depth"}
                      </label>
                      <InfoTip
                        label="Bed Depth"
                        tip="Recommended depths: 15–25 cm (6–10 in) for greens/herbs, 30 cm (12 in) for general veggies, 35–45 cm (14–18 in) for taproots, or ~5 cm for seasonal refresh."
                      />
                    </div>
                    <div className="inline-flex bg-[#F7FAF8] border border-[#D1E7D8] rounded-md p-0.5 text-[10px]">
                      {(["cm", "in"] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setDepthUnit(u)}
                          className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                            depthUnit === u
                              ? "bg-[#1F7A4C] text-white"
                              : "text-[#4A6355]"
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <NumericInput
                    min={depthUnit === "in" ? 0.5 : 1}
                    max={depthUnit === "in" ? 60 : 150}
                    step={depthUnit === "in" ? "0.5" : "1"}
                    value={toDepthDisplay(depthCm)}
                    onChange={(v) => setDepthCm(fromDepthDisplay(v))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <label className="text-[11px] font-semibold text-[#14261C]">
                      Top Mulch ({depthUnit})
                    </label>
                    <InfoTip
                      label="Top Mulch"
                      align="right"
                      tip="Wood-chip, bark, or straw layer spread on top to block weeds and slow evaporation (8 cm ≈ 3 in is standard). Set 0 to skip mulch."
                    />
                  </div>
                  <NumericInput
                    min={0}
                    max={depthUnit === "in" ? 12 : 30}
                    step={depthUnit === "in" ? "0.5" : "1"}
                    value={toDepthDisplay(mulchDepthCm)}
                    onChange={(v) => setMulchDepthCm(fromDepthDisplay(v))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                  />
                </div>
              </div>

              {/* Optional Collapsible Soil Lab & Clay Conditions */}
              <div className="border border-[#D1E7D8] rounded-xl overflow-hidden bg-[#F7FAF8]/60">
                <button
                  type="button"
                  onClick={() => setShowSoilLab((v) => !v)}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[#14261C] hover:bg-[#ECF7F0]/60 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {showSoilLab ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#4A6355]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#4A6355]" />
                    )}
                    <span>
                      Soil Lab &amp; Ground Conditions{" "}
                      <span className="text-[#4A6355] font-normal">
                        (Compost EC, Native Clay) — Optional
                      </span>
                    </span>
                  </span>
                  {hasSoilLabOverrides && (
                    <span className="w-2 h-2 rounded-full bg-[#1F7A4C]" aria-hidden="true" />
                  )}
                </button>

                {showSoilLab && (
                  <div className="px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#D1E7D8]/70 bg-white">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label className="text-[11px] font-medium text-[#4A6355]">
                          Compost EC (dS/m)
                        </label>
                        <InfoTip
                          label="Compost EC"
                          tip="Electrical conductivity (salt level) from a bulk compost lab sheet. Leave 0 if unknown; >10 dS/m needs leaching before seeding."
                        />
                      </div>
                      <NumericInput
                        min={0}
                        max={30}
                        step="0.5"
                        value={compostEc}
                        onChange={setCompostEc}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                      />
                    </div>

                    <div className="flex flex-col justify-end">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-medium text-[#4A6355]">
                          Ground Base
                        </span>
                        <InfoTip
                          label="Native Clay Soil"
                          align="right"
                          tip="Enable if your raised bed sits on heavy native clay soil so drainage & clay-compaction guardrails are shown."
                        />
                      </div>
                      <label className="flex items-center justify-between text-xs text-[#14261C] bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg px-3 py-1.5 cursor-pointer">
                        <span>Native Clay Underneath</span>
                        <input
                          type="checkbox"
                          checked={isClaySoil}
                          onChange={(e) => setIsClaySoil(e.target.checked)}
                          className="accent-[#1F7A4C] w-4 h-4"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Hero KPI Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                    Total Soil
                  </div>
                  <div className="text-lg font-bold text-[#1F7A4C] leading-tight mt-0.5">
                    {soilAggregate.volume_m3} m³
                  </div>
                  <div className="text-[11px] text-[#4A6355]">
                    {soilAggregate.adjustedVolume_L.toLocaleString()} L
                  </div>
                </div>
                <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                    40 L Bags
                  </div>
                  <div className="text-lg font-bold text-[#14261C] leading-tight mt-0.5">
                    {soilAggregate.bags40L} bags
                  </div>
                  <div className="text-[11px] text-[#4A6355]">
                    ~{soilAggregate.estimatedWeight_kg.toLocaleString()} kg
                  </div>
                </div>
                <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                    Wood Mulch
                  </div>
                  <div className="text-lg font-bold text-[#14261C] leading-tight mt-0.5">
                    {soilAggregate.mulchVolume_m3} m³
                  </div>
                  <div className="text-[11px] text-[#4A6355]">
                    {soilAggregate.mulchBags50L} × 50 L bags
                  </div>
                </div>
              </div>

              {/* Full-Width Stacked Blend Ingredients Bar */}
              <div className="border border-[#D1E7D8] rounded-xl p-3 bg-white flex flex-col gap-2">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                  <span>
                    Blend Ingredients ({soilAggregate.adjustedVolume_L.toLocaleString()} L)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#F7FAF8]">
                  <div
                    style={{ width: `${activeBlend.topsoilPct}%` }}
                    className="bg-[#1F7A4C]"
                    title={`Topsoil ${activeBlend.topsoilPct}%`}
                  />
                  <div
                    style={{ width: `${activeBlend.compostPct}%` }}
                    className="bg-[#D97706]"
                    title={`Compost ${activeBlend.compostPct}%`}
                  />
                  <div
                    style={{ width: `${activeBlend.aerationPct}%` }}
                    className="bg-[#94A3B8]"
                    title={`Aeration ${activeBlend.aerationPct}%`}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#14261C]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#1F7A4C]" />
                    Topsoil {activeBlend.topsoilPct}% ({soilAggregate.topsoil_L.toLocaleString()} L)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                    Compost {activeBlend.compostPct}% ({soilAggregate.compost_L.toLocaleString()} L)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#94A3B8]" />
                    Aeration {activeBlend.aerationPct}% ({soilAggregate.aeration_L.toLocaleString()} L)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-[#1F7A4C] bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl px-3 py-2">
                <Truck className="w-4 h-4 shrink-0" />
                <span>{soilAggregate.purchaseGuidance}</span>
              </div>

              {soilAggregate.warnings.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {soilAggregate.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 text-xs rounded-xl px-3 py-2 border ${
                        w.level === "warning"
                          ? "bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]"
                          : "bg-[#F7FAF8] border-[#D1E7D8] text-[#4A6355]"
                      }`}
                    >
                      {w.level === "warning" ? (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1F7A4C]" />
                      )}
                      <span>{w.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            dripAggregate && (
              <>
                {/* 3 Essential Drip Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <label className="text-[11px] font-semibold text-[#14261C]">
                        Soil Texture
                      </label>
                      <InfoTip
                        label="Soil Texture"
                        side="bottom"
                        tip="Auto-picks emitter spacing, row spacing, and flow rate based on how fast water drains downward vs. spreads sideways."
                      />
                    </div>
                    <select
                      value={soilTexture}
                      onChange={(e) =>
                        handleTextureChange(e.target.value as SoilTexture)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                    >
                      {Object.entries(DRIP_TEXTURE_PRESETS).map(([id, p]) => (
                        <option key={id} value={id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <label className="text-[11px] font-semibold text-[#14261C]">
                        Supply Flow (GPM)
                      </label>
                      <InfoTip
                        label="Supply Flow"
                        align="center"
                        side="bottom"
                        tip="Tap or pump output in Gallons Per Minute. Measure by timing a 5-gallon bucket fill (5 gal ÷ 1 min = 5 GPM). Calculators budget 80% as safe capacity."
                      />
                    </div>
                    <NumericInput
                      min={0.2}
                      max={200}
                      step="0.5"
                      value={supplyFlowGpm}
                      onChange={setSupplyFlowGpm}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <label className="text-[11px] font-semibold text-[#14261C]">
                        Target Depth (in)
                      </label>
                      <InfoTip
                        label="Target Depth"
                        align="right"
                        side="bottom"
                        tip="How many inches of water to deliver in one session (1.0 in ≈ typical deep weekly soak)."
                      />
                    </div>
                    <NumericInput
                      min={0.1}
                      max={6}
                      step="0.25"
                      value={targetInches}
                      onChange={setTargetInches}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                    />
                  </div>
                </div>

                {/* Collapsible Emitter Hardware & Slope Drawer */}
                <div className="border border-[#D1E7D8] rounded-xl overflow-hidden bg-[#F7FAF8]/60">
                  <button
                    type="button"
                    onClick={() => setShowDripSpecs((v) => !v)}
                    className="w-full px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#14261C] hover:bg-[#ECF7F0]/60 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {showDripSpecs ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[#4A6355]" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[#4A6355]" />
                      )}
                      <span>
                        Customize Emitter Specs &amp; Slope{" "}
                        <span className="text-[#4A6355] font-normal">— Optional</span>
                      </span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#1F7A4C] bg-[#ECF7F0] px-2 py-0.5 rounded-full">
                      {emitterSpacingIn}&quot;×{rowSpacingIn}&quot; @ {emitterRateGph} GPH
                      {elevationGainFt > 0 ? ` • ${elevationGainFt} ft slope` : ""}
                    </span>
                  </button>

                  {showDripSpecs && (
                    <div className="px-3 pb-3 pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-[#D1E7D8]/70 bg-white">
                      <div>
                        <div className="flex items-center gap-1 mb-1">
                          <label className="text-[10px] font-medium text-[#4A6355]">
                            Emitter Spacing (in)
                          </label>
                          <InfoTip
                            label="Emitter Spacing"
                            tip="Distance between drip holes along a single drip pipe (12 in standard)."
                          />
                        </div>
                        <NumericInput
                          min={2}
                          max={72}
                          step="1"
                          value={emitterSpacingIn}
                          onChange={setEmitterSpacingIn}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-1 mb-1">
                          <label className="text-[10px] font-medium text-[#4A6355]">
                            Lateral Spacing (in)
                          </label>
                          <InfoTip
                            label="Lateral Spacing"
                            align="center"
                            tip="Gap between parallel drip lines across the bed's width."
                          />
                        </div>
                        <NumericInput
                          min={4}
                          max={120}
                          step="2"
                          value={rowSpacingIn}
                          onChange={setRowSpacingIn}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-1 mb-1">
                          <label className="text-[10px] font-medium text-[#4A6355]">
                            Emitter Flow (GPH)
                          </label>
                          <InfoTip
                            label="Emitter Flow"
                            align="right"
                            tip="Gallons Per Hour per individual drip hole (0.5 GPH standard raised bed)."
                          />
                        </div>
                        <NumericInput
                          min={0.1}
                          max={5}
                          step="0.05"
                          value={emitterRateGph}
                          onChange={setEmitterRateGph}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-1 mb-1">
                          <label className="text-[10px] font-medium text-[#4A6355]">
                            Slope (ft)
                          </label>
                          <InfoTip
                            label="Slope Elevation Gain"
                            align="right"
                            tip="Uphill vertical climb from tap to bed (0 = flat). Gains >3 ft recommend pressure-compensating (PC) emitters."
                          />
                        </div>
                        <NumericInput
                          min={0}
                          max={200}
                          step="1"
                          value={elevationGainFt}
                          onChange={setElevationGainFt}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3 Clean Drip KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                      Total Tubing
                    </div>
                    <div className="text-lg font-bold text-[#1F7A4C] leading-tight mt-0.5">
                      {dripAggregate.totalLateralLength_ft.toLocaleString()} ft
                    </div>
                    <div className="text-[11px] text-[#4A6355]">
                      {dripAggregate.lateralCount} laterals · {dripAggregate.emitterCount.toLocaleString()} emitters
                    </div>
                  </div>
                  <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                      Flow &amp; Zones
                    </div>
                    <div className="text-lg font-bold text-[#14261C] leading-tight mt-0.5">
                      {dripAggregate.bedFlow_gpm} GPM ·{" "}
                      <span className="text-[#1F7A4C]">
                        {dripAggregate.zonesNeeded} zone{dripAggregate.zonesNeeded > 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4A6355]">
                      {dripAggregate.utilizationPct}% of {dripAggregate.designCapacity_gpm} GPM safe limit
                    </div>
                  </div>
                  <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4A6355]">
                      Runtime ({targetInches}&quot;)
                    </div>
                    <div className="text-lg font-bold text-[#14261C] leading-tight mt-0.5">
                      {dripAggregate.runtimeMinutes} min
                    </div>
                    <div className="text-[11px] text-[#4A6355]">
                      {dripAggregate.grossRate_inPerHr} in/hr (90% drip eff.)
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[#14261C] bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[#4A6355]">Recommended tubing:</span>
                  <span className="font-semibold text-right">
                    {dripAggregate.recommendedTapeMil}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {dripAggregate.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 text-xs rounded-xl px-3 py-2 border ${
                        w.level === "warning"
                          ? "bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]"
                          : "bg-[#F7FAF8] border-[#D1E7D8] text-[#4A6355]"
                      }`}
                    >
                      {w.level === "warning" ? (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1F7A4C]" />
                      )}
                      <span>{w.message}</span>
                    </div>
                  ))}
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
