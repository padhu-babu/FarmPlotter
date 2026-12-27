import {
  cellOverrideKey,
  computeSubdivision,
  formatArea,
  formatDimension,
  type HexOrientation,
} from "./geometry";
import type { FarmDocument, Tile, TileStatus } from "../types/farm";

export interface BlueprintExportOptions {
  paperSize?: "a4" | "letter";
  orientation?: "landscape" | "portrait";
  showCells?: boolean;
  showDimensions?: boolean;
  showPlanned?: boolean;
  showLegend?: boolean;
  showLabels?: boolean;
}

export interface CropLegendRow {
  key: string;
  label: string;
  status: TileStatus;
  fillColor: string;
  borderColor: string;
  bedCount: number;
  areaSqM: number;
  plantCount: number;
}

export interface BlueprintCellLayout {
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  cx: number;
  cy: number;
  dotR: number;
  cellIconSize: number | null;
  isHex?: boolean;
  hexOrientation?: HexOrientation;
  hexRadius: number | null;
  isVoid?: boolean;
  fillColor?: string;
  borderColor?: string;
  iconId?: string;
}

export interface BlueprintTileLayout {
  id: string;
  tx: number;
  ty: number;
  tw: number;
  th: number;
  fill: string;
  border: string;
  isPlanned: boolean;
  label: string;
  showHeader: boolean;
  iconId?: string;
  showIcon: boolean;
  iconSize: number;
  labelFontSize: number;
  dimText: string | null;
  cells: BlueprintCellLayout[];
}

export interface BlueprintLayout {
  pageW: number;
  pageH: number;
  margin: number;
  headerH: number;
  legendH: number;
  legendY: number;
  drawW: number;
  scaleDenom: number;
  barMeters: number;
  barMm: number;
  barLabel: string;
  compassX: number;
  compassY: number;
  scaleX: number;
  scaleY: number;
  visibleTiles: Tile[];
  tiles: BlueprintTileLayout[];
  legendRows: CropLegendRow[];
  visibleLegendRows: CropLegendRow[];
  totalPlants: number;
  colX: {
    crop: number;
    status: number;
    beds: number;
    area: number;
    plants: number;
  };
}

export const safeHex = (hex: string, fallback: string): string =>
  /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : fallback;

export function getTileRenderColors(tile: Tile): {
  fillColor: string;
  borderColor: string;
} {
  return {
    fillColor: safeHex(tile.style.fillColor, "#ECF7F0"),
    borderColor: safeHex(
      tile.style.borderColor,
      tile.status === "planned" ? "#4CAF7D" : "#1F7A4C"
    ),
  };
}

