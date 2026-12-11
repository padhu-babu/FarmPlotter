import {
  computeSubdivision,
  formatArea,
  formatDimension,
} from "./geometry";
import { getCropIconDataUri } from "./cropIcons";
import type { FarmDocument, Tile, TileStatus } from "../types/farm";

export interface SvgExportOptions {
  paperSize?: "a4" | "letter";
  orientation?: "landscape" | "portrait";
  showCells?: boolean;
  showDimensions?: boolean;
  showPlanned?: boolean;
  showLegend?: boolean;
}

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const safeHex = (hex: string, fallback: string) =>
  /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : fallback;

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

export function buildCropSummary(tiles: Tile[]): CropLegendRow[] {
  const map = new Map<string, CropLegendRow>();
  for (const t of tiles) {
    const sub = computeSubdivision(t);
    const label = t.style.label.trim() || "Untitled Plot";
    const key = `${label}::${t.status}`;
    const existing = map.get(key);
    const areaSqM = t.width_m * t.height_m;
    if (existing) {
      existing.bedCount += 1;
      existing.areaSqM += areaSqM;
      existing.plantCount += sub.cellCount;
    } else {
      map.set(key, {
        key,
        label,
        status: t.status,
        fillColor: safeHex(t.style.fillColor, "#ECF7F0"),
        borderColor: safeHex(t.style.borderColor, "#1F7A4C"),
        bedCount: 1,
        areaSqM,
        plantCount: sub.cellCount,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.plantCount - a.plantCount);
}

export function farmLayoutToSVG(
  farm: FarmDocument,
  options: SvgExportOptions = {}
): string {
  const paper = options.paperSize ?? "a4";
  const orientation = options.orientation ?? "landscape";
  const showCells = options.showCells ?? true;
  const showDimensions = options.showDimensions ?? true;
  const showPlanned = options.showPlanned ?? true;
  const showLegend = options.showLegend ?? true;

  const baseW = paper === "a4" ? 297 : 279.4;
  const baseH = paper === "a4" ? 210 : 215.9;
  const pageW = orientation === "landscape" ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
  const pageH = orientation === "landscape" ? Math.min(baseW, baseH) : Math.max(baseW, baseH);

  const margin = 15;
  const headerH = 16;
  const tiles = showPlanned
    ? farm.tiles
    : farm.tiles.filter((t) => t.status === "active");

  if (tiles.length === 0) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}">
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <rect x="${margin - 3}" y="${margin - 3}" width="${pageW - 2 * (margin - 3)}" height="${pageH - 2 * (margin - 3)}" fill="none" stroke="#D1E7D8" stroke-width="0.5"/>
  <text x="${pageW / 2}" y="${pageH / 2}" text-anchor="middle" font-family="Inter, sans-serif" font-size="6" fill="#14261C">${escapeXml(farm.name)} — No Visible Farm Beds</text>
</svg>`;
  }

  const legendRows = showLegend ? buildCropSummary(tiles) : [];
  const visibleRows = legendRows.slice(0, 6);
  const legendH = showLegend ? 14 + Math.max(1, visibleRows.length) * 5.2 : 8;

  const minX = Math.min(...tiles.map((t) => t.x_m));
  const minY = Math.min(...tiles.map((t) => t.y_m));
  const maxX = Math.max(...tiles.map((t) => t.x_m + t.width_m));
  const maxY = Math.max(...tiles.map((t) => t.y_m + t.height_m));

  const worldW = Math.max(0.5, maxX - minX);
  const worldH = Math.max(0.5, maxY - minY);
  const drawW = pageW - margin * 2;
  const drawH = Math.max(40, pageH - margin * 2 - headerH - legendH);
  const mmPerM = Math.min(drawW / worldW, drawH / worldH);
  const originX = margin + (drawW - worldW * mmPerM) / 2;
  const originY = margin + headerH + (drawH - worldH * mmPerM) / 2;
  const scaleDenom = Math.max(1, Math.round(1000 / mmPerM));

  // Choose clean graphical scale bar length in meters
  const niceMeters = [0.5, 1, 2, 5, 10, 20, 50];
  const barMeters =
    niceMeters.find((m) => m * mmPerM >= 18 && m * mmPerM <= 42) ?? 2;
  const barMm = barMeters * mmPerM;
  const barLabel = formatDimension(barMeters, farm.defaultUnit, 1);

  const clipDefs = tiles
    .map((tile, idx) => {
      const tx = originX + (tile.x_m - minX) * mmPerM;
      const ty = originY + (tile.y_m - minY) * mmPerM;
      const tw = tile.width_m * mmPerM;
      const th = tile.height_m * mmPerM;
      return `<clipPath id="tile-clip-${idx}"><rect x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" width="${tw.toFixed(2)}" height="${th.toFixed(2)}" rx="1"/></clipPath>`;
    })
    .join("\n    ");

  const tileSvg = tiles
    .map((tile, idx) => {
      const tx = originX + (tile.x_m - minX) * mmPerM;
      const ty = originY + (tile.y_m - minY) * mmPerM;
      const tw = tile.width_m * mmPerM;
      const th = tile.height_m * mmPerM;
      const fill =
        tile.status === "planned"
          ? "#ECF7F0"
          : safeHex(tile.style.fillColor, "#ECF7F0");
      const border =
        tile.status === "planned"
          ? "#4CAF7D"
          : safeHex(tile.style.borderColor, "#1F7A4C");
      const dashAttr =
        tile.status === "planned" ? 'stroke-dasharray="2.2,1.5"' : "";
      const sub = computeSubdivision(tile);

      const cellsSvg = showCells
        ? sub.cells
            .map((c) => {
              const cx = tx + c.cx_m * mmPerM;
              const cy = ty + c.cy_m * mmPerM;
              const rx = tx + c.x_m * mmPerM;
              const ry = ty + c.y_m * mmPerM;
              const rw = c.w_m * mmPerM;
              const rh = c.h_m * mmPerM;
              const dotR = Math.min(0.85, Math.max(0.3, Math.min(rw, rh) * 0.12));
              return (
                `<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" fill="none" stroke="#1F7A4C" stroke-opacity="0.28" stroke-width="0.2"/>` +
                `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${dotR.toFixed(2)}" fill="#1F7A4C" fill-opacity="0.85"/>`
              );
            })
            .join("")
        : "";

      const iconSize = Math.min(4.2, Math.max(2.4, Math.min(tw, th) * 0.22));
      const iconUri = getCropIconDataUri(tile.style.iconId);
      const showIcon = tw >= 10 && th >= 8;
      const labelFontSize = Math.min(3.2, Math.max(1.8, tw * 0.09));
      const dimLabel = `${formatDimension(tile.width_m, tile.displayUnit)} × ${formatDimension(tile.height_m, tile.displayUnit)} (${sub.cellCount})`;

      const statusBadge =
        tile.status === "planned" && tw >= 14 && th >= 9
          ? `<rect x="${(tx + 1.2).toFixed(2)}" y="${(ty + 1.1).toFixed(2)}" width="11.5" height="3.2" rx="0.8" fill="#FEF3C7"/>
             <text x="${(tx + 6.95).toFixed(2)}" y="${(ty + 3.35).toFixed(2)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="1.9" font-weight="700" fill="#B45309">PLANNED</text>`
          : "";

      return `
        <g clip-path="url(#tile-clip-${idx})">
          <rect x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" width="${tw.toFixed(2)}" height="${th.toFixed(2)}"
                fill="${fill}" fill-opacity="0.72" stroke="${border}" stroke-width="0.55" ${dashAttr} rx="1"/>
          ${cellsSvg}
          ${statusBadge}
          ${showIcon ? `<image href="${escapeXml(iconUri)}" x="${(tx + tw - iconSize - 1.2).toFixed(2)}" y="${(ty + 1.0).toFixed(2)}" width="${iconSize.toFixed(2)}" height="${iconSize.toFixed(2)}"/>` : ""}
          <text x="${(tx + tw / 2).toFixed(2)}" y="${(ty + Math.min(th * 0.45, 5.2)).toFixed(2)}" text-anchor="middle"
                font-family="Inter, sans-serif" font-size="${labelFontSize.toFixed(2)}" font-weight="600" fill="#14261C">${escapeXml(tile.style.label)}</text>
          ${
            showDimensions && tile.style.showDimensions && th >= 7
              ? `<text x="${(tx + tw / 2).toFixed(2)}" y="${(ty + th - 1.5).toFixed(2)}" text-anchor="middle"
                    font-family="Inter, sans-serif" font-size="2.1" fill="#4A6355">${escapeXml(dimLabel)}</text>`
              : ""
          }
        </g>`;
    })
    .join("\n");

  const legendY = pageH - margin - legendH + 3;
  const totalPlants = tiles.reduce((acc, t) => acc + computeSubdivision(t).cellCount, 0);
  const legendSvg = showLegend
    ? `
  <line x1="${margin}" y1="${legendY}" x2="${pageW - margin}" y2="${legendY}" stroke="#D1E7D8" stroke-width="0.4"/>
  <text x="${margin}" y="${legendY + 4.8}" font-family="Inter, sans-serif" font-size="3.1" font-weight="700" fill="#1F7A4C">Crop Legend &amp; Planting Summary (${tiles.length} Beds • ${totalPlants} Plants)</text>
  <text x="${margin}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">CROP</text>
  <text x="${margin + 72}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">STATUS</text>
  <text x="${margin + 104}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">BEDS</text>
  <text x="${margin + 126}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">AREA</text>
  <text x="${margin + 156}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">PLANTS</text>
  ${visibleRows
    .map((row, idx) => {
      const ry = legendY + 13.8 + idx * 4.8;
      const statusColor = row.status === "planned" ? "#B45309" : "#1F7A4C";
      return `
  <rect x="${margin}" y="${(ry - 2.6).toFixed(2)}" width="3.2" height="3.2" rx="0.5" fill="${row.fillColor}" stroke="${row.borderColor}" stroke-width="0.35"/>
  <text x="${margin + 5}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${escapeXml(row.label)}</text>
  <text x="${margin + 72}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.5" font-weight="600" fill="${statusColor}">${row.status === "planned" ? "Planned" : "Active"}</text>
  <text x="${margin + 104}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${row.bedCount}</text>
  <text x="${margin + 126}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${escapeXml(formatArea(row.areaSqM, farm.defaultUnit))}</text>
  <text x="${margin + 156}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" font-weight="600" fill="#14261C">${row.plantCount}</text>`;
    })
    .join("")}`
    : `<text x="${margin}" y="${pageH - margin - 2}" font-family="Inter, sans-serif" font-size="2.8" fill="#4A6355">Total Beds: ${tiles.length} • Total Plants: ${totalPlants} • Generated by FarmPlotter</text>`;

  const compassX = pageW - margin - 8;
  const compassY = margin + 10.5;
  const scaleX = pageW - margin - 18 - barMm;
  const scaleY = margin + 10.5;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}">
  <defs>
    ${clipDefs}
  </defs>
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <rect x="${margin - 3}" y="${margin - 3}" width="${pageW - 2 * (margin - 3)}" height="${pageH - 2 * (margin - 3)}" fill="none" stroke="#D1E7D8" stroke-width="0.5"/>
  <text x="${margin}" y="${margin + 4.5}" font-family="Inter, sans-serif" font-size="5.2" font-weight="700" fill="#14261C">${escapeXml(farm.name)} — Farm Layout Blueprint</text>
  <text x="${margin}" y="${margin + 9.2}" font-family="Inter, sans-serif" font-size="3.0" fill="#4A6355">Scale ~1:${scaleDenom} | Solid = Active | Dashed = Planned</text>
  <line x1="${scaleX.toFixed(2)}" y1="${scaleY}" x2="${(scaleX + barMm).toFixed(2)}" y2="${scaleY}" stroke="#14261C" stroke-width="0.6"/>
  <line x1="${scaleX.toFixed(2)}" y1="${scaleY - 1.2}" x2="${scaleX.toFixed(2)}" y2="${scaleY + 1.2}" stroke="#14261C" stroke-width="0.5"/>
  <line x1="${(scaleX + barMm).toFixed(2)}" y1="${scaleY - 1.2}" x2="${(scaleX + barMm).toFixed(2)}" y2="${scaleY + 1.2}" stroke="#14261C" stroke-width="0.5"/>
  <text x="${(scaleX + barMm / 2).toFixed(2)}" y="${scaleY - 1.8}" text-anchor="middle" font-family="Inter, sans-serif" font-size="2.4" fill="#14261C">${escapeXml(barLabel)}</text>
  <path d="M${compassX} ${compassY - 4.5} L${compassX - 1.6} ${compassY + 0.5} L${compassX} ${compassY - 0.6} L${compassX + 1.6} ${compassY + 0.5} Z" fill="#1F7A4C"/>
  <text x="${compassX}" y="${compassY - 5.4}" text-anchor="middle" font-family="Inter, sans-serif" font-size="2.6" font-weight="700" fill="#14261C">N</text>
  ${tileSvg}
  ${legendSvg}
</svg>`;
}
