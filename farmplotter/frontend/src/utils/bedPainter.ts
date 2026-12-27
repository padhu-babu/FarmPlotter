import { BOTANICAL_SWATCHES, tintHexWithWhite } from "./colorPresets";
import { cellOverrideKey, type ComputedCell } from "./geometry";
import type { CellOverride, Tile, TileStyle } from "../types/farm";

export interface CropStampValue {
  kind: "crop";
  label: string;
  fillColor: string;
  borderColor: string;
  iconId: string;
}

export type PaintStamp =
  | CropStampValue
  | { kind: "void" }
  | { kind: "reset" };

export type GestureScope = "brush" | "row" | "col";
export type StarterPattern = "strips" | "ring" | "checker" | "lshape";

export interface BedMixGroup {
  groupKey: string;
  kind: "crop" | "void";
  label: string;
  fillColor: string;
  borderColor: string;
  iconId?: string;
  count: number;
  isBase: boolean;
}

export function cropStampFromTileStyle(style: TileStyle): CropStampValue {
  return {
    kind: "crop",
    label: style.label.trim() || "Crop",
    fillColor: style.fillColor,
    borderColor: style.borderColor,
    iconId: style.iconId || "openmoji:seedling",
  };
}

export function matchesTileBaseStyle(
  stamp: CropStampValue,
  base: TileStyle
): boolean {
  const baseLabel = base.label.trim() || "Crop";
  const baseIcon = base.iconId || "openmoji:seedling";
  return (
    stamp.label.trim() === baseLabel &&
    stamp.fillColor.toUpperCase() === base.fillColor.toUpperCase() &&
    stamp.borderColor.toUpperCase() === base.borderColor.toUpperCase() &&
    stamp.iconId === baseIcon
  );
}

export function resolveCellAppearance(
  cell: Pick<ComputedCell, "row" | "col">,
  overrides: Tile["cellOverrides"] | undefined,
  base: TileStyle
): {
  kind: "crop" | "void";
  label: string;
  fillColor: string;
  borderColor: string;
  iconId: string;
  isOverridden: boolean;
} {
  const ov = overrides?.[cellOverrideKey(cell.row, cell.col)];
  if (ov?.kind === "void") {
    return {
      kind: "void",
      label: "Path / Void",
      fillColor: "#F1F5F3",
      borderColor: "#94A3B8",
      iconId: "",
      isOverridden: true,
    };
  }
  if (ov?.kind === "crop") {
    return {
      kind: "crop",
      label: ov.label?.trim() || base.label.trim() || "Crop",
      fillColor: ov.fillColor || base.fillColor,
      borderColor: ov.borderColor || base.borderColor,
      iconId: ov.iconId || base.iconId || "openmoji:seedling",
      isOverridden: true,
    };
  }
  return {
    kind: "crop",
    label: base.label.trim() || "Crop",
    fillColor: base.fillColor,
    borderColor: base.borderColor,
    iconId: base.iconId || "openmoji:seedling",
    isOverridden: false,
  };
}

export function applyStampToKeys(
  overrides: Record<string, CellOverride>,
  keys: string[],
  stamp: PaintStamp,
  baseStyle: TileStyle
): Record<string, CellOverride> {
  if (keys.length === 0) return overrides;
  const next = { ...overrides };
  let changed = false;

  for (const key of keys) {
    if (
      stamp.kind === "reset" ||
      (stamp.kind === "crop" && matchesTileBaseStyle(stamp, baseStyle))
    ) {
      if (key in next) {
        delete next[key];
        changed = true;
      }
      continue;
    }

    if (stamp.kind === "void") {
      if (next[key]?.kind !== "void") {
        next[key] = { kind: "void" };
        changed = true;
      }
      continue;
    }

    const prev = next[key];
    if (
      !prev ||
      prev.kind !== "crop" ||
      prev.label !== stamp.label ||
      prev.fillColor !== stamp.fillColor ||
      prev.borderColor !== stamp.borderColor ||
      prev.iconId !== stamp.iconId
    ) {
      next[key] = {
        kind: "crop",
        label: stamp.label,
        fillColor: stamp.fillColor,
        borderColor: stamp.borderColor,
        iconId: stamp.iconId,
      };
      changed = true;
    }
  }

  return changed ? next : overrides;
}

export function getRowCellKeys(cells: ComputedCell[], row: number): string[] {
  return cells
    .filter((c) => c.row === row)
    .map((c) => cellOverrideKey(c.row, c.col));
}

export function getColCellKeys(cells: ComputedCell[], col: number): string[] {
  return cells
    .filter((c) => c.col === col)
    .map((c) => cellOverrideKey(c.row, c.col));
}

export function getBoxCellKeys(
  cells: ComputedCell[],
  aRow: number,
  aCol: number,
  bRow: number,
  bCol: number
): string[] {
  const minR = Math.min(aRow, bRow);
  const maxR = Math.max(aRow, bRow);
  const minC = Math.min(aCol, bCol);
  const maxC = Math.max(aCol, bCol);
  return cells
    .filter(
      (c) => c.row >= minR && c.row <= maxR && c.col >= minC && c.col <= maxC
    )
    .map((c) => cellOverrideKey(c.row, c.col));
}

