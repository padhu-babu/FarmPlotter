import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  buildCropSummary,
  computeBlueprintLayout,
  formatArea,
  type BlueprintExportOptions,
} from "./blueprintLayout";
import { getCropIconDataUri } from "./cropIcons";
import { getHexVertices } from "./geometry";
import type { FarmDocument } from "../types/farm";

export interface PdfExportOptions extends BlueprintExportOptions {
  showTable?: boolean;
}

type RgbTuple = [number, number, number];

const MM_TO_PT = 72 / 25.4;
const WHITE_RGB: RgbTuple = [255, 255, 255];
const BRAND_DARK_RGB: RgbTuple = [20, 38, 28];
const BRAND_MUTED_RGB: RgbTuple = [74, 99, 85];
const BRAND_GREEN_RGB: RgbTuple = [31, 122, 76];
const BORDER_LIGHT_RGB: RgbTuple = [209, 231, 216];
const PLANNED_BADGE_BG_RGB: RgbTuple = [254, 243, 199];
const PLANNED_TEXT_RGB: RgbTuple = [180, 83, 9];

const pngIconCache = new Map<string, string>();

function hexToRgb(hex: string): RgbTuple {
  const normalized = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : "#ECF7F0";
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ];
}

function blendRgb(fg: RgbTuple, bg: RgbTuple, alpha: number): RgbTuple {
  return [
    Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
    Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
    Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
  ];
}

async function loadCropIconPng(
  iconId?: string,
  opacity = 1
): Promise<string | undefined> {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return undefined;
  }
  const key = iconId || "openmoji:seedling";
  const cacheKey = `${key}@${opacity}`;
  const cached = pngIconCache.get(cacheKey);
  if (cached) return cached;

  const dataUri = getCropIconDataUri(key);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.globalAlpha = opacity;
        ctx.drawImage(img, 0, 0, size, size);
        const pngUrl = canvas.toDataURL("image/png");
        pngIconCache.set(cacheKey, pngUrl);
        resolve(pngUrl);
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUri;
  });
}

function setDash(doc: jsPDF, pattern: number[]): void {
  const internalDoc = doc as unknown as {
    setLineDashPattern?: (dashArray: number[], dashPhase: number) => void;
  };
  internalDoc.setLineDashPattern?.(pattern, 0);
}

