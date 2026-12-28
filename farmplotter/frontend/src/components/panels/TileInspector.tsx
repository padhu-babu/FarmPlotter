import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calculator,
  Check,
  Copy,
  Grid3X3,
  Link2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getEffectiveDefaultTile, useFarmStore } from "../../store/useFarmStore";
import { summarizeBedCells } from "../../utils/bedPainter";
import { InfoTip } from "../common/InfoTip";
import { NumericInput } from "../common/NumericInput";
import {
  computeSubdivision,
  formatArea,
  formatDimension,
  fromMeters,
  toMeters,
} from "../../utils/geometry";
import { buildCropSummary } from "../../utils/svgExporter";
import type { EdgeAlignment, LengthUnit, SpacingPattern } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];
const PATTERNS: { id: SpacingPattern; label: string; title: string }[] = [
  { id: "square", label: "Square", title: "Orthogonal grid (Gap X × Gap Y)" },
  { id: "hex_horizontal", label: "Hex-H", title: "60° staggered rows along length" },
  { id: "hex_vertical", label: "Hex-V", title: "60° staggered columns along width" },
  { id: "hex_auto_best", label: "Auto", title: "Auto-pick highest plant yield" },
];

function PatternGlyph({ pattern }: { pattern: SpacingPattern }) {
  if (pattern === "hex_auto_best") {
    return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
  }
  if (pattern === "square") {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <circle cx="4.5" cy="4.5" r="1.7" fill="currentColor" />
        <circle cx="11.5" cy="4.5" r="1.7" fill="currentColor" />
        <circle cx="4.5" cy="11.5" r="1.7" fill="currentColor" />
        <circle cx="11.5" cy="11.5" r="1.7" fill="currentColor" />
      </svg>
    );
  }
  if (pattern === "hex_horizontal") {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <circle cx="3.5" cy="4" r="1.5" fill="currentColor" />
        <circle cx="8.5" cy="4" r="1.5" fill="currentColor" />
        <circle cx="6" cy="8.2" r="1.5" fill="currentColor" />
        <circle cx="11" cy="8.2" r="1.5" fill="currentColor" />
        <circle cx="3.5" cy="12.4" r="1.5" fill="currentColor" />
        <circle cx="8.5" cy="12.4" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <circle cx="4" cy="3.5" r="1.5" fill="currentColor" />
      <circle cx="4" cy="8.5" r="1.5" fill="currentColor" />
      <circle cx="8.2" cy="6" r="1.5" fill="currentColor" />
      <circle cx="8.2" cy="11" r="1.5" fill="currentColor" />
      <circle cx="12.4" cy="3.5" r="1.5" fill="currentColor" />
      <circle cx="12.4" cy="8.5" r="1.5" fill="currentColor" />
    </svg>
  );
}
const ALIGNMENTS: { id: EdgeAlignment; label: string }[] = [
  { id: "start", label: "Start" },
  { id: "center", label: "Center" },
  { id: "end", label: "End" },
];

type InspectorTab = "spacing" | "schedule" | "neighbors";