export function buildCropSummary(tiles: Tile[]): CropLegendRow[] {
  const map = new Map<string, CropLegendRow & { bedIds: Set<string> }>();

  const credit = (
    tileId: string,
    label: string,
    status: TileStatus,
    fillColor: string,
    borderColor: string,
    areaSqM: number,
    plantCount: number
  ) => {
    const key = `${label}::${status}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        label,
        status,
        fillColor,
        borderColor,
        bedCount: 0,
        areaSqM: 0,
        plantCount: 0,
        bedIds: new Set<string>(),
      };
      map.set(key, entry);
    }
    entry.bedIds.add(tileId);
    entry.bedCount = entry.bedIds.size;
    entry.areaSqM += areaSqM;
    entry.plantCount += plantCount;
  };

  for (const t of tiles) {
    const sub = computeSubdivision(t);
    const baseLabel = t.style.label.trim() || "Untitled Plot";
    const { fillColor: baseFill, borderColor: baseBorder } = getTileRenderColors(t);
    const overrides = t.cellOverrides;

    if (!overrides || Object.keys(overrides).length === 0 || sub.cells.length === 0) {
      credit(
        t.id,
        baseLabel,
        t.status,
        baseFill,
        baseBorder,
        t.width_m * t.height_m,
        sub.cellCount
      );
      continue;
    }

    const cellAreaSqM = (t.width_m * t.height_m) / sub.cells.length;
    for (const cell of sub.cells) {
      const ov = overrides[cellOverrideKey(cell.row, cell.col)];
      if (ov?.kind === "void") continue;
      if (ov?.kind === "crop") {
        const label = ov.label?.trim() || baseLabel;
        const fill = ov.fillColor ? safeHex(ov.fillColor, baseFill) : baseFill;
        const border = ov.borderColor ? safeHex(ov.borderColor, baseBorder) : baseBorder;
        credit(t.id, label, t.status, fill, border, cellAreaSqM, 1);
      } else {
        credit(t.id, baseLabel, t.status, baseFill, baseBorder, cellAreaSqM, 1);
      }
    }
  }

  return Array.from(map.values())
    .map(({ bedIds: _ignored, ...row }) => row)
    .sort((a, b) => b.plantCount - a.plantCount);
}

export function computeBlueprintLayout(
  farm: FarmDocument,
  options: BlueprintExportOptions = {}
): BlueprintLayout {
  const paper = options.paperSize ?? "a4";
  const orientation = options.orientation ?? "landscape";
  const showCells = options.showCells ?? true;
  const showDimensions = options.showDimensions ?? true;
  const showPlanned = options.showPlanned ?? true;
  const showLegend = options.showLegend ?? true;
  const showLabels = options.showLabels ?? true;

  const baseW = paper === "a4" ? 297 : 279.4;
  const baseH = paper === "a4" ? 210 : 215.9;
  const pageW =
    orientation === "landscape"
      ? Math.max(baseW, baseH)
      : Math.min(baseW, baseH);
  const pageH =
    orientation === "landscape"
      ? Math.min(baseW, baseH)
      : Math.max(baseW, baseH);

  const margin = 15;
  const headerH = 16;
  const visibleTiles = showPlanned
    ? farm.tiles
    : farm.tiles.filter((t) => t.status === "active");

  const legendRows = showLegend ? buildCropSummary(visibleTiles) : [];
  const visibleLegendRows = legendRows.slice(0, 6);
  const extraLegendNoticeH = legendRows.length > 6 ? 4 : 0;
  const legendH = showLegend
    ? 14 + Math.max(1, visibleLegendRows.length) * 5.2 + extraLegendNoticeH
    : 8;
  const legendY = pageH - margin - legendH + 3;
  const drawW = pageW - margin * 2;

  const colX = {
    crop: margin,
    status: margin + drawW * 0.4,
    beds: margin + drawW * 0.58,
    area: margin + drawW * 0.72,
    plants: margin + drawW * 0.88,
  };

  if (visibleTiles.length === 0) {
    return {
      pageW,
      pageH,
      margin,
      headerH,
      legendH,
      legendY,
      drawW,
      scaleDenom: 1,
      barMeters: 2,
      barMm: 20,
      barLabel: formatDimension(2, farm.defaultUnit, 1),
      compassX: pageW - margin - 8,
      compassY: margin + 10.5,
      scaleX: pageW - margin - 38,
      scaleY: margin + 10.5,
      visibleTiles,
      tiles: [],
      legendRows,
      visibleLegendRows,
      totalPlants: 0,
      colX,
    };
  }

  const minX = Math.min(...visibleTiles.map((t) => t.x_m));
  const minY = Math.min(...visibleTiles.map((t) => t.y_m));
  const maxX = Math.max(...visibleTiles.map((t) => t.x_m + t.width_m));
  const maxY = Math.max(...visibleTiles.map((t) => t.y_m + t.height_m));

  const worldW = Math.max(0.5, maxX - minX);
  const worldH = Math.max(0.5, maxY - minY);
  const drawH = Math.max(40, pageH - margin * 2 - headerH - legendH);
  const mmPerM = Math.min(drawW / worldW, drawH / worldH);
  const originX = margin + (drawW - worldW * mmPerM) / 2;
  const originY = margin + headerH + (drawH - worldH * mmPerM) / 2;
  const scaleDenom = Math.max(1, Math.round(1000 / mmPerM));

  const niceMeters = [0.5, 1, 2, 5, 10, 20, 50];
  const barMeters =
    niceMeters.find((m) => m * mmPerM >= 18 && m * mmPerM <= 42) ?? 2;
  const barMm = barMeters * mmPerM;
  const barLabel = formatDimension(barMeters, farm.defaultUnit, 1);

  const compassX = pageW - margin - 8;
  const compassY = margin + 10.5;
  const scaleX = pageW - margin - 18 - barMm;
  const scaleY = margin + 10.5;

  let totalPlants = 0;
  const tiles: BlueprintTileLayout[] = visibleTiles.map((tile) => {
    const tx = originX + (tile.x_m - minX) * mmPerM;
    const ty = originY + (tile.y_m - minY) * mmPerM;
    const tw = tile.width_m * mmPerM;
    const th = tile.height_m * mmPerM;
    const { fillColor, borderColor } = getTileRenderColors(tile);
    const isPlanned = tile.status === "planned";
    const sub = computeSubdivision(tile);
    totalPlants += sub.cellCount;

    const cellLimitReached = sub.cells.length > 400;
    const cells: BlueprintCellLayout[] = showCells
      ? sub.cells.map((c) => {
          const rx = tx + c.x_m * mmPerM;
          const ry = ty + c.y_m * mmPerM;
          const rw = c.w_m * mmPerM;
          const rh = c.h_m * mmPerM;
          const cx = tx + c.cx_m * mmPerM;
          const cy = ty + c.cy_m * mmPerM;
          const dotR = Math.min(0.85, Math.max(0.3, Math.min(rw, rh) * 0.12));
          const minCellDim = Math.min(rw, rh);
          const cellIconSize =
            tile.style.showCellIcons && !cellLimitReached && minCellDim >= 1.8
              ? Math.min(6.2, Math.max(1.3, minCellDim * 0.7))
              : null;
          const hexRadius =
            c.isHex && c.hexRadius_m ? c.hexRadius_m * mmPerM : null;
          const ov = tile.cellOverrides?.[cellOverrideKey(c.row, c.col)];
          const isVoid = ov?.kind === "void";
          return {
            rx,
            ry,
            rw,
            rh,
            cx,
            cy,
            dotR,
            cellIconSize: isVoid ? null : cellIconSize,
            isHex: c.isHex,
            hexOrientation: c.hexOrientation,
            hexRadius,
            isVoid,
            fillColor: !isVoid && ov?.fillColor ? safeHex(ov.fillColor, fillColor) : undefined,
            borderColor: !isVoid && ov?.borderColor ? safeHex(ov.borderColor, borderColor) : undefined,
            iconId: !isVoid && ov?.iconId ? ov.iconId : undefined,
          };
        })
      : [];

    const showHeader = showLabels && tile.style.showHeader !== false;
    const iconSize = Math.min(4.2, Math.max(2.4, Math.min(tw, th) * 0.22));
    const showIcon = showHeader && tw >= 10 && th >= 8;
    const labelFontSize = Math.min(3.2, Math.max(1.8, tw * 0.09));
    const dimText =
      showDimensions && tile.style.showDimensions && th >= 7
        ? `${formatDimension(tile.width_m, tile.displayUnit)} × ${formatDimension(
            tile.height_m,
            tile.displayUnit
          )} (${sub.cellCount})`
        : null;

    return {
      id: tile.id,
      tx,
      ty,
      tw,
      th,
      fill: fillColor,
      border: borderColor,
      isPlanned,
      label: tile.style.label,
      showHeader,
      iconId: tile.style.iconId,
      showIcon,
      iconSize,
      labelFontSize,
      dimText,
      cells,
    };
  });

  return {
    pageW,
    pageH,
    margin,
    headerH,
    legendH,
    legendY,
    drawW,
    scaleDenom,
    barMeters,
    barMm,
    barLabel,
    compassX,
    compassY,
    scaleX,
    scaleY,
    visibleTiles,
    tiles,
    legendRows,
    visibleLegendRows,
    totalPlants,
    colX,
  };
}

export { formatArea };
