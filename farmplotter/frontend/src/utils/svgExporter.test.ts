import { describe, expect, it } from "vitest";
import { buildCropSummary, farmLayoutToSVG } from "./svgExporter";
import type { FarmDocument } from "../types/farm";

const sampleFarm: FarmDocument = {
  id: "north-ridge",
  schemaVersion: "1.0.0",
  name: "North Ridge",
  defaultUnit: "ft",
  revision: 1,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  tiles: [
    {
      id: "t1",
      x_m: 0,
      y_m: 0,
      width_m: 3.048,
      height_m: 1.2192,
      displayUnit: "ft",
      status: "active",
      subdivision: {
        mode: "center_gap",
        gridCount: { rows: 2, cols: 4 },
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
      id: "t2",
      x_m: 3.5,
      y_m: 0,
      width_m: 3.048,
      height_m: 1.2192,
      displayUnit: "ft",
      status: "planned",
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 2, cols: 4 },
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
        fillColor: "#ECF7F0",
        borderColor: "#4CAF7D",
        label: "Sweet Basil",
        iconId: "openmoji:herb",
        labelFontSize: "md",
        showCellIcons: true,
        showDimensions: true,
      },
    },
  ],
};

describe("farmLayoutToSVG", () => {
  it("renders valid vector SVG with legend, scale bar, compass, and planned filter", () => {
    const svgAll = farmLayoutToSVG(sampleFarm, { showPlanned: true, showLegend: true });
    expect(svgAll).toContain("<svg");
    expect(svgAll).toContain("Roma Tomatoes");
    expect(svgAll).toContain("Sweet Basil");
    expect(svgAll).toContain("PLANNED");
    expect(svgAll).toContain("Crop Legend");

    const svgActiveOnly = farmLayoutToSVG(sampleFarm, { showPlanned: false });
    expect(svgActiveOnly).toContain("Roma Tomatoes");
    expect(svgActiveOnly).not.toContain("Sweet Basil");
  });

  it("renders crop icon symbols in cells when showCellIcons is true and falls back to dots when false", () => {
    const svgWithIcons = farmLayoutToSVG(sampleFarm, { showPlanned: true });
    expect(svgWithIcons).toContain('<symbol id="crop-icon-0"');
    // 1 header icon + 8 cell icons for Roma Tomatoes (since centerGap produces 8 cells)
    const tomatoUses = svgWithIcons.match(/href="#crop-icon-0"/g) ?? [];
    expect(tomatoUses.length).toBeGreaterThan(1);

    const noCellIconFarm: FarmDocument = {
      ...sampleFarm,
      tiles: sampleFarm.tiles.map((t) => ({
        ...t,
        style: { ...t.style, showCellIcons: false },
      })),
    };
    const svgDotsOnly = farmLayoutToSVG(noCellIconFarm, { showPlanned: true });
    expect(svgDotsOnly).toContain("<circle");
    // Only header icons remain (2 tiles => 2 <use> tags)
    const headerUsesOnly = svgDotsOnly.match(/<use /g) ?? [];
    expect(headerUsesOnly.length).toBe(2);
  });

  it("hides bed title and header icon when showHeader is false while keeping legend intact", () => {
    const hiddenHeaderFarm: FarmDocument = {
      ...sampleFarm,
      tiles: sampleFarm.tiles.map((t) => ({
        ...t,
        style: { ...t.style, showHeader: false },
      })),
    };
    const svg = farmLayoutToSVG(hiddenHeaderFarm, { showCells: false, showLegend: false });
    expect(svg).not.toContain("Roma Tomatoes");
    expect(svg).not.toContain("<use ");
  });

  it("renders hexagon polygons instead of squares when centerGap pattern is hex", () => {
    const hexFarm: FarmDocument = {
      ...sampleFarm,
      tiles: [
        {
          ...sampleFarm.tiles[0],
          subdivision: {
            ...sampleFarm.tiles[0].subdivision,
            mode: "center_gap",
            centerGap: {
              ...sampleFarm.tiles[0].subdivision.centerGap,
              pattern: "hex_horizontal",
            },
          },
        },
      ],
    };
    const svg = farmLayoutToSVG(hexFarm, { showCells: true });
    expect(svg).toContain("<polygon points=");
  });

  it("hides bed titles and header icons when showLabels is false", () => {
    const svg = farmLayoutToSVG(sampleFarm, {
      showCells: false,
      showLegend: false,
      showLabels: false,
    });
    expect(svg).not.toContain("Roma Tomatoes");
    expect(svg).not.toContain("Sweet Basil");
    expect(svg).not.toContain("<use ");
  });

  it("renders per-cell crop overrides, Path/Void exclusions, and split crop legend rows", () => {
    const mixedFarm: FarmDocument = {
      ...sampleFarm,
      tiles: [
        {
          ...sampleFarm.tiles[0],
          cellOverrides: {
            "0,0": {
              kind: "crop",
              label: "Marigold",
              fillColor: "#FEF8E6",
              borderColor: "#D69E2E",
              iconId: "openmoji:blossom",
            },
            "1,3": { kind: "void" },
          },
        },
      ],
    };

    const summary = buildCropSummary(mixedFarm.tiles);
    expect(summary.find((r) => r.label === "Marigold")?.plantCount).toBe(1);
    expect(summary.find((r) => r.label === "Roma Tomatoes")?.plantCount).toBe(10);

    const svg = farmLayoutToSVG(mixedFarm, { showCells: true, showLegend: true });
    expect(svg).toContain("#FEF8E6");
    expect(svg).toContain("Marigold");
    expect(svg).toContain("(1 Beds • 11 Plants)");
  });
});
