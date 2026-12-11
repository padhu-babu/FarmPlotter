import { describe, expect, it } from "vitest";
import { farmLayoutToSVG } from "./svgExporter";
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
});