function getContrastingCompanionStamp(
  stamp: PaintStamp,
  baseStyle: TileStyle
): PaintStamp {
  if (stamp.kind === "void") return stamp;
  if (stamp.kind === "crop" && !matchesTileBaseStyle(stamp, baseStyle)) {
    return stamp;
  }
  const baseLabel = baseStyle.label.toLowerCase();
  if (baseLabel.includes("basil") || baseLabel.includes("herb")) {
    const swatch = BOTANICAL_SWATCHES[4];
    return {
      kind: "crop",
      label: "Marigold",
      fillColor: swatch.fill,
      borderColor: swatch.border,
      iconId: "openmoji:blossom",
    };
  }
  const swatch = BOTANICAL_SWATCHES[1];
  return {
    kind: "crop",
    label: "Sweet Basil",
    fillColor: swatch.fill,
    borderColor: swatch.border,
    iconId: "openmoji:herb",
  };
}

export function applyStarterPattern(
  overrides: Record<string, CellOverride>,
  cells: ComputedCell[],
  rows: number,
  cols: number,
  pattern: StarterPattern,
  activeStamp: PaintStamp,
  baseStyle: TileStyle
): Record<string, CellOverride> {
  if (cells.length === 0) return overrides;
  const companion = getContrastingCompanionStamp(activeStamp, baseStyle);

  if (pattern === "lshape") {
    const cutStartRow = rows >= 2 ? Math.floor(rows / 2) : rows;
    const cutStartCol = cols >= 2 ? Math.max(1, Math.ceil(cols * 0.65)) : cols;
    const voidKeys = cells
      .filter((c) => c.row >= cutStartRow && c.col >= cutStartCol)
      .map((c) => cellOverrideKey(c.row, c.col));
    return applyStampToKeys(overrides, voidKeys, { kind: "void" }, baseStyle);
  }

  const companionKeys: string[] = [];
  const resetKeys: string[] = [];

  for (const c of cells) {
    let pickCompanion = false;
    if (pattern === "strips") {
      pickCompanion = c.row % 2 === 1;
    } else if (pattern === "ring") {
      pickCompanion =
        c.row === 0 || c.row === rows - 1 || c.col === 0 || c.col === cols - 1;
    } else if (pattern === "checker") {
      pickCompanion = (c.row + c.col) % 2 === 1;
    }
    const key = cellOverrideKey(c.row, c.col);
    if (pickCompanion) companionKeys.push(key);
    else resetKeys.push(key);
  }

  let next = applyStampToKeys(overrides, resetKeys, { kind: "reset" }, baseStyle);
  next = applyStampToKeys(next, companionKeys, companion, baseStyle);
  return next;
}

export function bedGroupKeyForCell(
  cell: Pick<ComputedCell, "row" | "col">,
  overrides: Tile["cellOverrides"] | undefined,
  baseStyle: TileStyle
): string {
  const resolved = resolveCellAppearance(cell, overrides, baseStyle);
  if (resolved.kind === "void") return "void";
  if (!resolved.isOverridden) return "base";
  return `crop::${resolved.label}::${resolved.borderColor.toUpperCase()}::${resolved.iconId}`;
}

export function replaceCropGroup(
  overrides: Record<string, CellOverride>,
  cells: ComputedCell[],
  targetGroupKey: string,
  newStamp: PaintStamp,
  baseStyle: TileStyle
): Record<string, CellOverride> {
  const matchingKeys = cells
    .filter((c) => bedGroupKeyForCell(c, overrides, baseStyle) === targetGroupKey)
    .map((c) => cellOverrideKey(c.row, c.col));
  return applyStampToKeys(overrides, matchingKeys, newStamp, baseStyle);
}

export function summarizeBedCells(
  cells: ComputedCell[],
  overrides: Tile["cellOverrides"] | undefined,
  baseStyle: TileStyle
): BedMixGroup[] {
  const groups = new Map<string, BedMixGroup>();

  for (const cell of cells) {
    const resolved = resolveCellAppearance(cell, overrides, baseStyle);
    const groupKey = bedGroupKeyForCell(cell, overrides, baseStyle);
    const existing = groups.get(groupKey);
    if (existing) {
      existing.count += 1;
    } else {
      groups.set(groupKey, {
        groupKey,
        kind: resolved.kind,
        label: resolved.label,
        fillColor: resolved.fillColor,
        borderColor: resolved.borderColor,
        iconId: resolved.kind === "crop" ? resolved.iconId : undefined,
        count: 1,
        isBase: groupKey === "base",
      });
    }
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "crop" ? -1 : 1;
    return b.count - a.count;
  });
}

export function makeStampFromColor(
  stamp: CropStampValue,
  borderColor: string,
  fillColor?: string
): CropStampValue {
  return {
    ...stamp,
    borderColor,
    fillColor: fillColor ?? tintHexWithWhite(borderColor),
  };
}
