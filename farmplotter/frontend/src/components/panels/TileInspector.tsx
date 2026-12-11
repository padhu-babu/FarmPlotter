import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Link2,
  Trash2,
} from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import {
  computeSubdivision,
  formatArea,
  formatDimension,
  fromMeters,
  toMeters,
} from "../../utils/geometry";
import { buildCropSummary } from "../../utils/svgExporter";
import type { EdgeAlignment, LengthUnit } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];
const ALIGNMENTS: { id: EdgeAlignment; label: string }[] = [
  { id: "start", label: "Start" },
  { id: "center", label: "Center" },
  { id: "end", label: "End" },
];

export function TileInspector() {
  const farm = useFarmStore((s) => s.farm);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const edgeAlignment = useFarmStore((s) => s.edgeAlignment);
  const walkwayGap_m = useFarmStore((s) => s.walkwayGap_m);

  const selectTile = useFarmStore((s) => s.selectTile);
  const updateTile = useFarmStore((s) => s.updateTile);
  const updateTileStyle = useFarmStore((s) => s.updateTileStyle);
  const addTileOnEdge = useFarmStore((s) => s.addTileOnEdge);
  const setEdgeAlignment = useFarmStore((s) => s.setEdgeAlignment);
  const setWalkwayGap = useFarmStore((s) => s.setWalkwayGap);
  const duplicateTile = useFarmStore((s) => s.duplicateTile);
  const deleteTile = useFarmStore((s) => s.deleteTile);

  const tile = farm.tiles.find((t) => t.id === selectedTileId) ?? null;

  if (!tile) {
    const summary = buildCropSummary(farm.tiles);
    const activeBeds = farm.tiles.filter((t) => t.status === "active").length;
    const plannedBeds = farm.tiles.filter((t) => t.status === "planned").length;
    const totalPlants = summary.reduce((acc, r) => acc + r.plantCount, 0);

    return (
      <aside className="print:hidden w-[320px] shrink-0 bg-white border-l border-[#D1E7D8] h-[calc(100vh-56px)] overflow-y-auto p-4 flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#14261C]">
            Farm Inventory Summary
          </h2>
          <p className="text-xs text-[#4A6355] mt-0.5">
            Click any bed on the map to inspect dimensions and spacing.
          </p>
        </div>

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
    <aside className="print:hidden w-[320px] shrink-0 bg-white border-l border-[#D1E7D8] h-[calc(100vh-56px)] overflow-y-auto p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#14261C]">Tile Inspector</h2>
        <button
          type="button"
          onClick={() => selectTile(null)}
          className="text-xs text-[#4A6355] hover:text-[#1F7A4C] cursor-pointer"
        >
          Farm Summary
        </button>
      </div>

      {/* 1. Identity & Status */}
      <section className="flex flex-col gap-2.5 bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
        <input
          type="text"
          aria-label="Tile name"
          value={tile.style.label}
          onChange={(e) => updateTileStyle(tile.id, { label: e.target.value })}
          className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
        />

        <div className="grid grid-cols-2 gap-1 bg-white border border-[#D1E7D8] rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => updateTile(tile.id, { status: "active" })}
            className={`py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              tile.status === "active"
                ? "bg-[#1F7A4C] text-white"
                : "text-[#4A6355] hover:text-[#14261C]"
            }`}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => updateTile(tile.id, { status: "planned" })}
            className={`py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              tile.status === "planned"
                ? "bg-[#FEF3C7] text-[#B45309]"
                : "text-[#4A6355] hover:text-[#14261C]"
            }`}
          >
            Planned
          </button>
        </div>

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
              className="w-full px-2 py-1 text-[11px] bg-white border border-[#D1E7D8] rounded-md text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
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
              className="w-full px-2 py-1 text-[11px] bg-white border border-[#D1E7D8] rounded-md text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
        </div>
      </section>

      {/* 2. Dimensions & Position */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14261C]">Dimensions</span>
          <select
            aria-label="Tile display unit"
            value={u}
            onChange={(e) =>
              updateTile(tile.id, { displayUnit: e.target.value as LengthUnit })
            }
            className="text-xs font-medium bg-[#F7FAF8] border border-[#D1E7D8] rounded-md px-2 py-0.5 text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
          >
            {UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Width ({u})
            </label>
            <input
              type="number"
              step="0.25"
              min="0.1"
              value={Number(fromMeters(tile.width_m, u).toFixed(2))}
              onChange={(e) => setDim("width_m", parseFloat(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Height ({u})
            </label>
            <input
              type="number"
              step="0.25"
              min="0.1"
              value={Number(fromMeters(tile.height_m, u).toFixed(2))}
              onChange={(e) => setDim("height_m", parseFloat(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              X ({u})
            </label>
            <input
              type="number"
              step="0.25"
              value={Number(fromMeters(tile.x_m, u).toFixed(2))}
              onChange={(e) => setCoord("x_m", parseFloat(e.target.value))}
              className="w-full px-2.5 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
              Y ({u})
            </label>
            <input
              type="number"
              step="0.25"
              value={Number(fromMeters(tile.y_m, u).toFixed(2))}
              onChange={(e) => setCoord("y_m", parseFloat(e.target.value))}
              className="w-full px-2.5 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
            />
          </div>
        </div>
      </section>

      {/* 3. Dual-Mode Subdivision */}
      <section className="flex flex-col gap-2.5 bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3">
        <span className="text-xs font-semibold text-[#14261C]">Subdivision</span>

        <div className="grid grid-cols-2 border-b border-[#D1E7D8] text-xs font-semibold">
          <button
            type="button"
            onClick={() =>
              updateTile(tile.id, {
                subdivision: { ...tile.subdivision, mode: "grid_count" },
              })
            }
            className={`pb-2 cursor-pointer border-b-2 transition-colors ${
              tile.subdivision.mode === "grid_count"
                ? "border-[#1F7A4C] text-[#1F7A4C]"
                : "border-transparent text-[#4A6355]"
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
            className={`pb-2 cursor-pointer border-b-2 transition-colors ${
              tile.subdivision.mode === "center_gap"
                ? "border-[#1F7A4C] text-[#1F7A4C]"
                : "border-transparent text-[#4A6355]"
            }`}
          >
            Center Gap
          </button>
        </div>

        {tile.subdivision.mode === "grid_count" ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                Rows
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={tile.subdivision.gridCount.rows}
                onChange={(e) => {
                  const rows = Math.max(1, parseInt(e.target.value || "1", 10));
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
              <input
                type="number"
                min={1}
                max={200}
                value={tile.subdivision.gridCount.cols}
                onChange={(e) => {
                  const cols = Math.max(1, parseInt(e.target.value || "1", 10));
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
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-1.5 items-end">
              <div>
                <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                  Gap X ({gapUnit})
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.1"
                  value={Number(
                    fromMeters(tile.subdivision.centerGap.gapX_m, gapUnit).toFixed(2)
                  )}
                  onChange={(e) => setGap("gapX_m", parseFloat(e.target.value))}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                  Gap Y ({gapUnit})
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.1"
                  value={Number(
                    fromMeters(tile.subdivision.centerGap.gapY_m, gapUnit).toFixed(2)
                  )}
                  onChange={(e) => setGap("gapY_m", parseFloat(e.target.value))}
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

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-[#4A6355] mb-0.5">
                  Edge Margin
                </label>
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
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={Number(
                      fromMeters(
                        tile.subdivision.centerGap.customMargin_m,
                        gapUnit
                      ).toFixed(2)
                    )}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isFinite(val) || val < 0) return;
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
        )}

        <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#14261C]">
          {sub.rows} × {sub.cols} = <strong>{sub.cellCount} plants</strong>
          {tile.subdivision.mode === "center_gap" && (
            <span className="text-[#4A6355]">
              {" "}
              • Rem {formatDimension(sub.remainderX_m, u, 1)} ×{" "}
              {formatDimension(sub.remainderY_m, u, 1)}
            </span>
          )}
        </div>
      </section>

      {/* 4. Four-Edge Add Bar */}
      <section className="flex flex-col gap-2 pt-1 border-t border-[#D1E7D8]">
        <span className="text-xs font-semibold text-[#14261C]">
          Add Neighbor Tile
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => addTileOnEdge(tile.id, "north")}
            className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-[#F7FAF8] hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#1F7A4C]" /> N
          </button>
          <button
            type="button"
            onClick={() => addTileOnEdge(tile.id, "south")}
            className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-[#F7FAF8] hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#1F7A4C]" /> S
          </button>
          <button
            type="button"
            onClick={() => addTileOnEdge(tile.id, "east")}
            className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-[#F7FAF8] hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5 text-[#1F7A4C]" /> E
          </button>
          <button
            type="button"
            onClick={() => addTileOnEdge(tile.id, "west")}
            className="flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-[#F7FAF8] hover:bg-[#ECF7F0] border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-lg text-[#14261C] cursor-pointer"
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
              className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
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
            <input
              type="number"
              step="0.25"
              min="0"
              value={Number(fromMeters(walkwayGap_m, u).toFixed(2))}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v >= 0) setWalkwayGap(toMeters(v, u));
              }}
              className="w-full px-2 py-1 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C]"
            />
          </div>
        </div>
      </section>

      {/* 5. Actions */}
      <section className="flex flex-col gap-2 pt-2 border-t border-[#D1E7D8]">
        {tile.status === "planned" && (
          <button
            type="button"
            onClick={() => updateTile(tile.id, { status: "active" })}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-lg cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Promote to Active
          </button>
        )}
        <div className="grid grid-cols-2 gap-2">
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
        </div>
      </section>
    </aside>
  );
}