export async function buildFarmPDFDoc(
  farm: FarmDocument,
  options: PdfExportOptions = {}
): Promise<jsPDF> {
  const format = options.paperSize ?? "a4";
  const orientation = options.orientation ?? "landscape";
  const showTable = options.showTable ?? options.showLegend ?? true;

  // PDF Page 1 always reserves full printable space for the plot; Page 2 holds the legend table.
  const layout = computeBlueprintLayout(farm, {
    ...options,
    paperSize: format,
    orientation,
    showLegend: false,
  });

  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format,
  });

  const { pageW, pageH, margin } = layout;

  // Outer blueprint sheet border
  doc.setDrawColor(...BORDER_LIGHT_RGB);
  doc.setLineWidth(0.5);
  doc.rect(
    margin - 3,
    margin - 3,
    pageW - 2 * (margin - 3),
    pageH - 2 * (margin - 3)
  );

  if (layout.tiles.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6 * MM_TO_PT);
    doc.setTextColor(...BRAND_DARK_RGB);
    doc.text(`${farm.name} — No Visible Farm Beds`, pageW / 2, pageH / 2, {
      align: "center",
    });
    return doc;
  }

  // Pre-rasterize crop icons used in visible tiles (browser-only; no-op in Node tests)
  const iconMap = new Map<string, string>();
  const iconSpecs = new Map<string, { id: string; opacity: number }>();
  for (const t of layout.tiles) {
    const id = t.iconId || "openmoji:seedling";
    if (t.showIcon) {
      iconSpecs.set(`${id}@1`, { id, opacity: 1 });
    }
    const opacity = t.isPlanned ? 0.65 : 1;
    for (const c of t.cells) {
      if (c.cellIconSize !== null) {
        const cellId = c.iconId || id;
        iconSpecs.set(`${cellId}@${opacity}`, { id: cellId, opacity });
      }
    }
  }
  await Promise.all(
    Array.from(iconSpecs.entries()).map(async ([cacheKey, spec]) => {
      const png = await loadCropIconPng(spec.id, spec.opacity);
      if (png) iconMap.set(cacheKey, png);
    })
  );

  // Page 1 Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.2 * MM_TO_PT);
  doc.setTextColor(...BRAND_DARK_RGB);
  doc.text(`${farm.name} — Farm Layout Blueprint`, margin, margin + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(3.0 * MM_TO_PT);
  doc.setTextColor(...BRAND_MUTED_RGB);
  doc.text(
    `Scale ~1:${layout.scaleDenom} | Solid = Active | Dashed = Planned`,
    margin,
    margin + 9.2
  );

  // Scale bar
  const { scaleX, scaleY, barMm, barLabel, compassX, compassY } = layout;
  doc.setDrawColor(...BRAND_DARK_RGB);
  doc.setLineWidth(0.55);
  doc.line(scaleX, scaleY, scaleX + barMm, scaleY);
  doc.setLineWidth(0.45);
  doc.line(scaleX, scaleY - 1.2, scaleX, scaleY + 1.2);
  doc.line(scaleX + barMm, scaleY - 1.2, scaleX + barMm, scaleY + 1.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(2.4 * MM_TO_PT);
  doc.setTextColor(...BRAND_DARK_RGB);
  doc.text(barLabel, scaleX + barMm / 2, scaleY - 1.8, { align: "center" });

  // North arrow
  doc.setFillColor(...BRAND_GREEN_RGB);
  doc.triangle(
    compassX,
    compassY - 4.5,
    compassX - 1.6,
    compassY + 0.5,
    compassX,
    compassY - 0.6,
    "F"
  );
  doc.triangle(
    compassX,
    compassY - 4.5,
    compassX + 1.6,
    compassY + 0.5,
    compassX,
    compassY - 0.6,
    "F"
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(2.6 * MM_TO_PT);
  doc.setTextColor(...BRAND_DARK_RGB);
  doc.text("N", compassX, compassY - 5.4, { align: "center" });

  // Vector farm beds
  for (const tile of layout.tiles) {
    const tileFillRgb = blendRgb(hexToRgb(tile.fill), WHITE_RGB, 0.72);
    const tileBorderRgb = hexToRgb(tile.border);

    doc.setFillColor(...tileFillRgb);
    doc.setDrawColor(...tileBorderRgb);
    doc.setLineWidth(0.55);
    setDash(doc, tile.isPlanned ? [2.2, 1.5] : []);
    doc.roundedRect(tile.tx, tile.ty, tile.tw, tile.th, 1, 1, "FD");
    setDash(doc, []);

    // Subdivision cells & crop icons / plant dots
    if (tile.cells.length > 0) {
      const cellStrokeRgb = blendRgb(BRAND_GREEN_RGB, tileFillRgb, 0.28);
      const dotFillRgb = blendRgb(BRAND_GREEN_RGB, tileFillRgb, 0.85);
      const iconKey = tile.iconId || "openmoji:seedling";
      const cellOpacity = tile.isPlanned ? 0.65 : 1;
      const cellIconCacheKey = `${iconKey}@${cellOpacity}`;
      const cellIconPng = iconMap.get(cellIconCacheKey);

      for (const c of tile.cells) {
        if (c.isVoid) {
          doc.setFillColor(...WHITE_RGB);
          doc.setDrawColor(148, 163, 184);
          doc.setLineWidth(0.2);
          setDash(doc, [0.8, 0.8]);
          if (c.isHex) {
            const pts = getHexVertices(
              c.cx,
              c.cy,
              Math.max(0.4, c.hexRadius ?? Math.min(c.rw, c.rh) * 0.48),
              c.hexOrientation ?? "pointy"
            );
            const deltas: number[][] = [];
            for (let i = 1; i < pts.length; i++) {
              deltas.push([pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y]);
            }
            doc.lines(deltas, pts[0].x, pts[0].y, [1, 1], "FD", true);
          } else {
            doc.rect(c.rx, c.ry, c.rw, c.rh, "FD");
          }
          setDash(doc, []);
          continue;
        }

        const customFill = c.fillColor
          ? blendRgb(hexToRgb(c.fillColor), WHITE_RGB, 0.72)
          : null;
        const customBorder = c.borderColor ? hexToRgb(c.borderColor) : cellStrokeRgb;
        doc.setDrawColor(...customBorder);
        doc.setLineWidth(0.2);
        if (customFill) {
          doc.setFillColor(...customFill);
        }
        const drawStyle = customFill ? "FD" : "S";

        if (c.isHex) {
          const pts = getHexVertices(
            c.cx,
            c.cy,
            Math.max(0.4, c.hexRadius ?? Math.min(c.rw, c.rh) * 0.48),
            c.hexOrientation ?? "pointy"
          );
          const deltas: number[][] = [];
          for (let i = 1; i < pts.length; i++) {
            deltas.push([pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y]);
          }
          setDash(doc, [0.8, 0.8]);
          doc.lines(deltas, pts[0].x, pts[0].y, [1, 1], drawStyle, true);
          setDash(doc, []);
        } else {
          doc.rect(c.rx, c.ry, c.rw, c.rh, drawStyle);
        }

        const cIconKey = `${c.iconId || iconKey}@${cellOpacity}`;
        const cIconPng = iconMap.get(cIconKey) ?? cellIconPng;
        if (c.cellIconSize !== null && cIconPng) {
          doc.addImage(
            cIconPng,
            "PNG",
            c.cx - c.cellIconSize / 2,
            c.cy - c.cellIconSize / 2,
            c.cellIconSize,
            c.cellIconSize,
            cIconKey
          );
        } else {
          const cDotRgb = c.borderColor ? hexToRgb(c.borderColor) : dotFillRgb;
          doc.setFillColor(...cDotRgb);
          doc.circle(c.cx, c.cy, c.dotR, "F");
        }
      }
    }

    // Planned badge
    if (tile.isPlanned && tile.tw >= 14 && tile.th >= 9) {
      doc.setFillColor(...PLANNED_BADGE_BG_RGB);
      doc.roundedRect(tile.tx + 1.2, tile.ty + 1.1, 11.5, 3.2, 0.8, 0.8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(1.9 * MM_TO_PT);
      doc.setTextColor(...PLANNED_TEXT_RGB);
      doc.text("PLANNED", tile.tx + 6.95, tile.ty + 3.35, { align: "center" });
    }

    // Header crop icon
    if (tile.showIcon) {
      const headerIconKey = `${tile.iconId || "openmoji:seedling"}@1`;
      const iconPng = iconMap.get(headerIconKey);
      if (iconPng) {
        doc.addImage(
          iconPng,
          "PNG",
          tile.tx + tile.tw - tile.iconSize - 1.2,
          tile.ty + 1.0,
          tile.iconSize,
          tile.iconSize,
          headerIconKey
        );
      }
    }

    // Bed label with subtle backing pill for readability over cell icons
    const pillBgRgb = blendRgb(WHITE_RGB, tileFillRgb, 0.82);
    if (tile.showHeader) {
      const labelY = tile.ty + Math.min(tile.th * 0.45, 5.2);
      const labelFontPt = tile.labelFontSize * MM_TO_PT;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(labelFontPt);
      const pillW = Math.min(
        tile.tw - 4,
        Math.max(10, doc.getTextWidth(tile.label) + 3.6)
      );
      const pillH = tile.labelFontSize + 1.4;
      doc.setFillColor(...pillBgRgb);
      doc.roundedRect(
        tile.tx + tile.tw / 2 - pillW / 2,
        labelY - tile.labelFontSize - 0.15,
        pillW,
        pillH,
        0.8,
        0.8,
        "F"
      );
      doc.setTextColor(...BRAND_DARK_RGB);
      doc.text(tile.label, tile.tx + tile.tw / 2, labelY, {
        align: "center",
        maxWidth: Math.max(4, tile.tw - 4),
      });
    }

    // Internal bottom dimension callout
    if (tile.dimText) {
      const dimY = tile.ty + tile.th - 1.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(2.1 * MM_TO_PT);
      const dimPillW = Math.min(
        tile.tw - 4,
        Math.max(12, doc.getTextWidth(tile.dimText) + 3)
      );
      doc.setFillColor(...pillBgRgb);
      doc.roundedRect(
        tile.tx + tile.tw / 2 - dimPillW / 2,
        dimY - 2.3,
        dimPillW,
        3.0,
        0.6,
        0.6,
        "F"
      );
      doc.setTextColor(...BRAND_MUTED_RGB);
      doc.text(tile.dimText, tile.tx + tile.tw / 2, dimY, {
        align: "center",
        maxWidth: Math.max(4, tile.tw - 3),
      });
    }
  }

  // Page 1 compact footer (full page height above is dedicated to the farm plot)
  const { totalPlants } = layout;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(2.8 * MM_TO_PT);
  doc.setTextColor(...BRAND_MUTED_RGB);
  doc.text(
    `Total Beds: ${layout.tiles.length} • Total Plants: ${totalPlants} • ${
      showTable ? "Crop Legend & Schedule on Page 2" : "Generated by FarmPlotter"
    }`,
    margin,
    pageH - margin - 2
  );

  // Page 2: Full Planting Schedule Table with Color Swatches
  if (showTable && layout.visibleTiles.length > 0) {
    doc.addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...BRAND_DARK_RGB);
    doc.text(`${farm.name} — Crop Legend & Planting Schedule`, margin, margin + 4);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...BRAND_MUTED_RGB);
    doc.text(
      `Total Beds: ${layout.visibleTiles.length}  |  Total Plants: ${totalPlants}  |  Colors match blueprint map`,
      margin,
      margin + 9
    );

    const summary = buildCropSummary(layout.visibleTiles);
    autoTable(doc, {
      startY: margin + 13,
      margin: { left: margin, right: margin },
      head: [["Color", "Crop / Plot", "Status", "Beds", "Total Area", "Plant Count"]],
      body: summary.map((row) => [
        "",
        row.label,
        row.status === "planned" ? "Planned" : "Active",
        String(row.bedCount),
        formatArea(row.areaSqM, farm.defaultUnit),
        String(row.plantCount),
      ]),
      styles: {
        fontSize: 9,
        textColor: BRAND_DARK_RGB,
        valign: "middle",
      },
      headStyles: {
        fillColor: BRAND_GREEN_RGB,
        textColor: WHITE_RGB,
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [247, 250, 248],
      },
      columnStyles: {
        0: { cellWidth: 16, halign: "center" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right", fontStyle: "bold" },
      },
      didParseCell: (data) => {
        if (data.section === "head") {
          if (data.column.index === 0) {
            data.cell.styles.halign = "center";
          } else if (data.column.index >= 3) {
            data.cell.styles.halign = "right";
          }
          return;
        }
        if (data.section === "body" && data.column.index === 2) {
          const row = summary[data.row.index];
          if (row) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.textColor =
              row.status === "planned" ? PLANNED_TEXT_RGB : BRAND_GREEN_RGB;
          }
        }
      },
      didDrawCell: (data) => {
        if (data.section === "body" && data.column.index === 0) {
          const row = summary[data.row.index];
          if (!row) return;
          const swatchSize = 4.6;
          const sx = data.cell.x + (data.cell.width - swatchSize) / 2;
          const sy = data.cell.y + (data.cell.height - swatchSize) / 2;
          const fillRgb = blendRgb(hexToRgb(row.fillColor), WHITE_RGB, 0.85);
          const borderRgb = hexToRgb(row.borderColor);

          doc.setFillColor(...fillRgb);
          doc.setDrawColor(...borderRgb);
          doc.setLineWidth(0.45);
          setDash(doc, row.status === "planned" ? [1.2, 0.9] : []);
          doc.roundedRect(sx, sy, swatchSize, swatchSize, 0.8, 0.8, "FD");
          setDash(doc, []);
        }
      },
    });
  }

  return doc;
}

export async function exportFarmPDF(
  farm: FarmDocument,
  options: PdfExportOptions = {}
): Promise<void> {
  const doc = await buildFarmPDFDoc(farm, options);
  const slug = farm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "farm";
  doc.save(`${slug}-blueprint.pdf`);
}
