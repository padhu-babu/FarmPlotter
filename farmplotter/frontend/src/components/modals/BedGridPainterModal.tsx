import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Eraser,
  Grid3X3,
  Paintbrush,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import { CROP_CATALOG, type CropCatalogItem } from "../../data/cropCatalog";
import { BOTANICAL_SWATCHES } from "../../utils/colorPresets";
import { getCropIconDataUri } from "../../utils/cropIcons";
import {
  cellOverrideKey,
  computeSubdivision,
  formatDimension,
  getHexVertices,
} from "../../utils/geometry";
import {
  applyStarterPattern,
  applyStampToKeys,
  cropStampFromTileStyle,
  getBoxCellKeys,
  getColCellKeys,
  getRowCellKeys,
  makeStampFromColor,
  replaceCropGroup,
  resolveCellAppearance,
  summarizeBedCells,
  type CropStampValue,
  type GestureScope,
  type PaintStamp,
  type StarterPattern,
} from "../../utils/bedPainter";
import type { CellOverride } from "../../types/farm";

const QUICK_VOID_STAMP: PaintStamp = { kind: "void" };
const QUICK_RESET_STAMP: PaintStamp = { kind: "reset" };

export function BedGridPainterModal() {
  const open = useFarmStore((s) => s.bedPainterModalOpen);
  const setOpen = useFarmStore((s) => s.setBedPainterModalOpen);
  const tourOpen = useFarmStore((s) => s.tourOpen);
  const farm = useFarmStore((s) => s.farm);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const updateTileCellOverrides = useFarmStore((s) => s.updateTileCellOverrides);

  const tile = useMemo(
    () => farm.tiles.find((t) => t.id === selectedTileId) ?? null,
    [farm.tiles, selectedTileId]
  );

  const sub = useMemo(() => (tile ? computeSubdivision(tile) : null), [tile]);

  const [draftState, setDraftState] = useState<{
    current: Record<string, CellOverride>;
    past: Record<string, CellOverride>[];
  }>({ current: {}, past: [] });
  const draft = draftState.current;
  const pastDrafts = draftState.past;
  const [scope, setScope] = useState<GestureScope>("brush");
  const [activeCrop, setActiveCrop] = useState<CropStampValue>({
    kind: "crop",
    label: "Roma Tomatoes",
    fillColor: "#FEECEB",
    borderColor: "#E5534B",
    iconId: "openmoji:tomato",
  });
  const [stampKind, setStampKind] = useState<"crop" | "void" | "reset">("crop");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [hoverTarget, setHoverTarget] = useState<{ row: number; col: number } | null>(null);
  const [hoverHeader, setHoverHeader] = useState<{ type: "row" | "col"; index: number } | null>(
    null
  );

  const anchorCellRef = useRef<{ row: number; col: number } | null>(null);
  const anchorHeaderRef = useRef<{ type: "row" | "col"; index: number } | null>(null);
  const strokeRef = useRef<{
    active: boolean;
    stamp: PaintStamp;
    paintedKeys: Set<string>;
  }>({ active: false, stamp: { kind: "void" }, paintedKeys: new Set() });

  const activeStamp: PaintStamp = useMemo(() => {
    if (stampKind === "void") return QUICK_VOID_STAMP;
    if (stampKind === "reset") return QUICK_RESET_STAMP;
    return activeCrop;
  }, [stampKind, activeCrop]);

  // Reset modal working state whenever opened for a tile
  useEffect(() => {
    if (!open || !tile) return;
    setDraftState({
      current: tile.cellOverrides ? { ...tile.cellOverrides } : {},
      past: [],
    });
    setScope("brush");
    setActiveCrop(cropStampFromTileStyle(tile.style));
    setStampKind("crop");
    setCatalogOpen(false);
    setCatalogQuery("");
    setHoverTarget(null);
    setHoverHeader(null);
    anchorCellRef.current = null;
    anchorHeaderRef.current = null;
    strokeRef.current = { active: false, stamp: { kind: "void" }, paintedKeys: new Set() };
  }, [open, tile?.id]);

  const commitDraft = useCallback(
    (updater: (prev: Record<string, CellOverride>) => Record<string, CellOverride>) => {
      setDraftState((state) => {
        const next = updater(state.current);
        if (next === state.current) return state;
        return {
          current: next,
          past: [...state.past.slice(-39), state.current],
        };
      });
    },
    []
  );

  const handleDraftUndo = useCallback(() => {
    setDraftState((state) => {
      if (state.past.length === 0) return state;
      return {
        current: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
      };
    });
  }, []);

  const handleApply = useCallback(() => {
    if (!tile) return;
    updateTileCellOverrides(tile.id, draft);
    setOpen(false);
  }, [tile, draft, updateTileCellOverrides, setOpen]);

  // Stop active pointer paint stroke anywhere on window
  useEffect(() => {
    if (!open) return;
    const stopStroke = () => {
      strokeRef.current.active = false;
      strokeRef.current.paintedKeys.clear();
    };
    window.addEventListener("pointerup", stopStroke);
    window.addEventListener("pointercancel", stopStroke);
    return () => {
      window.removeEventListener("pointerup", stopStroke);
      window.removeEventListener("pointercancel", stopStroke);
    };
  }, [open]);

  // Modal keyboard shortcuts: B/R/C scope, X carve, Cmd/Ctrl+Z draft undo, Cmd/Ctrl+Enter apply, Esc close
  useEffect(() => {
    if (!open || tourOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key === "Enter") {
        e.preventDefault();
        handleApply();
        return;
      }
      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleDraftUndo();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";
      if (isInput) return;

      const lower = e.key.toLowerCase();
      if (lower === "b") {
        e.preventDefault();
        setScope("brush");
      } else if (lower === "r") {
        e.preventDefault();
        setScope("row");
      } else if (lower === "c") {
        e.preventDefault();
        setScope("col");
      } else if (lower === "x") {
        e.preventDefault();
        setStampKind((k) => (k === "void" ? "crop" : "void"));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, tourOpen, setOpen, handleApply, handleDraftUndo]);

  const mixGroups = useMemo(() => {
    if (!tile || !sub) return [];
    return summarizeBedCells(sub.cells, draft, tile.style);
  }, [tile, sub, draft]);

  // Quick-stamp crop options: current bed base crop + bed mix crops + other farm bed crops
  const quickCrops = useMemo<CropStampValue[]>(() => {
    if (!tile) return [];
    const seen = new Set<string>();
    const list: CropStampValue[] = [];

    const addCrop = (item: CropStampValue) => {
      const k = `${item.label.trim().toLowerCase()}::${item.borderColor.toUpperCase()}::${item.iconId}`;
      if (seen.has(k)) return;
      seen.add(k);
      list.push(item);
    };

    addCrop(cropStampFromTileStyle(tile.style));
    for (const g of mixGroups) {
      if (g.kind === "crop" && g.iconId) {
        addCrop({
          kind: "crop",
          label: g.label,
          fillColor: g.fillColor,
          borderColor: g.borderColor,
          iconId: g.iconId,
        });
      }
    }
    for (const other of farm.tiles) {
      addCrop(cropStampFromTileStyle(other.style));
      if (other.cellOverrides) {
        for (const ov of Object.values(other.cellOverrides)) {
          if (ov.kind === "crop" && ov.label && ov.borderColor && ov.fillColor) {
            addCrop({
              kind: "crop",
              label: ov.label,
              fillColor: ov.fillColor,
              borderColor: ov.borderColor,
              iconId: ov.iconId || "openmoji:seedling",
            });
          }
        }
      }
    }
    return list.slice(0, 8);
  }, [tile, mixGroups, farm.tiles]);

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    const matches = q
      ? CROP_CATALOG.filter((item) => item.keywords.some((k) => k.includes(q)))
      : CROP_CATALOG;
    return matches.slice(0, 24);
  }, [catalogQuery]);

  if (!open || !tile || !sub) return null;

  const totalCells = sub.cells.length;
  const plantedCount = mixGroups
    .filter((g) => g.kind === "crop")
    .reduce((acc, g) => acc + g.count, 0);
  const voidCount = totalCells - plantedCount;
  const bedDimText = `${formatDimension(tile.width_m, tile.displayUnit)} × ${formatDimension(
    tile.height_m,
    tile.displayUnit
  )}`;

  // Geometry transform to cleanly zoom the bed inside an SVG canvas with edge R/C headers
  const leftMargin = 42;
  const topMargin = 32;
  const rightPad = 14;
  const bottomPad = 14;
  const maxContentW = 540;
  const maxContentH = 380;
  const scale = Math.min(
    maxContentW / Math.max(0.2, tile.width_m),
    maxContentH / Math.max(0.2, tile.height_m)
  );
  const bedW = tile.width_m * scale;
  const bedH = tile.height_m * scale;
  const svgW = leftMargin + bedW + rightPad;
  const svgH = topMargin + bedH + bottomPad;

  // Compute unique row & column header pill positions straight from lattice cells
  const rowHeaders = Array.from({ length: sub.rows }, (_, r) => {
    const rowCells = sub.cells.filter((c) => c.row === r);
    const avgCy =
      rowCells.length > 0
        ? rowCells.reduce((s, c) => s + c.cy_m, 0) / rowCells.length
        : ((r + 0.5) / Math.max(1, sub.rows)) * tile.height_m;
    return { row: r, y: topMargin + avgCy * scale };
  });

  const colHeaders = Array.from({ length: sub.cols }, (_, c) => {
    const colCells = sub.cells.filter((cell) => cell.col === c);
    const avgCx =
      colCells.length > 0
        ? colCells.reduce((s, cell) => s + cell.cx_m, 0) / colCells.length
        : ((c + 0.5) / Math.max(1, sub.cols)) * tile.width_m;
    return { col: c, x: leftMargin + avgCx * scale };
  });

  const pickKeysForCell = (
    row: number,
    col: number,
    shiftKey: boolean,
    forceScope?: GestureScope
  ): string[] => {
    const effScope = forceScope ?? scope;
    if (shiftKey && anchorCellRef.current && effScope === "brush") {
      return getBoxCellKeys(
        sub.cells,
        anchorCellRef.current.row,
        anchorCellRef.current.col,
        row,
        col
      );
    }
    if (effScope === "row") return getRowCellKeys(sub.cells, row);
    if (effScope === "col") return getColCellKeys(sub.cells, col);
    return [cellOverrideKey(row, col)];
  };

  const handleCellPointerDown = (
    e: React.PointerEvent,
    row: number,
    col: number
  ) => {
    e.preventDefault();
    const isCarveClick = e.altKey || e.button === 2;
    const strokeStamp: PaintStamp = isCarveClick ? QUICK_VOID_STAMP : activeStamp;
    const keys = pickKeysForCell(row, col, e.shiftKey);
    anchorCellRef.current = { row, col };

    strokeRef.current = {
      active: true,
      stamp: strokeStamp,
      paintedKeys: new Set(keys),
    };
    commitDraft((prev) => applyStampToKeys(prev, keys, strokeStamp, tile.style));
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!strokeRef.current.active) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const targetEl = el?.closest("[data-cell-row][data-cell-col]") as HTMLElement | null;
    if (!targetEl) return;

    const r = Number(targetEl.dataset.cellRow);
    const c = Number(targetEl.dataset.cellCol);
    if (Number.isNaN(r) || Number.isNaN(c)) return;

    setHoverTarget({ row: r, col: c });
    const keys = pickKeysForCell(r, c, false);
    const freshKeys = keys.filter((k) => !strokeRef.current.paintedKeys.has(k));
    if (freshKeys.length === 0) return;

    freshKeys.forEach((k) => strokeRef.current.paintedKeys.add(k));
    const strokeStamp = strokeRef.current.stamp;
    // Update current stroke smoothly without pushing extra undo entries per cell
    setDraftState((state) => {
      const next = applyStampToKeys(state.current, freshKeys, strokeStamp, tile.style);
      return next === state.current ? state : { ...state, current: next };
    });
  };

  const handleRowHeaderClick = (e: React.MouseEvent, row: number) => {
    const stamp = e.altKey ? QUICK_VOID_STAMP : activeStamp;
    let keys: string[] = [];
    if (e.shiftKey && anchorHeaderRef.current?.type === "row") {
      const start = Math.min(anchorHeaderRef.current.index, row);
      const end = Math.max(anchorHeaderRef.current.index, row);
      for (let r = start; r <= end; r++) {
        keys = keys.concat(getRowCellKeys(sub.cells, r));
      }
    } else {
      keys = getRowCellKeys(sub.cells, row);
    }
    anchorHeaderRef.current = { type: "row", index: row };
    commitDraft((prev) => applyStampToKeys(prev, keys, stamp, tile.style));
  };

  const handleColHeaderClick = (e: React.MouseEvent, col: number) => {
    const stamp = e.altKey ? QUICK_VOID_STAMP : activeStamp;
    let keys: string[] = [];
    if (e.shiftKey && anchorHeaderRef.current?.type === "col") {
      const start = Math.min(anchorHeaderRef.current.index, col);
      const end = Math.max(anchorHeaderRef.current.index, col);
      for (let c = start; c <= end; c++) {
        keys = keys.concat(getColCellKeys(sub.cells, c));
      }
    } else {
      keys = getColCellKeys(sub.cells, col);
    }
    anchorHeaderRef.current = { type: "col", index: col };
    commitDraft((prev) => applyStampToKeys(prev, keys, stamp, tile.style));
  };

  const handleSelectCatalogCrop = (item: CropCatalogItem) => {
    setActiveCrop({
      kind: "crop",
      label: item.name,
      borderColor: item.defaultBorder,
      fillColor: item.defaultFill,
      iconId: item.iconId,
    });
    setStampKind("crop");
    setCatalogOpen(false);
    setCatalogQuery("");
  };

  const isCellHighlighted = (row: number, col: number) => {
    if (hoverHeader?.type === "row" && hoverHeader.index === row) return true;
    if (hoverHeader?.type === "col" && hoverHeader.index === col) return true;
    if (!hoverTarget) return false;
    if (scope === "row") return hoverTarget.row === row;
    if (scope === "col") return hoverTarget.col === col;
    return hoverTarget.row === row && hoverTarget.col === col;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit Bed Grid: ${tile.style.label}`}
        className="w-full max-w-5xl max-h-[92vh] bg-white border border-[#E2ECE6] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#E2ECE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#EFF4F1] border border-[#E2ECE6] text-[#1F7A4C] flex items-center justify-center shrink-0">
              <Grid3X3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14261C] truncate">
                Edit Bed Grid — {tile.style.label}
              </h2>
              <p className="text-[11px] text-[#4A6355] truncate">
                {bedDimText} • {sub.rows} rows × {sub.cols} cols ({plantedCount} planted
                {voidCount > 0 ? `, ${voidCount} path/void` : ""})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Bed Grid Painter"
            className="p-1.5 rounded-lg text-[#4A6355] hover:text-[#14261C] hover:bg-[#F6F9F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.4fr_1fr]">
          {/* Left Zoomed Matrix Canvas */}
          <div
            data-tour="bed-grid-modal-grid"
            className="p-3 sm:p-5 bg-[#F8FBF9] border-b lg:border-b-0 lg:border-r border-[#E2ECE6] flex flex-col items-center justify-center gap-2.5"
            onContextMenu={(e) => e.preventDefault()}
          >
            {totalCells > 600 && (
              <div className="w-full px-3 py-1.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[11px] text-[#92400E]">
                Dense bed ({totalCells} cells): click <b>R</b>/<b>C</b> headers or use 1-Click
                Starters for smooth editing.
              </div>
            )}

            <div className="w-full flex items-center justify-center overflow-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full max-w-[600px] h-auto select-none touch-none"
                onPointerMove={handleSvgPointerMove}
                onPointerLeave={() => {
                  setHoverTarget(null);
                  setHoverHeader(null);
                }}
              >
                <defs>
                  <pattern
                    id="painter-void-hatch"
                    width="6"
                    height="6"
                    patternTransform="rotate(-45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="6"
                      stroke="#94A3B8"
                      strokeWidth="1.4"
                      strokeOpacity="0.45"
                    />
                  </pattern>
                </defs>

                {/* Column header pills C1..Cn */}
                {colHeaders.map((ch) => {
                  const isHovered = hoverHeader?.type === "col" && hoverHeader.index === ch.col;
                  const label = `C${ch.col + 1}`;
                  const pillW = Math.min(34, Math.max(20, (bedW / Math.max(1, sub.cols)) * 0.8));
                  return (
                    <g
                      key={label}
                      className="cursor-pointer"
                      onPointerEnter={() => setHoverHeader({ type: "col", index: ch.col })}
                      onPointerLeave={() => setHoverHeader(null)}
                      onClick={(e) => handleColHeaderClick(e, ch.col)}
                    >
                      <title>{`Click to fill Column ${ch.col + 1} (Shift+click for range)`}</title>
                      <rect
                        x={ch.x - pillW / 2}
                        y={4}
                        width={pillW}
                        height={20}
                        rx={5}
                        fill={isHovered ? "#1F7A4C" : "#FFFFFF"}
                        stroke={isHovered ? "#1F7A4C" : "#D1E7D8"}
                        strokeWidth={1}
                      />
                      <text
                        x={ch.x}
                        y={17.5}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={600}
                        fill={isHovered ? "#FFFFFF" : "#4A6355"}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {/* Row header pills R1..Rn */}
                {rowHeaders.map((rh) => {
                  const isHovered = hoverHeader?.type === "row" && hoverHeader.index === rh.row;
                  const label = `R${rh.row + 1}`;
                  return (
                    <g
                      key={label}
                      className="cursor-pointer"
                      onPointerEnter={() => setHoverHeader({ type: "row", index: rh.row })}
                      onPointerLeave={() => setHoverHeader(null)}
                      onClick={(e) => handleRowHeaderClick(e, rh.row)}
                    >
                      <title>{`Click to fill Row ${rh.row + 1} (Shift+click for range)`}</title>
                      <rect
                        x={4}
                        y={rh.y - 10}
                        width={30}
                        height={20}
                        rx={5}
                        fill={isHovered ? "#1F7A4C" : "#FFFFFF"}
                        stroke={isHovered ? "#1F7A4C" : "#D1E7D8"}
                        strokeWidth={1}
                      />
                      <text
                        x={19}
                        y={rh.y + 3.5}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={600}
                        fill={isHovered ? "#FFFFFF" : "#4A6355"}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {/* Bed Outer Boundary */}
                <rect
                  x={leftMargin}
                  y={topMargin}
                  width={bedW}
                  height={bedH}
                  rx={8}
                  fill="#FFFFFF"
                  stroke={tile.style.borderColor}
                  strokeWidth={2}
                />

                {/* Cells (Square & Hexagonal) */}
                {sub.cells.map((cell) => {
                  const key = cellOverrideKey(cell.row, cell.col);
                  const app = resolveCellAppearance(cell, draft, tile.style);
                  const highlighted = isCellHighlighted(cell.row, cell.col);

                  const rx = leftMargin + cell.x_m * scale;
                  const ry = topMargin + cell.y_m * scale;
                  const rw = cell.w_m * scale;
                  const rh = cell.h_m * scale;
                  const cx = leftMargin + cell.cx_m * scale;
                  const cy = topMargin + cell.cy_m * scale;
                  const iconSz = Math.min(24, Math.max(10, Math.min(rw, rh) * 0.54));

                  const hexPts = cell.isHex
                    ? getHexVertices(
                        cx,
                        cy,
                        Math.max(
                          4,
                          cell.hexRadius_m ? cell.hexRadius_m * scale : Math.min(rw, rh) * 0.48
                        ),
                        cell.hexOrientation ?? "pointy"
                      )
                        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                        .join(" ")
                    : null;

                  return (
                    <g
                      key={key}
                      data-cell-row={cell.row}
                      data-cell-col={cell.col}
                      className="cursor-crosshair"
                      onPointerEnter={() => setHoverTarget({ row: cell.row, col: cell.col })}
                      onPointerDown={(e) => handleCellPointerDown(e, cell.row, cell.col)}
                    >
                      <title>{`R${cell.row + 1} C${cell.col + 1} • ${app.label}`}</title>

                      {hexPts ? (
                        <polygon
                          points={hexPts}
                          fill={
                            app.kind === "void" ? "url(#painter-void-hatch)" : app.fillColor
                          }
                          stroke={highlighted ? "#1F7A4C" : app.borderColor}
                          strokeOpacity={highlighted ? 1 : app.kind === "void" ? 0.55 : 0.45}
                          strokeWidth={highlighted ? 2 : 1}
                          strokeDasharray={app.kind === "void" ? "3,2" : undefined}
                        />
                      ) : (
                        <rect
                          x={rx + 1}
                          y={ry + 1}
                          width={Math.max(2, rw - 2)}
                          height={Math.max(2, rh - 2)}
                          rx={4}
                          fill={
                            app.kind === "void" ? "url(#painter-void-hatch)" : app.fillColor
                          }
                          stroke={highlighted ? "#1F7A4C" : app.borderColor}
                          strokeOpacity={highlighted ? 1 : app.kind === "void" ? 0.55 : 0.45}
                          strokeWidth={highlighted ? 2 : 1}
                          strokeDasharray={app.kind === "void" ? "3,2" : undefined}
                        />
                      )}

                      {app.kind === "crop" && Math.min(rw, rh) >= 16 && (
                        <image
                          href={getCropIconDataUri(app.iconId)}
                          x={cx - iconSz / 2}
                          y={cy - iconSz / 2}
                          width={iconSz}
                          height={iconSz}
                          pointerEvents="none"
                        />
                      )}
                      {app.kind === "crop" && Math.min(rw, rh) < 16 && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={Math.max(2, Math.min(rw, rh) * 0.16)}
                          fill={app.borderColor}
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="text-[11px] text-[#4A6355] text-center leading-snug">
              Click <b>R</b>/<b>C</b> headers for strips • Drag freehand • <b>Shift+Click</b> for box •{" "}
              <b>Alt+Click</b> or <b>Right-click</b> to carve Path / Void
            </p>
          </div>

          {/* Right Control Rail: 3 Minimal Cards */}
          <div className="p-4 flex flex-col gap-3 bg-white">
            {/* Card 1: Stamp Tool */}
            <section className="bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355]">
                  1. Stamp Tool
                </span>
                <button
                  type="button"
                  onClick={() => setCatalogOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F7A4C] hover:underline cursor-pointer"
                >
                  <Search className="w-3 h-3" />
                  {catalogOpen ? "Hide Catalog" : `Pick Any Crop (${CROP_CATALOG.length})`}
                </button>
              </div>

              {catalogOpen && (
                <div className="bg-white border border-[#D1E7D8] rounded-xl p-2 flex flex-col gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={catalogQuery}
                    onChange={(e) => setCatalogQuery(e.target.value)}
                    placeholder="Search tomato, basil, marigold, corn..."
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E2ECE6] rounded-lg focus:outline-none focus:border-[#1F7A4C]"
                  />
                  <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1">
                    {filteredCatalog.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectCatalogCrop(item)}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-[#ECF7F0] text-left text-xs text-[#14261C] cursor-pointer"
                      >
                        <img
                          src={getCropIconDataUri(item.iconId)}
                          alt=""
                          className="w-4 h-4 shrink-0"
                        />
                        <span className="truncate">{item.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Crops + Path/Void + Reset Cell */}
              <div className="grid grid-cols-2 gap-1.5">
                {quickCrops.map((crop) => {
                  const selected =
                    stampKind === "crop" &&
                    activeCrop.label === crop.label &&
                    activeCrop.borderColor.toUpperCase() === crop.borderColor.toUpperCase() &&
                    activeCrop.iconId === crop.iconId;
                  return (
                    <button
                      key={`${crop.label}-${crop.borderColor}-${crop.iconId}`}
                      type="button"
                      onClick={() => {
                        setActiveCrop(crop);
                        setStampKind("crop");
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 text-left cursor-pointer transition-all ${
                        selected
                          ? "bg-[#1F7A4C] text-white border-[#1F7A4C] font-semibold"
                          : "bg-white text-[#14261C] border-[#E2ECE6] hover:border-[#1F7A4C]"
                      }`}
                    >
                      <img
                        src={getCropIconDataUri(crop.iconId)}
                        alt=""
                        className="w-4 h-4 shrink-0"
                      />
                      <span className="truncate flex-1">{crop.label}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: crop.borderColor }}
                      />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setStampKind("void")}
                  className={`px-2 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 cursor-pointer transition-all ${
                    stampKind === "void"
                      ? "bg-[#14261C] text-white border-[#14261C] font-semibold"
                      : "bg-white text-[#14261C] border-dashed border-[#94A3B8] hover:border-[#14261C]"
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                  <span>Path / Void (X)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStampKind("reset")}
                  className={`px-2 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 cursor-pointer transition-all ${
                    stampKind === "reset"
                      ? "bg-[#4A6355] text-white border-[#4A6355] font-semibold"
                      : "bg-white text-[#4A6355] border-[#E2ECE6] hover:border-[#4A6355]"
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset to Base</span>
                </button>
              </div>

              {/* Compact Stamp Swatches (visible when crop stamp is selected) */}
              {stampKind === "crop" && (
                <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[#4A6355] mr-0.5">Color:</span>
                  {BOTANICAL_SWATCHES.map((sw) => {
                    const isSwSelected =
                      activeCrop.borderColor.toUpperCase() === sw.border.toUpperCase();
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        title={sw.name}
                        onClick={() =>
                          setActiveCrop((c) => makeStampFromColor(c, sw.border, sw.fill))
                        }
                        className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                          isSwSelected ? "ring-2 ring-offset-1 ring-[#1F7A4C]" : "border-black/15"
                        }`}
                        style={{ backgroundColor: sw.border }}
                      />
                    );
                  })}
                  <label
                    title="Pick custom stamp color"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-[#E2ECE6] bg-white text-[11px] text-[#4A6355] hover:border-[#1F7A4C] cursor-pointer"
                  >
                    <Palette className="w-3 h-3" />
                    <input
                      type="color"
                      value={activeCrop.borderColor}
                      onChange={(e) => {
                        const border = e.target.value.toUpperCase();
                        setActiveCrop((c) => makeStampFromColor(c, border));
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Card 2: Gesture Scope */}
            <section className="bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3 flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355]">
                2. Gesture Scope
              </span>
              <div className="grid grid-cols-3 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5">
                {(
                  [
                    { id: "brush", label: "Brush (B)" },
                    { id: "row", label: "Row (R)" },
                    { id: "col", label: "Col (C)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScope(item.id)}
                    className={`py-1.5 text-xs rounded-md cursor-pointer transition-all inline-flex items-center justify-center gap-1 ${
                      scope === item.id
                        ? "bg-white text-[#14261C] font-semibold shadow-xs"
                        : "text-[#4A6355] font-medium hover:text-[#14261C]"
                    }`}
                  >
                    {item.id === "brush" && <Paintbrush className="w-3 h-3" />}
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Card 3: 1-Click Starters & Crop Swap */}
            <section className="bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355]">
                  3. Starters &amp; Crop Mix
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#1F7A4C]" />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "strips", label: "Row Strips" },
                    { id: "ring", label: "Border Ring" },
                    { id: "checker", label: "Checker" },
                    { id: "lshape", label: "L-Shape Bed" },
                  ] as { id: StarterPattern; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      commitDraft((prev) =>
                        applyStarterPattern(
                          prev,
                          sub.cells,
                          sub.rows,
                          sub.cols,
                          p.id,
                          activeStamp,
                          tile.style
                        )
                      )
                    }
                    className="px-2.5 py-1 rounded-md border border-[#E2ECE6] bg-white hover:border-[#1F7A4C] text-xs font-medium text-[#14261C] cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Mix Summary with 1-click crop swap */}
              <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
                {mixGroups.map((g) => (
                  <div
                    key={g.groupKey}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2ECE6] text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-sm border shrink-0"
                        style={{
                          backgroundColor: g.fillColor,
                          borderColor: g.borderColor,
                        }}
                      />
                      <span className="font-medium text-[#14261C] truncate">
                        {g.label}
                        {g.isBase ? " (Base)" : ""}
                      </span>
                      <span className="text-[#4A6355] shrink-0">· {g.count}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        commitDraft((prev) =>
                          replaceCropGroup(
                            prev,
                            sub.cells,
                            g.groupKey,
                            activeStamp,
                            tile.style
                          )
                        )
                      }
                      className="text-[11px] font-semibold text-[#1F7A4C] hover:underline shrink-0 cursor-pointer"
                    >
                      Replace →
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#E2ECE6] bg-[#F6F9F7] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pastDrafts.length === 0}
              onClick={handleDraftUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2ECE6] bg-white text-xs font-medium text-[#14261C] hover:bg-[#EFF4F1] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo ({pastDrafts.length})
            </button>
            <button
              type="button"
              disabled={Object.keys(draft).length === 0}
              onClick={() => commitDraft(() => ({}))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2ECE6] bg-white text-xs font-medium text-[#4A6355] hover:text-[#14261C] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-1.5 rounded-lg border border-[#E2ECE6] bg-white text-xs font-medium text-[#4A6355] hover:text-[#14261C] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-4 py-1.5 rounded-lg bg-[#1F7A4C] hover:bg-[#17603B] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
