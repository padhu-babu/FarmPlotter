import {
  buildCropSummary,
  computeBlueprintLayout,
  formatArea,
  type BlueprintExportOptions,
  type CropLegendRow,
} from "./blueprintLayout";
import { getCropIconSymbolContent } from "./cropIcons";
import { getHexVertices } from "./geometry";
import type { FarmDocument } from "../types/farm";

export type SvgExportOptions = BlueprintExportOptions;
export { buildCropSummary, type CropLegendRow };

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export function farmLayoutToSVG(
  farm: FarmDocument,
  options: SvgExportOptions = {}
): string {
  const showLegend = options.showLegend ?? true;
  const layout = computeBlueprintLayout(farm, options);
  const { pageW, pageH, margin, colX } = layout;

  if (layout.tiles.length === 0) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}">
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <rect x="${margin - 3}" y="${margin - 3}" width="${pageW - 2 * (margin - 3)}" height="${pageH - 2 * (margin - 3)}" fill="none" stroke="#D1E7D8" stroke-width="0.5"/>
  <text x="${pageW / 2}" y="${pageH / 2}" text-anchor="middle" font-family="Inter, sans-serif" font-size="6" fill="#14261C">${escapeXml(farm.name)} — No Visible Farm Beds</text>
</svg>`;
  }

  const clipDefs = layout.tiles
    .map(
      (tile, idx) =>
        `<clipPath id="tile-clip-${idx}"><rect x="${tile.tx.toFixed(2)}" y="${tile.ty.toFixed(2)}" width="${tile.tw.toFixed(2)}" height="${tile.th.toFixed(2)}" rx="1"/></clipPath>`
    )
    .join("\n    ");

  const iconSymbolIds = new Map<string, string>();
  const ensureSymbol = (iconKey: string) => {
    if (!iconSymbolIds.has(iconKey)) {
      iconSymbolIds.set(iconKey, `crop-icon-${iconSymbolIds.size}`);
    }
  };
  for (const tile of layout.tiles) {
    ensureSymbol(tile.iconId || "openmoji:seedling");
    for (const c of tile.cells) {
      if (c.iconId) ensureSymbol(c.iconId);
    }
  }
  const iconSymbolDefs = Array.from(iconSymbolIds.entries())
    .map(([key, symId]) => {
      const { viewBox, body } = getCropIconSymbolContent(key);
      return `<symbol id="${symId}" viewBox="${escapeXml(viewBox)}">${body}</symbol>`;
    })
    .join("\n    ");

  const tileSvg = layout.tiles
    .map((tile, idx) => {
      const dashAttr = tile.isPlanned ? 'stroke-dasharray="2.2,1.5"' : "";
      const iconSymId = iconSymbolIds.get(tile.iconId || "openmoji:seedling")!;
      const cellIconOpacity = tile.isPlanned ? ' opacity="0.65"' : "";
      const cellsSvg = tile.cells
        .map((c) => {
          const strokeColor = c.isVoid ? "#94A3B8" : c.borderColor || "#1F7A4C";
          const fillAttr = c.isVoid
            ? 'fill="#FFFFFF" fill-opacity="0.78"'
            : c.fillColor
              ? `fill="${c.fillColor}" fill-opacity="0.88"`
              : 'fill="none"';
          const outlineDash = c.isVoid ? 'stroke-dasharray="0.8,0.8"' : "";
          const outlineSvg = c.isHex
            ? `<polygon points="${getHexVertices(
                c.cx,
                c.cy,
                Math.max(0.4, c.hexRadius ?? Math.min(c.rw, c.rh) * 0.48),
                c.hexOrientation ?? "pointy"
              )
                .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
                .join(" ")}" ${fillAttr} stroke="${strokeColor}" stroke-opacity="${
                c.isVoid ? "0.5" : c.borderColor ? "0.55" : "0.34"
              }" stroke-width="0.2" stroke-dasharray="0.8,0.8"/>`
            : `<rect x="${c.rx.toFixed(2)}" y="${c.ry.toFixed(2)}" width="${c.rw.toFixed(2)}" height="${c.rh.toFixed(2)}" ${fillAttr} stroke="${strokeColor}" stroke-opacity="${
                c.isVoid ? "0.5" : c.borderColor ? "0.55" : "0.28"
              }" stroke-width="0.2" ${outlineDash}/>`;
          if (c.isVoid) {
            return outlineSvg;
          }
          const cellSymId = c.iconId ? iconSymbolIds.get(c.iconId) ?? iconSymId : iconSymId;
          if (c.cellIconSize !== null) {
            const ix = c.cx - c.cellIconSize / 2;
            const iy = c.cy - c.cellIconSize / 2;
            return (
              outlineSvg +
              `<use href="#${cellSymId}" x="${ix.toFixed(2)}" y="${iy.toFixed(2)}" width="${c.cellIconSize.toFixed(2)}" height="${c.cellIconSize.toFixed(2)}"${cellIconOpacity}/>`
            );
          }
          return (
            outlineSvg +
            `<circle cx="${c.cx.toFixed(2)}" cy="${c.cy.toFixed(2)}" r="${c.dotR.toFixed(2)}" fill="${
              c.borderColor || "#1F7A4C"
            }" fill-opacity="0.85"/>`
          );
        })
        .join("");

      const statusBadge =
        tile.isPlanned && tile.tw >= 14 && tile.th >= 9
          ? `<rect x="${(tile.tx + 1.2).toFixed(2)}" y="${(tile.ty + 1.1).toFixed(2)}" width="11.5" height="3.2" rx="0.8" fill="#FEF3C7"/>
             <text x="${(tile.tx + 6.95).toFixed(2)}" y="${(tile.ty + 3.35).toFixed(2)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="1.9" font-weight="700" fill="#B45309">PLANNED</text>`
          : "";

      const labelY = tile.ty + Math.min(tile.th * 0.45, 5.2);
      const pillW = Math.min(
        tile.tw - 4,
        Math.max(10, tile.label.length * tile.labelFontSize * 0.62 + 3.6)
      );
      const pillH = tile.labelFontSize + 1.4;
      const pillX = tile.tx + tile.tw / 2 - pillW / 2;
      const pillY = labelY - tile.labelFontSize - 0.15;

      const dimY = tile.ty + tile.th - 1.5;
      const dimPillW = tile.dimText
        ? Math.min(tile.tw - 4, Math.max(12, tile.dimText.length * 1.15 + 3))
        : 0;

      return `
        <g clip-path="url(#tile-clip-${idx})">
          <rect x="${tile.tx.toFixed(2)}" y="${tile.ty.toFixed(2)}" width="${tile.tw.toFixed(2)}" height="${tile.th.toFixed(2)}"
                fill="${tile.fill}" fill-opacity="0.72" stroke="${tile.border}" stroke-width="0.55" ${dashAttr} rx="1"/>
          ${cellsSvg}
          ${statusBadge}
          ${tile.showIcon ? `<use href="#${iconSymId}" x="${(tile.tx + tile.tw - tile.iconSize - 1.2).toFixed(2)}" y="${(tile.ty + 1.0).toFixed(2)}" width="${tile.iconSize.toFixed(2)}" height="${tile.iconSize.toFixed(2)}"/>` : ""}
          ${
            tile.showHeader
              ? `<rect x="${pillX.toFixed(2)}" y="${pillY.toFixed(2)}" width="${pillW.toFixed(2)}" height="${pillH.toFixed(2)}" rx="0.8" fill="#FFFFFF" fill-opacity="0.82"/>
                 <text x="${(tile.tx + tile.tw / 2).toFixed(2)}" y="${labelY.toFixed(2)}" text-anchor="middle"
                    font-family="Inter, sans-serif" font-size="${tile.labelFontSize.toFixed(2)}" font-weight="600" fill="#14261C">${escapeXml(tile.label)}</text>`
              : ""
          }
          ${
            tile.dimText
              ? `<rect x="${(tile.tx + tile.tw / 2 - dimPillW / 2).toFixed(2)}" y="${(dimY - 2.3).toFixed(2)}" width="${dimPillW.toFixed(2)}" height="3.0" rx="0.6" fill="#FFFFFF" fill-opacity="0.82"/>
                 <text x="${(tile.tx + tile.tw / 2).toFixed(2)}" y="${dimY.toFixed(2)}" text-anchor="middle"
                    font-family="Inter, sans-serif" font-size="2.1" fill="#4A6355">${escapeXml(tile.dimText)}</text>`
              : ""
          }
        </g>`;
    })
    .join("\n");

  const { legendY, legendRows, visibleLegendRows, totalPlants } = layout;
  const extraCount = legendRows.length - visibleLegendRows.length;
  const legendSvg = showLegend
    ? `
  <line x1="${margin}" y1="${legendY}" x2="${pageW - margin}" y2="${legendY}" stroke="#D1E7D8" stroke-width="0.4"/>
  <text x="${margin}" y="${legendY + 4.8}" font-family="Inter, sans-serif" font-size="3.1" font-weight="700" fill="#1F7A4C">Crop Legend &amp; Planting Summary (${layout.tiles.length} Beds • ${totalPlants} Plants)</text>
  <text x="${colX.crop.toFixed(2)}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">CROP</text>
  <text x="${colX.status.toFixed(2)}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">STATUS</text>
  <text x="${colX.beds.toFixed(2)}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">BEDS</text>
  <text x="${colX.area.toFixed(2)}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">AREA</text>
  <text x="${colX.plants.toFixed(2)}" y="${legendY + 9.2}" font-family="Inter, sans-serif" font-size="2.3" font-weight="700" fill="#4A6355">PLANTS</text>
  ${visibleLegendRows
    .map((row, idx) => {
      const ry = legendY + 13.8 + idx * 4.8;
      const statusColor = row.status === "planned" ? "#B45309" : "#1F7A4C";
      const dashAttr = row.status === "planned" ? 'stroke-dasharray="1.1,0.8"' : "";
      return `
  <rect x="${colX.crop.toFixed(2)}" y="${(ry - 2.6).toFixed(2)}" width="3.2" height="3.2" rx="0.5" fill="${row.fillColor}" stroke="${row.borderColor}" stroke-width="0.35" ${dashAttr}/>
  <text x="${(colX.crop + 5).toFixed(2)}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${escapeXml(row.label)}</text>
  <text x="${colX.status.toFixed(2)}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.5" font-weight="600" fill="${statusColor}">${row.status === "planned" ? "Planned" : "Active"}</text>
  <text x="${colX.beds.toFixed(2)}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${row.bedCount}</text>
  <text x="${colX.area.toFixed(2)}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" fill="#14261C">${escapeXml(formatArea(row.areaSqM, farm.defaultUnit))}</text>
  <text x="${colX.plants.toFixed(2)}" y="${ry.toFixed(2)}" font-family="Inter, sans-serif" font-size="2.6" font-weight="600" fill="#14261C">${row.plantCount}</text>`;
    })
    .join("")}
  ${
    extraCount > 0
      ? `<text x="${margin}" y="${(legendY + 13.8 + visibleLegendRows.length * 4.8 + 0.5).toFixed(2)}" font-family="Inter, sans-serif" font-size="2.2" fill="#4A6355">+${extraCount} more crop${extraCount === 1 ? "" : "s"} in full schedule</text>`
      : ""
  }`
    : `<text x="${margin}" y="${pageH - margin - 2}" font-family="Inter, sans-serif" font-size="2.8" fill="#4A6355">Total Beds: ${layout.tiles.length} • Total Plants: ${totalPlants} • Generated by FarmPlotter</text>`;

  const { compassX, compassY, scaleX, scaleY, barMm, barLabel, scaleDenom } = layout;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}">
  <defs>
    ${clipDefs}
    ${iconSymbolDefs}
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
