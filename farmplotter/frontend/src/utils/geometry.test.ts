import { describe, expect, it } from "vitest";
import {
  computeSubdivision,
  fromMeters,
  getHexVertices,
  rectsOverlap,
  snapTileToEdge,
  toMeters,
} from "./geometry";
import type { Tile } from "../types/farm";

function makeTile(overrides: Partial<Tile> = {}): Tile {
  return {
    id: "t1",
    x_m: 0,
    y_m: 0,
    width_m: toMeters(10, "ft"),
    height_m: toMeters(4, "ft"),
    displayUnit: "ft",
    status: "active",
    subdivision: {
      mode: "center_gap",
      gridCount: { rows: 2, cols: 4 },
      centerGap: {
        gapX_m: toMeters(1.5, "ft"),
        gapY_m: toMeters(1.5, "ft"),
        displayUnit: "ft",
        edgeMarginMode: "half_gap",
        customMargin_m: 0,
        centerRemainder: true,
      },
    },
    style: {
      fillColor: "#ECF7F0",
      borderColor: "#1F7A4C",
      label: "Tomatoes",
      labelFontSize: "md",
      showCellIcons: true,
      showDimensions: true,
    },
    ...overrides,
  };
}

describe("unit conversion", () => {
  it("round-trips ft, in, cm, and m accurately", () => {
    for (const unit of ["m", "cm", "ft", "in"] as const) {
      const m = toMeters(12.5, unit);
      expect(Math.abs(fromMeters(m, unit) - 12.5)).toBeLessThan(1e-9);
    }
  });
});

describe("computeSubdivision", () => {
  it("partitions exact rows x cols in grid_count mode", () => {
    const tile = makeTile({
      width_m: 4,
      height_m: 2,
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 2, cols: 5 },
        centerGap: {
          gapX_m: 0.5,
          gapY_m: 0.5,
          displayUnit: "m",
          edgeMarginMode: "half_gap",
          customMargin_m: 0,
          centerRemainder: true,
        },
      },
    });
    const res = computeSubdivision(tile);
    expect(res.rows).toBe(2);
    expect(res.cols).toBe(5);
    expect(res.cellCount).toBe(10);
    expect(res.cells[0].w_m).toBeCloseTo(0.8);
    expect(res.cells[0].h_m).toBeCloseTo(1.0);
  });

  it("places plant centers exactly gap apart in half_gap mode", () => {
    // 10 ft x 4 ft with 1.5 ft gap => 6 cols x 2 rows = 12 plants, 1.0 ft remX, 1.0 ft remY
    const tile = makeTile();
    const res = computeSubdivision(tile);
    expect(res.cols).toBe(6);
    expect(res.rows).toBe(2);
    expect(res.cellCount).toBe(12);
    expect(fromMeters(res.remainderX_m, "ft")).toBeCloseTo(1.0, 6);
    expect(fromMeters(res.remainderY_m, "ft")).toBeCloseTo(1.0, 6);
    const deltaX = res.cells[1].cx_m - res.cells[0].cx_m;
    expect(fromMeters(deltaX, "ft")).toBeCloseTo(1.5, 6);
  });

  it("computes true unused remainder in custom margin mode", () => {
    const tile = makeTile({
      width_m: 4.4,
      height_m: 2.0,
      subdivision: {
        mode: "center_gap",
        gridCount: { rows: 2, cols: 4 },
        centerGap: {
          gapX_m: 1.0,
          gapY_m: 1.0,
          displayUnit: "m",
          edgeMarginMode: "custom",
          customMargin_m: 0.5,
          centerRemainder: true,
        },
      },
    });
    const res = computeSubdivision(tile);
    // usableW = 4.4 - 1.0 = 3.4 => 4 plants at 1.0m apart => 0.4m unused remainder
    expect(res.cols).toBe(4);
    expect(res.remainderX_m).toBeCloseTo(0.4, 6);
    expect(res.cells[0].cx_m).toBeCloseTo(0.7, 6);
    expect(res.cells[3].cx_m).toBeCloseTo(3.7, 6);
  });
});

describe("edge snapping & overlap", () => {
  it("attaches flush tiles to all four edges without overlap", () => {
    const anchor = makeTile({ x_m: 10, y_m: 10, width_m: 3, height_m: 2 });
    for (const edge of ["north", "south", "east", "west"] as const) {
      const pos = snapTileToEdge(anchor, edge, 3, 2, "center", 0);
      const neighbor = makeTile({ id: edge, ...pos, width_m: 3, height_m: 2 });
      expect(rectsOverlap(anchor, neighbor)).toBe(false);
    }
  });

  it("detects true interior overlap", () => {
    const a = makeTile({ x_m: 0, y_m: 0, width_m: 3, height_m: 2 });
    const b = makeTile({ id: "t2", x_m: 2.5, y_m: 1, width_m: 3, height_m: 2 });
    expect(rectsOverlap(a, b)).toBe(true);
  });
});

