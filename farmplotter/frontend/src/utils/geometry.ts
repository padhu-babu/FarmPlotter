import type {
  EdgeAlignment,
  EdgeDirection,
  LengthUnit,
  Tile,
} from "../types/farm";

export const TO_METERS: Record<LengthUnit, number> = {
  m: 1.0,
  cm: 0.01,
  ft: 0.3048,
  in: 0.0254,
};

export function toMeters(value: number, unit: LengthUnit): number {
  return value * TO_METERS[unit];
}

export function fromMeters(meters: number, unit: LengthUnit): number {
  return meters / TO_METERS[unit];
}

export function formatDimension(
  meters: number,
  unit: LengthUnit,
  decimals = 2
): string {
  const val = fromMeters(meters, unit);
  return `${Number(val.toFixed(decimals))} ${unit}`;
}

export function formatArea(areaSqM: number, unit: LengthUnit): string {
  if (unit === "ft" || unit === "in") {
    const sqFt = areaSqM / (TO_METERS.ft * TO_METERS.ft);
    return `${Number(sqFt.toFixed(1))} ft²`;
  }
  return `${Number(areaSqM.toFixed(1))} m²`;
}

export interface ComputedCell {
  row: number;
  col: number;
  x_m: number;
  y_m: number;
  w_m: number;
  h_m: number;
  cx_m: number;
  cy_m: number;
}

export interface SubdivisionResult {
  rows: number;
  cols: number;
  cellCount: number;
  remainderX_m: number;
  remainderY_m: number;
  offsetX_m: number;
  offsetY_m: number;
  cells: ComputedCell[];
}

export function computeSubdivision(tile: Tile): SubdivisionResult {
  const { width_m, height_m, subdivision } = tile;

  if (subdivision.mode === "grid_count") {
    const rows = Math.max(1, Math.floor(subdivision.gridCount.rows));
    const cols = Math.max(1, Math.floor(subdivision.gridCount.cols));
    const cellW = width_m / cols;
    const cellH = height_m / rows;
    const cells: ComputedCell[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cellW;
        const y = r * cellH;
        cells.push({
          row: r,
          col: c,
          x_m: x,
          y_m: y,
          w_m: cellW,
          h_m: cellH,
          cx_m: x + cellW / 2,
          cy_m: y + cellH / 2,
        });
      }
    }
    return {
      rows,
      cols,
      cellCount: rows * cols,
      remainderX_m: 0,
      remainderY_m: 0,
      offsetX_m: 0,
      offsetY_m: 0,
      cells,
    };
  }

  const { gapX_m, gapY_m, edgeMarginMode, customMargin_m, centerRemainder } =
    subdivision.centerGap;
  const safeGapX = Math.max(0.01, gapX_m);
  const safeGapY = Math.max(0.01, gapY_m);

  let cols = 0;
  let rows = 0;
  let remX = 0;
  let remY = 0;
  let offsetX = 0;
  let offsetY = 0;

  if (edgeMarginMode === "half_gap") {
    cols = Math.floor(width_m / safeGapX + 1e-9);
    rows = Math.floor(height_m / safeGapY + 1e-9);
    remX = Math.max(0, width_m - cols * safeGapX);
    remY = Math.max(0, height_m - rows * safeGapY);
    offsetX = centerRemainder ? remX / 2 : 0;
    offsetY = centerRemainder ? remY / 2 : 0;
  } else {
    const usableW = width_m - 2 * customMargin_m;
    const usableH = height_m - 2 * customMargin_m;
    cols = usableW >= -1e-9 ? Math.floor(usableW / safeGapX + 1e-9) + 1 : 0;
    rows = usableH >= -1e-9 ? Math.floor(usableH / safeGapY + 1e-9) + 1 : 0;
    const spanX = cols > 0 ? (cols - 1) * safeGapX : 0;
    const spanY = rows > 0 ? (rows - 1) * safeGapY : 0;
    remX = cols > 0 ? Math.max(0, usableW - spanX) : Math.max(0, width_m);
    remY = rows > 0 ? Math.max(0, usableH - spanY) : Math.max(0, height_m);
    const startCenterX = centerRemainder
      ? customMargin_m + remX / 2
      : customMargin_m;
    const startCenterY = centerRemainder
      ? customMargin_m + remY / 2
      : customMargin_m;
    offsetX = startCenterX - safeGapX / 2;
    offsetY = startCenterY - safeGapY / 2;
  }

  const cells: ComputedCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rawX = offsetX + c * safeGapX;
      const rawY = offsetY + r * safeGapY;
      const cx = rawX + safeGapX / 2;
      const cy = rawY + safeGapY / 2;
      const clampedX = Math.max(0, rawX);
      const clampedY = Math.max(0, rawY);
      const clampedRight = Math.min(width_m, rawX + safeGapX);
      const clampedBottom = Math.min(height_m, rawY + safeGapY);
      cells.push({
        row: r,
        col: c,
        x_m: clampedX,
        y_m: clampedY,
        w_m: Math.max(0, clampedRight - clampedX),
        h_m: Math.max(0, clampedBottom - clampedY),
        cx_m: cx,
        cy_m: cy,
      });
    }
  }

  return {
    rows,
    cols,
    cellCount: rows * cols,
    remainderX_m: remX,
    remainderY_m: remY,
    offsetX_m: Math.max(0, offsetX),
    offsetY_m: Math.max(0, offsetY),
    cells,
  };
}

export function snapTileToEdge(
  anchor: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  edge: EdgeDirection,
  newW_m: number,
  newH_m: number,
  align: EdgeAlignment = "start",
  walkwayGap_m = 0
): { x_m: number; y_m: number } {
  let x = anchor.x_m;
  let y = anchor.y_m;

  if (edge === "north" || edge === "south") {
    y =
      edge === "north"
        ? anchor.y_m - newH_m - walkwayGap_m
        : anchor.y_m + anchor.height_m + walkwayGap_m;
    if (align === "start") x = anchor.x_m;
    else if (align === "center") x = anchor.x_m + (anchor.width_m - newW_m) / 2;
    else x = anchor.x_m + anchor.width_m - newW_m;
  } else {
    x =
      edge === "west"
        ? anchor.x_m - newW_m - walkwayGap_m
        : anchor.x_m + anchor.width_m + walkwayGap_m;
    if (align === "start") y = anchor.y_m;
    else if (align === "center") y = anchor.y_m + (anchor.height_m - newH_m) / 2;
    else y = anchor.y_m + anchor.height_m - newH_m;
  }

  return { x_m: Number(x.toFixed(6)), y_m: Number(y.toFixed(6)) };
}

export function rectsOverlap(
  a: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  b: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  eps = 1e-5
): boolean {
  return (
    a.x_m < b.x_m + b.width_m - eps &&
    a.x_m + a.width_m > b.x_m + eps &&
    a.y_m < b.y_m + b.height_m - eps &&
    a.y_m + a.height_m > b.y_m + eps
  );
}

export function hasTileOverlap(candidate: Tile, allTiles: Tile[]): boolean {
  return allTiles.some(
    (other) => other.id !== candidate.id && rectsOverlap(candidate, other)
  );
}
