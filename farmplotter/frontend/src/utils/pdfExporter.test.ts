import { describe, expect, it } from "vitest";
import { buildFarmPDFDoc } from "./pdfExporter";
import { buildCropSummary, computeBlueprintLayout } from "./blueprintLayout";
import type { FarmDocument } from "../types/farm";

const testFarm: FarmDocument = {
  id: "testing-farm",
  schemaVersion: "1.0.0",
  name: "Testing",
  defaultUnit: "ft",
  revision: 1,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  tiles: [
    {
      id: "lemon-bed",
      x_m: 0,
      y_m: 0,
      width_m: 6.5532,
      height_m: 3.6576,
      displayUnit: "ft",
      status: "active",
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 8, cols: 4 },
        centerGap: {
          gapX_m: 0.4572,
          gapY_m: 0.4572,
          displayUnit: "ft",
          edgeMarginMode: "half_gap",
          customMargin_m: 0,
          centerRemainder: true,
        },
      },
      style: {
        fillColor: "#FEF9C3",
        borderColor: "#CA8A04",
        label: "Lemon",
        iconId: "openmoji:lemon",
        labelFontSize: "md",
        showCellIcons: true,
        showDimensions: true,
      },
    },
    {
      id: "tomato-bed",
      x_m: 0,
      y_m: 3.6576,
      width_m: 6.5532,
      height_m: 3.6576,
      displayUnit: "ft",
      status: "active",
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 2, cols: 5 },
        centerGap: {
          gapX_m: 0.4572,
          gapY_m: 0.4572,
          displayUnit: "ft",
          edgeMarginMode: "half_gap",
          customMargin_m: 0,
          centerRemainder: true,
        },
      },
      style: {
        fillColor: "#FDE8E8",
        borderColor: "#E5534B",
        label: "Roma Tomatoes",
        iconId: "openmoji:tomato",
        labelFontSize: "md",
        showCellIcons: true,
        showDimensions: true,
      },
    },
    {
      id: "basil-planned",
      x_m: 7.0,
      y_m: 0,
      width_m: 3.048,
      height_m: 1.524,
      displayUnit: "ft",
      status: "planned",
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 2, cols: 3 },
        centerGap: {
          gapX_m: 0.4572,
          gapY_m: 0.4572,
          displayUnit: "ft",
          edgeMarginMode: "half_gap",
          customMargin_m: 0,
          centerRemainder: true,
        },
      },
      style: {
        fillColor: "#FDE8E8",
        borderColor: "#E5534B",
        label: "Sweet Basil",
        iconId: "openmoji:herb",
        labelFontSize: "md",
        showCellIcons: true,
        showDimensions: true,
      },
    },
  ],
};