describe("hexagonal & auto-best spacing", () => {
  const makeHexTile = (wFt: number, hFt: number, sFt: number, pattern: "square" | "hex_horizontal" | "hex_vertical" | "hex_auto_best") =>
    makeTile({
      width_m: toMeters(wFt, "ft"),
      height_m: toMeters(hFt, "ft"),
      subdivision: {
        mode: "center_gap",
        gridCount: { rows: 1, cols: 1 },
        centerGap: {
          gapX_m: toMeters(sFt, "ft"),
          gapY_m: toMeters(sFt, "ft"),
          displayUnit: "ft",
          edgeMarginMode: "half_gap",
          customMargin_m: 0,
          centerRemainder: true,
          pattern,
        },
      },
    });

  it("keeps Square on 10x4 ft @ 1.0 ft when Square beats Hex", () => {
    const res = computeSubdivision(makeHexTile(10, 4, 1.0, "hex_auto_best"));
    expect(res.cellCount).toBe(40);
    expect(res.spacingComparison?.squareCount).toBe(40);
    expect(res.spacingComparison?.chosenPattern).toBe("square");
    expect(res.cells.every((c) => !c.isHex)).toBe(true);
  });

  it("keeps Square on 8x4 ft @ 1.0 ft tie", () => {
    const res = computeSubdivision(makeHexTile(8, 4, 1.0, "hex_auto_best"));
    expect(res.cellCount).toBe(32);
    expect(res.spacingComparison?.chosenPattern).toBe("square");
  });

  it("selects Hex-H on 10x4 ft @ 0.75 ft (75 vs 65, +15.4%)", () => {
    const res = computeSubdivision(makeHexTile(10, 4, 0.75, "hex_auto_best"));
    expect(res.cellCount).toBe(75);
    expect(res.spacingComparison?.squareCount).toBe(65);
    expect(res.spacingComparison?.hexHorizontalCount).toBe(75);
    expect(res.spacingComparison?.chosenPattern).toBe("hex_horizontal");
    expect(res.spacingComparison?.gainPct).toBeCloseTo(15.38, 1);
    expect(res.cells.every((c) => c.isHex)).toBe(true);
  });

  it("selects Hex-H on 10x4 ft @ 0.5 ft (176 vs 160, +10%)", () => {
    const res = computeSubdivision(makeHexTile(10, 4, 0.5, "hex_auto_best"));
    expect(res.cellCount).toBe(176);
    expect(res.spacingComparison?.squareCount).toBe(160);
    expect(res.spacingComparison?.chosenPattern).toBe("hex_horizontal");
    expect(res.spacingComparison?.gainPct).toBeCloseTo(10.0, 1);
  });

  it("selects Hex-V on 50x2.5 ft @ 0.5 ft (518 vs 500, +3.6%)", () => {
    const res = computeSubdivision(makeHexTile(50, 2.5, 0.5, "hex_auto_best"));
    expect(res.cellCount).toBe(518);
    expect(res.spacingComparison?.squareCount).toBe(500);
    expect(res.spacingComparison?.hexVerticalCount).toBe(518);
    expect(res.spacingComparison?.chosenPattern).toBe("hex_vertical");
    expect(res.spacingComparison?.gainPct).toBeCloseTo(3.6, 1);
    expect(res.cells.every((c) => c.isHex)).toBe(true);
  });

  it("maintains minimum center-to-center distance >= S in explicit hex layouts", () => {
    const spacing_m = toMeters(1.0, "ft");
    const res = computeSubdivision(makeHexTile(6, 4, 1.0, "hex_horizontal"));
    for (let i = 0; i < res.cells.length; i++) {
      for (let j = i + 1; j < res.cells.length; j++) {
        const dx = res.cells[i].cx_m - res.cells[j].cx_m;
        const dy = res.cells[i].cy_m - res.cells[j].cy_m;
        const dist = Math.hypot(dx, dy);
        expect(dist + 1e-6).toBeGreaterThanOrEqual(spacing_m);
      }
    }
  });

  it("generates pointy-top and flat-top 6-vertex hexagon coordinates", () => {
    const pointy = getHexVertices(10, 10, 5, "pointy");
    expect(pointy).toHaveLength(6);
    expect(pointy[0].x).toBeCloseTo(10, 6);
    expect(pointy[0].y).toBeCloseTo(5, 6); // top vertex

    const flat = getHexVertices(10, 10, 5, "flat");
    expect(flat).toHaveLength(6);
    expect(flat[0].x).toBeCloseTo(15, 6); // right vertex
    expect(flat[0].y).toBeCloseTo(10, 6);
  });

  it("populates hex comparison counts upfront even when pattern is square", () => {
    const res = computeSubdivision(makeHexTile(10, 4, 0.75, "square"));
    expect(res.cellCount).toBe(65);
    expect(res.cells.every((c) => !c.isHex)).toBe(true);
    expect(res.spacingComparison).toEqual({
      squareCount: 65,
      hexHorizontalCount: 75,
      hexVerticalCount: 68,
      chosenPattern: "square",
      gainPct: 0,
    });
  });
});
