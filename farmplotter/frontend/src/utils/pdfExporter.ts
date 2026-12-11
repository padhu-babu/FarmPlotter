import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type Konva from "konva";
import { computeSubdivision, formatArea } from "./geometry";
import { buildCropSummary } from "./svgExporter";
import type { FarmDocument } from "../types/farm";

export interface PdfExportOptions {
  paperSize?: "a4" | "letter";
  orientation?: "landscape" | "portrait";
  showPlanned?: boolean;
  showTable?: boolean;
}

const MAX_RASTER_SIDE_PX = 4096;

export function exportFarmPDF(
  stage: Konva.Stage | null,
  farm: FarmDocument,
  options: PdfExportOptions = {}
): void {
  const format = options.paperSize ?? "a4";
  const orientation = options.orientation ?? "landscape";
  const showPlanned = options.showPlanned ?? true;
  const showTable = options.showTable ?? true;

  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(20, 38, 28);
  doc.text(`${farm.name} — Farm Layout Blueprint`, margin, margin + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(74, 99, 85);
  const visibleTiles = showPlanned
    ? farm.tiles
    : farm.tiles.filter((t) => t.status === "active");
  const totalPlants = visibleTiles.reduce(
    (sum, t) => sum + computeSubdivision(t).cellCount,
    0
  );
  doc.text(
    `Beds: ${visibleTiles.length}  |  Total Plants: ${totalPlants}  |  Solid = Active, Dashed = Planned`,
    margin,
    margin + 10
  );

  // Blueprint border
  doc.setDrawColor(209, 231, 216);
  doc.setLineWidth(0.4);
  doc.rect(margin - 3, margin - 3, pageW - 2 * (margin - 3), pageH - 2 * (margin - 3));

  if (stage) {
    const stageW = Math.max(1, stage.width());
    const stageH = Math.max(1, stage.height());
    const maxSafeRatio = Math.min(
      3,
      MAX_RASTER_SIDE_PX / stageW,
      MAX_RASTER_SIDE_PX / stageH
    );
    const pixelRatio = Math.max(1, Math.min(2, maxSafeRatio));
    const dataUrl = stage.toDataURL({ pixelRatio, mimeType: "image/png" });

    const boxX = margin;
    const boxY = margin + 14;
    const boxW = pageW - margin * 2;
    const boxH = pageH - margin * 2 - 16;
    const imgAspect = stageW / stageH;
    let renderW = boxW;
    let renderH = renderW / imgAspect;
    if (renderH > boxH) {
      renderH = boxH;
      renderW = renderH * imgAspect;
    }
    const offsetX = boxX + (boxW - renderW) / 2;
    const offsetY = boxY + (boxH - renderH) / 2;
    doc.addImage(dataUrl, "PNG", offsetX, offsetY, renderW, renderH);
  }

  if (showTable && visibleTiles.length > 0) {
    doc.addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(20, 38, 28);
    doc.text(`${farm.name} — Crop Legend & Planting Schedule`, margin, margin + 4);

    const summary = buildCropSummary(visibleTiles);
    autoTable(doc, {
      startY: margin + 9,
      head: [["Crop / Plot", "Status", "Beds", "Total Area", "Plant Count"]],
      body: summary.map((row) => [
        row.label,
        row.status === "planned" ? "Planned" : "Active",
        String(row.bedCount),
        formatArea(row.areaSqM, farm.defaultUnit),
        String(row.plantCount),
      ]),
      styles: {
        fontSize: 9,
        textColor: [20, 38, 28],
      },
      headStyles: {
        fillColor: [31, 122, 76],
        textColor: [255, 255, 255],
      },
      alternateRowStyles: {
        fillColor: [247, 250, 248],
      },
    });
  }

  const slug = farm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "farm";
  doc.save(`${slug}-blueprint.pdf`);
}