export function TileInspector({ mobileDrawer = false }: { mobileDrawer?: boolean } = {}) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("spacing");

  const farm = useFarmStore((s) => s.farm);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const edgeAlignment = useFarmStore((s) => s.edgeAlignment);
  const walkwayGap_m = useFarmStore((s) => s.walkwayGap_m);

  const selectTile = useFarmStore((s) => s.selectTile);
  const updateTile = useFarmStore((s) => s.updateTile);
  const addTileOnEdge = useFarmStore((s) => s.addTileOnEdge);
  const setEdgeAlignment = useFarmStore((s) => s.setEdgeAlignment);
  const setWalkwayGap = useFarmStore((s) => s.setWalkwayGap);
  const duplicateTile = useFarmStore((s) => s.duplicateTile);
  const deleteTile = useFarmStore((s) => s.deleteTile);
  const setCalculatorsModalOpen = useFarmStore((s) => s.setCalculatorsModalOpen);
  const setBedPainterModalOpen = useFarmStore((s) => s.setBedPainterModalOpen);
  const fieldMode = useFarmStore((s) => s.fieldMode);

  const tile = farm.tiles.find((t) => t.id === selectedTileId) ?? null;

  const asideClass = mobileDrawer
    ? "w-full bg-white p-4 flex flex-col gap-3.5"
    : "print:hidden w-[320px] shrink-0 bg-white border-l border-[#E2ECE6] h-full overflow-y-auto p-4 flex flex-col gap-3.5";

  if (!tile) {
    const summary = buildCropSummary(farm.tiles);
    const activeBeds = farm.tiles.filter((t) => t.status === "active").length;
    const plannedBeds = farm.tiles.filter((t) => t.status === "planned").length;
    const totalPlants = summary.reduce((acc, r) => acc + r.plantCount, 0);

    return (
      <aside
        data-tour={mobileDrawer ? undefined : "tile-inspector"}
        className={asideClass}
      >
        {!mobileDrawer && (
          <div>
            <h2 className="text-sm font-semibold text-[#14261C]">
              Farm Inventory Summary
            </h2>
            <p className="text-xs text-[#4A6355] mt-0.5">
              Click any bed on the map to inspect dimensions and spacing.
            </p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-2.5 text-center">
            <div className="text-lg font-bold text-[#1F7A4C]">{activeBeds}</div>
            <div className="text-[11px] text-[#4A6355]">Active Beds</div>
          </div>
          <div className="bg-[#FEF3C7]/60 border border-[#FDE68A] rounded-lg p-2.5 text-center">
            <div className="text-lg font-bold text-[#B45309]">{plannedBeds}</div>
            <div className="text-[11px] text-[#B45309]">Planned</div>
          </div>
          <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-lg p-2.5 text-center">
            <div className="text-lg font-bold text-[#14261C]">{totalPlants}</div>
            <div className="text-[11px] text-[#4A6355]">Plants</div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-[#14261C]">
            Crops by Status
          </div>
          {summary.length === 0 ? (
            <p className="text-xs text-[#4A6355]">No beds added yet.</p>
          ) : (
            summary.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F7FAF8] border border-[#D1E7D8]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 border"
                    style={{
                      backgroundColor: row.fillColor,
                      borderColor: row.borderColor,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#14261C] truncate">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-[#4A6355]">
                      {row.bedCount} bed{row.bedCount > 1 ? "s" : ""} •{" "}
                      {formatArea(row.areaSqM, farm.defaultUnit)}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-[#14261C]">
                    {row.plantCount}
                  </div>
                  <div
                    className={`text-[10px] font-semibold uppercase ${
                      row.status === "planned" ? "text-[#B45309]" : "text-[#1F7A4C]"
                    }`}
                  >
                    {row.status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => setCalculatorsModalOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#1F7A4C] bg-[#ECF7F0] hover:bg-[#DDF2E5] border border-[#B8DEC6] rounded-lg cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5" />
          Soil & Drip Calculators
        </button>

        {farm.tiles.length > 0 && (
          <div className="pt-2 border-t border-[#D1E7D8]">
            <div className="text-xs font-semibold text-[#14261C] mb-2">
              All Beds
            </div>
            <div className="flex flex-col gap-1">
              {farm.tiles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTile(t.id)}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-left hover:bg-[#ECF7F0] text-[#14261C] cursor-pointer"
                >
                  <span className="truncate font-medium">{t.style.label}</span>
                  <span className="text-[11px] text-[#4A6355] shrink-0">
                    {formatDimension(t.width_m, t.displayUnit)} ×{" "}
                    {formatDimension(t.height_m, t.displayUnit)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    );
  }

  const sub = computeSubdivision(tile);
  const u = tile.displayUnit;
  const gapUnit = tile.subdivision.centerGap.displayUnit;

  const setDim = (field: "width_m" | "height_m", rawValue: number) => {
    if (!Number.isFinite(rawValue) || rawValue <= 0) return;
    const meters = Math.max(0.1, toMeters(rawValue, u));
    updateTile(tile.id, { [field]: Number(meters.toFixed(6)) });
  };

  const setCoord = (field: "x_m" | "y_m", rawValue: number) => {
    if (!Number.isFinite(rawValue)) return;
    updateTile(tile.id, { [field]: Number(toMeters(rawValue, u).toFixed(6)) });
  };

  const setGap = (axis: "gapX_m" | "gapY_m" | "both", rawValue: number) => {
    if (!Number.isFinite(rawValue) || rawValue <= 0) return;
    const m = Math.max(0.02, toMeters(rawValue, gapUnit));
    updateTile(tile.id, {
      subdivision: {
        ...tile.subdivision,
        centerGap: {
          ...tile.subdivision.centerGap,
          ...(axis === "both" ? { gapX_m: m, gapY_m: m } : { [axis]: m }),
        },
      },
    });
  };

  return (
    <aside
      data-tour={mobileDrawer ? undefined : "tile-inspector"}
      className={asideClass}
    >
      {!mobileDrawer && (
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#14261C]">Bed Layout</h2>
          <button
            type="button"
            onClick={() => selectTile(null)}
            className="text-xs text-[#4A6355] hover:text-[#1F7A4C] cursor-pointer"
          >
            All Beds →
          </button>
        </div>
      )}

      {/* Pinned Summary Pill + Quick Status + 1-Row Size */}
      <section className="flex flex-col gap-2.5 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 min-w-0 text-xs font-semibold text-[#14261C]">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: tile.style.borderColor }}
            />
            <span className="truncate">{tile.style.label}</span>
          </span>
          <span className="text-[11px] font-medium text-[#4A6355] shrink-0">
            {formatDimension(tile.width_m, u)} × {formatDimension(tile.height_m, u)}
          </span>
        </div>

        <button
          type="button"
          data-tour="bed-grid-painter"
          disabled={fieldMode}
          onClick={() => setBedPainterModalOpen(true)}
          title="Edit rows, columns, freehand mix, or carve shape (Shortcut: E / Double-click)"
          className="w-full inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] text-xs font-semibold text-[#14261C] cursor-pointer transition-colors disabled:opacity-50 disabled:pointer-events-none"
        >
          <span className="inline-flex items-center gap-1.5 text-[#1F7A4C]">
            <Grid3X3 className="w-3.5 h-3.5" />
            Edit Bed Grid &amp; Mix
          </span>
          <span className="text-[10px] font-medium text-[#4A6355] bg-[#EFF4F1] px-1.5 py-0.5 rounded">
            E / 2×Click
          </span>
        </button>

        <div className="grid grid-cols-2 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => updateTile(tile.id, { status: "active" })}
            className={`py-1 text-xs rounded-md cursor-pointer transition-all inline-flex items-center justify-center gap-1.5 ${
              tile.status === "active"
                ? "bg-white text-[#14261C] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                tile.status === "active" ? "bg-[#1F7A4C]" : "bg-[#4A6355]/40"
              }`}
            />
            Active
          </button>
          <button
            type="button"
            onClick={() => updateTile(tile.id, { status: "planned" })}
            className={`py-1 text-xs rounded-md cursor-pointer transition-all inline-flex items-center justify-center gap-1.5 ${
              tile.status === "planned"
                ? "bg-white text-[#B45309] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                tile.status === "planned" ? "bg-[#D97706]" : "bg-[#4A6355]/40"
              }`}
            />
            Planned
          </button>
        </div>

        <div className="flex items-end gap-1.5">
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Width
            </label>
            <NumericInput
              step="0.25"
              min={0.1}
              value={fromMeters(tile.width_m, u)}
              onChange={(val) => setDim("width_m", val)}
              className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
          <span className="pb-1.5 text-xs text-[#4A6355] shrink-0">×</span>
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Height
            </label>
            <NumericInput
              step="0.25"
              min={0.1}
              value={fromMeters(tile.height_m, u)}
              onChange={(val) => setDim("height_m", val)}
              className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
          <div className="w-16 shrink-0">
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Unit
            </label>
            <select
              aria-label="Tile display unit"
              value={u}
              onChange={(e) =>
                updateTile(tile.id, { displayUnit: e.target.value as LengthUnit })
              }
              className="w-full px-1.5 py-1 text-xs font-medium bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            >
              {UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 3-Tab Switcher: Spacing | Schedule | Neighbors */}
      <div
        role="tablist"
        aria-label="Inspector sections"
        className="grid grid-cols-3 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5"
      >
        {(
          [
            { id: "spacing", label: "Spacing" },
            { id: "schedule", label: "Schedule" },
            { id: "neighbors", label: "Neighbors" },
          ] as const
        ).map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            role="tab"
            aria-selected={inspectorTab === tabItem.id}
            onClick={() => setInspectorTab(tabItem.id)}
            className={`py-1 text-xs rounded-md cursor-pointer transition-all ${
              inspectorTab === tabItem.id
                ? "bg-white text-[#14261C] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {inspectorTab === "spacing" && (
        <section className="flex flex-col gap-2.5 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">

        <div className="grid grid-cols-2 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5 text-xs">
          <button
            type="button"
            onClick={() =>
              updateTile(tile.id, {
                subdivision: { ...tile.subdivision, mode: "grid_count" },
              })
            }
            className={`py-1 rounded-md cursor-pointer transition-all ${
              tile.subdivision.mode === "grid_count"
                ? "bg-white text-[#14261C] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            Row × Col
          </button>
          <button
            type="button"
            onClick={() =>
              updateTile(tile.id, {
                subdivision: { ...tile.subdivision, mode: "center_gap" },
              })
            }
            className={`py-1 rounded-md cursor-pointer transition-all ${
              tile.subdivision.mode === "center_gap"
                ? "bg-white text-[#14261C] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            Plant Spacing
          </button>
        </div>

        {tile.subdivision.mode === "grid_count" ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Rows
              </label>
              <NumericInput
                min={1}
                max={200}
                integer
                value={tile.subdivision.gridCount.rows}
                onChange={(rows) => {
                  updateTile(tile.id, {
                    subdivision: {
                      ...tile.subdivision,
                      gridCount: { ...tile.subdivision.gridCount, rows },
                    },
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Columns
              </label>
              <NumericInput
                min={1}
                max={200}
                integer
                value={tile.subdivision.gridCount.cols}
                onChange={(cols) => {
                  updateTile(tile.id, {
                    subdivision: {
                      ...tile.subdivision,
                      gridCount: { ...tile.subdivision.gridCount, cols },
                    },
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              />
            </div>
          </div>
        ) : (
          (() => {
            const pattern: SpacingPattern =
              tile.subdivision.centerGap.pattern ?? "square";
            const isHexPattern = pattern !== "square";
            return (
              <div className="flex flex-col gap-2">
                <div>
                  <div className="flex items-center gap-1 mb-1">
                    <label className="text-[10px] font-medium text-[#4A6355]">
                      Spacing Pattern
                    </label>
                    <InfoTip
                      label="Spacing Pattern"
                      tip="Square uses straight rows/cols. Hex-H and Hex-V stagger plants at 60° to pack up to ~15% more while keeping full spacing S. Auto chooses the highest yield."
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {PATTERNS.map((p) => {
                      const active = pattern === p.id;
                      const countBadge = sub.spacingComparison
                        ? p.id === "square"
                          ? sub.spacingComparison.squareCount
                          : p.id === "hex_horizontal"
                            ? sub.spacingComparison.hexHorizontalCount
                            : p.id === "hex_vertical"
                              ? sub.spacingComparison.hexVerticalCount
                              : Math.max(
                                  sub.spacingComparison.squareCount,
                                  sub.spacingComparison.hexHorizontalCount,
                                  sub.spacingComparison.hexVerticalCount
                                )
                        : p.id === "square"
                          ? sub.cellCount
                          : null;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          title={p.title}
                          onClick={() => {
                            const nextCenterGap = {
                              ...tile.subdivision.centerGap,
                              pattern: p.id,
                              ...(p.id !== "square"
                                ? { gapY_m: tile.subdivision.centerGap.gapX_m }
                                : {}),
                            };
                            updateTile(tile.id, {
                              subdivision: {
                                ...tile.subdivision,
                                centerGap: nextCenterGap,
                              },
                            });
                          }}
                          className={`py-1.5 px-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-all ${
                            active
                              ? "bg-white border-2 border-[#1F7A4C] text-[#14261C] shadow-xs"
                              : "bg-white border border-[#E2ECE6] text-[#4A6355] hover:border-[#2E9E63] hover:text-[#14261C]"
                          }`}
                        >
                          <PatternGlyph pattern={p.id} />
                          <span className="leading-tight">{p.label}</span>
                          {countBadge !== null && (
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                                active
                                  ? "bg-[#1F7A4C] text-white"
                                  : "bg-[#F7FAF8] text-[#4A6355]"
                              }`}
                            >
                              {countBadge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isHexPattern ? (
                  <div className="grid grid-cols-3 gap-1.5 items-end">
                    <div className="col-span-2">
                      <div className="flex items-center gap-1 mb-0.5">
                        <label className="text-[10px] font-medium text-[#4A6355]">
                          Plant Spacing ({gapUnit})
                        </label>
                        <InfoTip
                          label="Plant Spacing"
                          tip="Minimum center-to-center distance between any two neighboring plants in every direction."
                        />
                      </div>
                      <NumericInput
                        step="0.25"
                        min={0.05}
                        value={fromMeters(tile.subdivision.centerGap.gapX_m, gapUnit)}
                        onChange={(val) => setGap("both", val)}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                        Unit
                      </label>
                      <select
                        value={gapUnit}
                        onChange={(e) =>
                          updateTile(tile.id, {
                            subdivision: {
                              ...tile.subdivision,
                              centerGap: {
                                ...tile.subdivision.centerGap,
                                displayUnit: e.target.value as LengthUnit,
                              },
                            },
                          })
                        }
                        className="w-full px-1.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-1.5 items-end">
                      <div>
                        <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                          Gap X ({gapUnit})
                        </label>
                        <NumericInput
                          step="0.25"
                          min={0.05}
                          value={fromMeters(tile.subdivision.centerGap.gapX_m, gapUnit)}
                          onChange={(val) => setGap("gapX_m", val)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                          Gap Y ({gapUnit})
                        </label>
                        <NumericInput
                          step="0.25"
                          min={0.05}
                          value={fromMeters(tile.subdivision.centerGap.gapY_m, gapUnit)}
                          onChange={(val) => setGap("gapY_m", val)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                          Unit
                        </label>
                        <select
                          value={gapUnit}
                          onChange={(e) =>
                            updateTile(tile.id, {
                              subdivision: {
                                ...tile.subdivision,
                                centerGap: {
                                  ...tile.subdivision.centerGap,
                                  displayUnit: e.target.value as LengthUnit,
                                },
                              },
                            })
                          }
                          className="w-full px-1.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                        >
                          {UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setGap(
                          "both",
                          fromMeters(tile.subdivision.centerGap.gapX_m, gapUnit)
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#1F7A4C] hover:underline self-start cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      Match Y gap to X
                    </button>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex items-center gap-1 mb-0.5">
                      <label className="text-[10px] font-medium text-[#4A6355]">
                        Edge Margin
                      </label>
                      <InfoTip
                        label="Edge Margin"
                        tip="Half-Gap keeps centers half a plant-spacing from bed walls. Choose Custom to set an exact inner border margin."
                      />
                    </div>
                    <select
                      value={tile.subdivision.centerGap.edgeMarginMode}
                      onChange={(e) =>
                        updateTile(tile.id, {
                          subdivision: {
                            ...tile.subdivision,
                            centerGap: {
                              ...tile.subdivision.centerGap,
                              edgeMarginMode: e.target.value as "half_gap" | "custom",
                            },
                          },
                        })
                      }
                      className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                    >
                      <option value="half_gap">Half-Gap</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  {tile.subdivision.centerGap.edgeMarginMode === "custom" && (
                    <div>
                      <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                        Margin ({gapUnit})
                      </label>
                      <NumericInput
                        step="0.1"
                        min={0}
                        value={fromMeters(
                          tile.subdivision.centerGap.customMargin_m,
                          gapUnit
                        )}
                        onChange={(val) => {
                          updateTile(tile.id, {
                            subdivision: {
                              ...tile.subdivision,
                              centerGap: {
                                ...tile.subdivision.centerGap,
                                customMargin_m: toMeters(val, gapUnit),
                              },
                            },
                          });
                        }}
                        className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
                  <span>Center Remainder</span>
                  <input
                    type="checkbox"
                    checked={tile.subdivision.centerGap.centerRemainder}
                    onChange={(e) =>
                      updateTile(tile.id, {
                        subdivision: {
                          ...tile.subdivision,
                          centerGap: {
                            ...tile.subdivision.centerGap,
                            centerRemainder: e.target.checked,
                          },
                        },
                      })
                    }
                    className="accent-[#1F7A4C] w-4 h-4"
                  />
                </label>
              </div>
            );
          })()
        )}

        {(() => {
          const isHexLayout = sub.cells.some((c) => c.isHex);
          const comp = sub.spacingComparison;
          const deltaVsSq = comp ? sub.cellCount - comp.squareCount : 0;
          const hasRemX = fromMeters(sub.remainderX_m, u) >= 0.05;
          const hasRemY = fromMeters(sub.remainderY_m, u) >= 0.05;
          const spareLabel =
            hasRemX && hasRemY
              ? `${formatDimension(sub.remainderX_m, u, 1)} × ${formatDimension(sub.remainderY_m, u, 1)} spare`
              : hasRemX
                ? `${formatDimension(sub.remainderX_m, u, 1)} spare width`
                : hasRemY
                  ? `${formatDimension(sub.remainderY_m, u, 1)} spare height`
                  : "Exact fit";

          return (
            <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl px-3 py-2 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#14261C]">
                  {sub.cellCount} plants
                </span>
                {comp && comp.gainPct !== 0 && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      comp.gainPct > 0
                        ? "bg-[#1F7A4C] text-white"
                        : "bg-[#FEF3C7] text-[#B45309]"
                    }`}
                  >
                    {comp.gainPct > 0 ? "+" : ""}
                    {comp.gainPct.toFixed(1)}% vs Sq
                    {deltaVsSq !== 0
                      ? ` (${deltaVsSq > 0 ? "+" : ""}${deltaVsSq})`
                      : ""}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#4A6355]">
                {isHexLayout ? (
                  <>
                    Staggered hex ({sub.rows} rows · {sub.cols} cols)
                    {tile.subdivision.mode === "center_gap" && ` • ${spareLabel}`}
                  </>
                ) : (
                  <>
                    {sub.rows} rows × {sub.cols} cols
                    {tile.subdivision.mode === "center_gap" && ` • ${spareLabel}`}
                  </>
                )}
              </div>
              {tile.cellOverrides && Object.keys(tile.cellOverrides).length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {summarizeBedCells(sub.cells, tile.cellOverrides, tile.style).map(
                    (g) => (
                      <span
                        key={g.groupKey}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/90 border border-[#D1E7D8] text-[10px] font-medium text-[#14261C]"
                      >
                        <span
                          className="w-2 h-2 rounded-xs border shrink-0"
                          style={{
                            backgroundColor: g.fillColor,
                            borderColor: g.borderColor,
                          }}
                        />
                        {g.label}: {g.count}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })()}

        <button
          type="button"
          onClick={() => setCalculatorsModalOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-[#1F7A4C] bg-white hover:bg-[#ECF7F0] border border-[#B8DEC6] rounded-lg cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5" />
          Soil & Drip Calc (This Bed)
        </button>
      </section>
      )}

      {inspectorTab === "schedule" && (
        <section className="flex flex-col gap-3 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Planted Date
              </label>
              <input
                type="date"
                value={tile.plantedAt ?? ""}
                onChange={(e) =>
                  updateTile(tile.id, { plantedAt: e.target.value || undefined })
                }
                className="w-full px-2 py-1.5 text-[11px] bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Target Harvest
              </label>
              <input
                type="date"
                value={tile.expectedHarvestAt ?? ""}
                onChange={(e) =>
                  updateTile(tile.id, {
                    expectedHarvestAt: e.target.value || undefined,
                  })
                }
                className="w-full px-2 py-1.5 text-[11px] bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Bed Notes
            </label>
            <textarea
              rows={4}
              value={tile.notes ?? ""}
              onChange={(e) =>
                updateTile(tile.id, { notes: e.target.value || undefined })
              }
              placeholder="e.g., Drip line installed; add compost before transplanting..."
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] placeholder:text-[#4A6355]/60 focus:outline-none focus:border-[#1F7A4C] resize-y"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              updateTile(tile.id, {
                status: "active",
                plantedAt: new Date().toISOString().slice(0, 10),
              })
            }
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#1F7A4C] bg-[#ECF7F0] hover:bg-[#DDF2E5] border border-[#B8DEC6] rounded-lg cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Mark Planted Today
          </button>
        </section>
      )}

      {inspectorTab === "neighbors" && (
        <section className="flex flex-col gap-3 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14261C]">
              Add Neighbor Bed
            </span>
            <span className="text-[10px] text-[#4A6355]">
              Default:{" "}
              {formatDimension(
                getEffectiveDefaultTile(farm).width_m,
                getEffectiveDefaultTile(farm).displayUnit
              )}{" "}
              ×{" "}
              {formatDimension(
                getEffectiveDefaultTile(farm).height_m,
                getEffectiveDefaultTile(farm).displayUnit
              )}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => addTileOnEdge(tile.id, "north")}
              className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-white hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#1F7A4C]" /> N
            </button>
            <button
              type="button"
              onClick={() => addTileOnEdge(tile.id, "south")}
              className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-white hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5 text-[#1F7A4C]" /> S
            </button>
            <button
              type="button"
              onClick={() => addTileOnEdge(tile.id, "east")}
              className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-white hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5 text-[#1F7A4C]" /> E
            </button>
            <button
              type="button"
              onClick={() => addTileOnEdge(tile.id, "west")}
              className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-white hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#1F7A4C]" /> W
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Alignment
              </label>
              <select
                value={edgeAlignment}
                onChange={(e) => setEdgeAlignment(e.target.value as EdgeAlignment)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              >
                {ALIGNMENTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Walkway ({u})
              </label>
              <NumericInput
                step="0.25"
                min={0}
                value={fromMeters(walkwayGap_m, u)}
                onChange={(v) => setWalkwayGap(toMeters(v, u))}
                className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#D1E7D8] grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                X Position ({u})
              </label>
              <NumericInput
                step="0.25"
                value={fromMeters(tile.x_m, u)}
                onChange={(val) => setCoord("x_m", val)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Y Position ({u})
              </label>
              <NumericInput
                step="0.25"
                value={fromMeters(tile.y_m, u)}
                onChange={(val) => setCoord("y_m", val)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
              />
            </div>
          </div>
        </section>
      )}

      {/* Footer Actions */}
      <section className="grid grid-cols-2 gap-2 pt-1 mt-auto border-t border-[#D1E7D8]">
        <button
          type="button"
          onClick={() => duplicateTile(tile.id)}
          className="inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[#14261C] bg-white hover:bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => deleteTile(tile.id)}
          className="inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[#DC2626] bg-white hover:bg-[#FEF2F2] border border-[#FECACA] rounded-lg cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </section>
    </aside>
  );
}