describe("buildFarmPDFDoc", () => {
  it("renders portrait blueprint on page 1 and legend table with Color column on page 2", async () => {
    const doc = await buildFarmPDFDoc(testFarm, {
      paperSize: "a4",
      orientation: "portrait",
      showCells: true,
      showDimensions: true,
      showPlanned: true,
      showTable: true,
    });

    expect(doc.getNumberOfPages()).toBe(2);
    expect(Math.round(doc.internal.pageSize.getWidth())).toBe(210);
    expect(Math.round(doc.internal.pageSize.getHeight())).toBe(297);

    const pdfText = doc.output("datauristring");
    expect(pdfText.length).toBeGreaterThan(500);

    const rawPdf = doc.output();
    expect(rawPdf).toContain("Testing");
    expect(rawPdf).toContain("Scale ~1:");
    expect(rawPdf).toContain("Lemon");
    expect(rawPdf).toContain("Roma Tomatoes");
    expect(rawPdf).toContain("Sweet Basil");
    expect(rawPdf).toContain("PLANNED");
    expect(rawPdf).toContain("Color");
    expect(rawPdf).toContain("Crop Legend");
  });

  it("respects showPlanned, showDimensions, and showTable=false options", async () => {
    const doc = await buildFarmPDFDoc(testFarm, {
      paperSize: "letter",
      orientation: "landscape",
      showCells: false,
      showDimensions: false,
      showPlanned: false,
      showTable: false,
    });

    expect(doc.getNumberOfPages()).toBe(1);
    expect(Math.round(doc.internal.pageSize.getWidth())).toBe(279);
    expect(Math.round(doc.internal.pageSize.getHeight())).toBe(216);

    const rawPdf = doc.output();
    expect(rawPdf).toContain("Lemon");
    expect(rawPdf).toContain("Roma Tomatoes");
    expect(rawPdf).not.toContain("Sweet Basil");
    expect(rawPdf).not.toContain("21.5 ft");
    expect(rawPdf).toContain("Total Beds: 2");
  });

  it("preserves custom colors for planned crop legend rows", () => {
    const summary = buildCropSummary(testFarm.tiles);
    const plannedRow = summary.find((r) => r.status === "planned");
    const lemonRow = summary.find((r) => r.label === "Lemon");

    expect(plannedRow?.fillColor).toBe("#FDE8E8");
    expect(plannedRow?.borderColor).toBe("#E5534B");
    expect(lemonRow?.fillColor).toBe("#FEF9C3");
    expect(lemonRow?.borderColor).toBe("#CA8A04");
  });

  it("computes cellIconSize for cells when showCellIcons is true and omits it when false", () => {
    const layoutWithIcons = computeBlueprintLayout(testFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showCells: true,
    });
    const lemonTile = layoutWithIcons.tiles.find((t) => t.id === "lemon-bed");
    expect(lemonTile?.cells.length).toBe(32);
    expect(lemonTile?.cells.every((c) => c.cellIconSize !== null && c.cellIconSize > 0)).toBe(true);

    const noIconFarm: FarmDocument = {
      ...testFarm,
      tiles: testFarm.tiles.map((t) => ({
        ...t,
        style: { ...t.style, showCellIcons: false },
      })),
    };
    const layoutDotsOnly = computeBlueprintLayout(noIconFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showCells: true,
    });
    const lemonDots = layoutDotsOnly.tiles.find((t) => t.id === "lemon-bed");
    expect(lemonDots?.cells.every((c) => c.cellIconSize === null)).toBe(true);

    // Dense 12-row bed in a zoomed-out layout (~2.5mm cell height) still renders icons
    const denseFarm: FarmDocument = {
      ...testFarm,
      tiles: [
        ...testFarm.tiles,
        {
          ...testFarm.tiles[0],
          id: "mushroom-dense",
          x_m: 12,
          y_m: 8,
          subdivision: {
            ...testFarm.tiles[0].subdivision,
            gridCount: { rows: 12, cols: 4 },
          },
          style: {
            ...testFarm.tiles[0].style,
            label: "Mushroom",
            iconId: "openmoji:mushroom",
          },
        },
      ],
    };
    const denseLayout = computeBlueprintLayout(denseFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showCells: true,
    });
    const mushroomTile = denseLayout.tiles.find((t) => t.id === "mushroom-dense");
    expect(mushroomTile?.cells.length).toBe(48);
    expect(
      mushroomTile?.cells.every((c) => c.cellIconSize !== null && c.cellIconSize >= 1.3)
    ).toBe(true);
  });

  it("exports hexagonal bed cells to PDF without errors", async () => {
    const hexFarm: FarmDocument = {
      ...testFarm,
      tiles: [
        {
          ...testFarm.tiles[0],
          subdivision: {
            ...testFarm.tiles[0].subdivision,
            mode: "center_gap",
            centerGap: {
              ...testFarm.tiles[0].subdivision.centerGap,
              pattern: "hex_vertical",
            },
          },
        },
      ],
    };
    const doc = await buildFarmPDFDoc(hexFarm, { showCells: true });
    expect(doc.getNumberOfPages()).toBe(2);
    const rawPdf = doc.output();
    expect(rawPdf).toContain("h\nS");
  });

  it("uses full Page 1 height for the plot in PDF while keeping legend table on Page 2", async () => {
    const fullPageLayout = computeBlueprintLayout(testFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showLegend: false,
    });
    const inlineLegendLayout = computeBlueprintLayout(testFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showLegend: true,
    });

    expect(fullPageLayout.tiles[0].th).toBeGreaterThan(
      inlineLegendLayout.tiles[0].th
    );
    expect(fullPageLayout.scaleDenom).toBeLessThan(inlineLegendLayout.scaleDenom);

    const doc = await buildFarmPDFDoc(testFarm, {
      paperSize: "a4",
      orientation: "landscape",
      showTable: true,
    });
    expect(doc.getNumberOfPages()).toBe(2);
    const rawPdf = doc.output();
    expect(rawPdf).not.toContain("Crop Legend & Planting Summary");
    expect(rawPdf).toContain("Crop Legend & Schedule on Page 2");
    expect(rawPdf).toContain("Crop Legend & Planting Schedule");
  });

  it("exports mixed-crop and Path/Void cell overrides to PDF and Page 2 legend", async () => {
    const mixedFarm: FarmDocument = {
      ...testFarm,
      tiles: [
        {
          ...testFarm.tiles[0],
          cellOverrides: {
            "0,0": {
              kind: "crop",
              label: "Marigold",
              fillColor: "#FEF8E6",
              borderColor: "#D69E2E",
              iconId: "openmoji:blossom",
            },
            "0,1": { kind: "void" },
          },
        },
      ],
    };
    const doc = await buildFarmPDFDoc(mixedFarm, { showCells: true, showTable: true });
    expect(doc.getNumberOfPages()).toBe(2);
    const rawPdf = doc.output();
    expect(rawPdf).toContain("Marigold");
    expect(rawPdf).toContain("Total Plants: 31");
  });
});
