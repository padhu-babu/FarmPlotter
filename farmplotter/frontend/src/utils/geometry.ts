import type {
  EdgeAlignment,
  EdgeDirection,
  EdgeMarginMode,
  LengthUnit,
  SpacingPattern,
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

export type HexOrientation = "pointy" | "flat";

export interface ComputedCell {
  row: number;
  col: number;
  x_m: number;
  y_m: number;
  w_m: number;
  h_m: number;
  cx_m: number;
  cy_m: number;
  isHex?: boolean;
  hexOrientation?: HexOrientation;
  hexRadius_m?: number;
}

export function getHexVertices(
  cx: number,
  cy: number,
  radius: number,
  orientation: HexOrientation = "pointy"
): Array<{ x: number; y: number }> {
  const startDeg = orientation === "pointy" ? -90 : 0;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const rad = ((startDeg + i * 60) * Math.PI) / 180;
    pts.push({
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    });
  }
  return pts;
}

export interface SpacingComparison {
  squareCount: number;
  hexHorizontalCount: number;
  hexVerticalCount: number;
  chosenPattern: Exclude<SpacingPattern, "hex_auto_best">;
  gainPct: number;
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
  spacingComparison?: SpacingComparison;
}

const EPS = 1e-9;

function computeSquareLattice(
  width_m: number,
  height_m: number,
  gapX_m: number,
  gapY_m: number,
  edgeMarginMode: EdgeMarginMode,
  customMargin_m: number,
  centerRemainder: boolean
): SubdivisionResult {
  const safeGapX = Math.max(0.01, gapX_m);
  const safeGapY = Math.max(0.01, gapY_m);

  let cols = 0;
  let rows = 0;
  let remX = 0;
  let remY = 0;
  let offsetX = 0;
  let offsetY = 0;

  if (edgeMarginMode === "half_gap") {
    cols = Math.floor(width_m / safeGapX + EPS);
    rows = Math.floor(height_m / safeGapY + EPS);
    remX = Math.max(0, width_m - cols * safeGapX);
    remY = Math.max(0, height_m - rows * safeGapY);
    offsetX = centerRemainder ? remX / 2 : 0;
    offsetY = centerRemainder ? remY / 2 : 0;
  } else {
    const usableW = width_m - 2 * customMargin_m;
    const usableH = height_m - 2 * customMargin_m;
    cols = usableW >= -EPS ? Math.floor(usableW / safeGapX + EPS) + 1 : 0;
    rows = usableH >= -EPS ? Math.floor(usableH / safeGapY + EPS) + 1 : 0;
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
        isHex: false,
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

function computeHexLattice(
  width_m: number,
  height_m: number,
  spacing_m: number,
  edgeMarginMode: EdgeMarginMode,
  customMargin_m: number,
  centerRemainder: boolean,
  swapAxes: boolean
): SubdivisionResult {
  const s = Math.max(0.01, spacing_m);
  const w = swapAxes ? height_m : width_m;
  const h = swapAxes ? width_m : height_m;
  const dy = (s * Math.sqrt(3)) / 2;
  const margin = edgeMarginMode === "half_gap" ? s / 2 : Math.max(0, customMargin_m);
  const usableW = w - 2 * margin;
  const usableH = h - 2 * margin;

  if (usableW < -EPS || usableH < -EPS) {
    return {
      rows: 0,
      cols: 0,
      cellCount: 0,
      remainderX_m: Math.max(0, width_m),
      remainderY_m: Math.max(0, height_m),
      offsetX_m: 0,
      offsetY_m: 0,
      cells: [],
    };
  }

  const rows = Math.floor(usableH / dy + EPS) + 1;
  const remAxisY = Math.max(0, usableH - (rows - 1) * dy);
  const startAxisY = margin + (centerRemainder ? remAxisY / 2 : 0);

  const colsEven = Math.floor(usableW / s + EPS) + 1;
  const colsOdd =
    usableW >= s / 2 - EPS
      ? Math.floor((usableW - s / 2) / s + EPS) + 1
      : 0;
  const maxSpanX = Math.max(
    colsEven > 0 ? (colsEven - 1) * s : 0,
    colsOdd > 0 ? s / 2 + (colsOdd - 1) * s : 0
  );
  const remAxisX = Math.max(0, usableW - maxSpanX);
  const startAxisX = margin + (centerRemainder ? remAxisX / 2 : 0);

  const halfS = s / 2;
  const cells: ComputedCell[] = [];
  for (let r = 0; r < rows; r++) {
    const py = startAxisY + r * dy;
    const colsInRow = r % 2 === 0 ? colsEven : colsOdd;
    const staggerOffset = r % 2 === 0 ? 0 : s / 2;
    for (let c = 0; c < colsInRow; c++) {
      const px = startAxisX + staggerOffset + c * s;
      const cx = swapAxes ? py : px;
      const cy = swapAxes ? px : py;
      const clampedX = Math.max(0, cx - halfS);
      const clampedY = Math.max(0, cy - halfS);
      const clampedRight = Math.min(width_m, cx + halfS);
      const clampedBottom = Math.min(height_m, cy + halfS);
      cells.push({
        row: r,
        col: c,
        x_m: clampedX,
        y_m: clampedY,
        w_m: Math.max(0, clampedRight - clampedX),
        h_m: Math.max(0, clampedBottom - clampedY),
        cx_m: cx,
        cy_m: cy,
        isHex: true,
        hexOrientation: swapAxes ? "flat" : "pointy",
        hexRadius_m: s * 0.49,
      });
    }
  }

  return {
    rows: swapAxes ? colsEven : rows,
    cols: swapAxes ? rows : colsEven,
    cellCount: cells.length,
    remainderX_m: swapAxes ? remAxisY : remAxisX,
    remainderY_m: swapAxes ? remAxisX : remAxisY,
    offsetX_m: Math.max(0, (swapAxes ? startAxisY : startAxisX) - halfS),
    offsetY_m: Math.max(0, (swapAxes ? startAxisX : startAxisY) - halfS),
    cells,
  };
}

export function cellOverrideKey(row: number, col: number): string {
  return `${row},${col}`;
}

function withOverrideCounts(
  result: SubdivisionResult,
  cellOverrides?: Tile["cellOverrides"]
): SubdivisionResult {
  if (!cellOverrides) return result;
  let voidCount = 0;
  for (const cell of result.cells) {
    if (cellOverrides[cellOverrideKey(cell.row, cell.col)]?.kind === "void") {
      voidCount += 1;
    }
  }
  if (voidCount === 0) return result;
  return {
    ...result,
    cellCount: Math.max(0, result.cells.length - voidCount),
  };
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
          isHex: false,
        });
      }
    }
    return withOverrideCounts(
      {
        rows,
        cols,
        cellCount: rows * cols,
        remainderX_m: 0,
        remainderY_m: 0,
        offsetX_m: 0,
        offsetY_m: 0,
        cells,
      },
      tile.cellOverrides
    );
  }

  const {
    gapX_m,
    gapY_m,
    edgeMarginMode,
    customMargin_m,
    centerRemainder,
    pattern = "square",
  } = subdivision.centerGap;

  const sqResult = computeSquareLattice(
    width_m,
    height_m,
    gapX_m,
    gapY_m,
    edgeMarginMode,
    customMargin_m,
    centerRemainder
  );

  // Always compute hexagonal alternatives so UI pattern cards show live plant counts upfront
  const spacingS = Math.max(0.01, gapX_m);
  const hexH = computeHexLattice(
    width_m,
    height_m,
    spacingS,
    edgeMarginMode,
    customMargin_m,
    centerRemainder,
    false
  );
  const hexV = computeHexLattice(
    width_m,
    height_m,
    spacingS,
    edgeMarginMode,
    customMargin_m,
    centerRemainder,
    true
  );

  if (pattern === "square") {
    return withOverrideCounts(
      {
        ...sqResult,
        spacingComparison: {
          squareCount: sqResult.cellCount,
          hexHorizontalCount: hexH.cellCount,
          hexVerticalCount: hexV.cellCount,
          chosenPattern: "square",
          gainPct: 0,
        },
      },
      tile.cellOverrides
    );
  }

  // Hexagonal staggered packing uses uniform plant-to-plant distance S (gapX_m)
  const sqHexRef = computeSquareLattice(
    width_m,
    height_m,
    spacingS,
    spacingS,
    edgeMarginMode,
    customMargin_m,
    centerRemainder
  );

  let chosenPattern: Exclude<SpacingPattern, "hex_auto_best"> = "square";
  let chosenResult = sqHexRef;

  if (pattern === "hex_horizontal") {
    chosenPattern = "hex_horizontal";
    chosenResult = hexH;
  } else if (pattern === "hex_vertical") {
    chosenPattern = "hex_vertical";
    chosenResult = hexV;
  } else {
    // hex_auto_best: evaluate Square vs Hex-H vs Hex-V (keep Square on tie)
    if (
      hexH.cellCount >= hexV.cellCount &&
      hexH.cellCount > sqHexRef.cellCount
    ) {
      chosenPattern = "hex_horizontal";
      chosenResult = hexH;
    } else if (
      hexV.cellCount > hexH.cellCount &&
      hexV.cellCount > sqHexRef.cellCount
    ) {
      chosenPattern = "hex_vertical";
      chosenResult = hexV;
    } else {
      chosenPattern = "square";
      chosenResult = sqHexRef;
    }
  }

  const gainPct =
    sqHexRef.cellCount > 0
      ? Number(
          (
            ((chosenResult.cellCount - sqHexRef.cellCount) /
              sqHexRef.cellCount) *
            100
          ).toFixed(1)
        )
      : 0;

  return withOverrideCounts(
    {
      ...chosenResult,
      spacingComparison: {
        squareCount: sqHexRef.cellCount,
        hexHorizontalCount: hexH.cellCount,
        hexVerticalCount: hexV.cellCount,
        chosenPattern,
        gainPct,
      },
    },
    tile.cellOverrides
  );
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
