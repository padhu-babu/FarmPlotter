import { describe, expect, it } from "vitest";
import {
  applyStarterPattern,
  applyStampToKeys,
  getBoxCellKeys,
  getColCellKeys,
  getRowCellKeys,
  replaceCropGroup,
  summarizeBedCells,
  type PaintStamp,
} from "./bedPainter";
import { cellOverrideKey, computeSubdivision } from "./geometry";
import type { Tile } from "../types/farm";

const baseTile: Tile = {
  id: "bed-1",
  x_m: 0,
  y_m: 0,
  width_m: 4,
  height_m: 2,
  displayUnit: "m",
  status: "active",
  subdivision: {
    mode: "grid_count",
    gridCount: { rows: 3, cols: 4 },
    centerGap: {
      gapX_m: 0.5,
      gapY_m: 0.5,
      displayUnit: "m",
      edgeMarginMode: "half_gap",
      customMargin_m: 0,
      centerRemainder: true,
    },
  },
  style: {
    fillColor: "#FEECEB",
    borderColor: "#E5534B",
    label: "Roma Tomatoes",
    iconId: "openmoji:tomato",
    labelFontSize: "md",
    showCellIcons: true,
    showDimensions: true,
  },
};

const basilStamp: PaintStamp = {
  kind: "crop",
  label: "Sweet Basil",
  fillColor: "#ECF7F0",
  borderColor: "#1F7A4C",
  iconId: "openmoji:herb",
};

describe("bedPainter helpers", () => {
  it("fills entire row, column, and rectangular box ranges and cleans overrides on reset", () => {
    const sub = computeSubdivision(baseTile);
    expect(sub.cells.length).toBe(12);

    // Fill Row 0 with Sweet Basil
    let overrides = applyStampToKeys(
      {},
      getRowCellKeys(sub.cells, 0),
      basilStamp,
      baseTile.style
    );
    expect(Object.keys(overrides)).toHaveLength(4);
    expect(overrides[cellOverrideKey(0, 2)]?.label).toBe("Sweet Basil");

    // Carve Column 3 into Path / Void
    overrides = applyStampToKeys(
      overrides,
      getColCellKeys(sub.cells, 3),
      { kind: "void" },
      baseTile.style
    );
    expect(overrides[cellOverrideKey(0, 3)]?.kind).toBe("void");
    expect(overrides[cellOverrideKey(2, 3)]?.kind).toBe("void");

    // Subtract void cells in computeSubdivision
    const modifiedSub = computeSubdivision({
      ...baseTile,
      cellOverrides: overrides,
    });
    expect(modifiedSub.cellCount).toBe(9);

    // Shift+Click box (1,1)..(2,2) back to base style removes overrides cleanly
    overrides = applyStampToKeys(
      overrides,
      getBoxCellKeys(sub.cells, 1, 1, 2, 2),
      { kind: "reset" },
      baseTile.style
    );
    expect(overrides[cellOverrideKey(1, 1)]).toBeUndefined();
    expect(overrides[cellOverrideKey(2, 2)]).toBeUndefined();
  });

  it("applies 1-click starter patterns and supports group crop replacement", () => {
    const sub = computeSubdivision(baseTile);

    const ring = applyStarterPattern(
      {},
      sub.cells,
      sub.rows,
      sub.cols,
      "ring",
      basilStamp,
      baseTile.style
    );
    const ringSummary = summarizeBedCells(sub.cells, ring, baseTile.style);
    const basilGroup = ringSummary.find((g) => g.label === "Sweet Basil");
    const baseGroup = ringSummary.find((g) => g.label === "Roma Tomatoes");
    // 3x4 grid perimeter has 10 border cells and 2 center cells
    expect(basilGroup?.count).toBe(10);
    expect(baseGroup?.count).toBe(2);

    // Replace all Sweet Basil border cells with Path / Void
    const swapped = replaceCropGroup(
      ring,
      sub.cells,
      basilGroup!.groupKey,
      { kind: "void" },
      baseTile.style
    );
    const afterSub = computeSubdivision({ ...baseTile, cellOverrides: swapped });
    expect(afterSub.cellCount).toBe(2);
  });

  it("applies L-shape starter cutout leaving a single rectangular tile non-rectangular", () => {
    const sub = computeSubdivision(baseTile);
    const lshape = applyStarterPattern(
      {},
      sub.cells,
      sub.rows,
      sub.cols,
      "lshape",
      basilStamp,
      baseTile.style
    );
    const after = computeSubdivision({ ...baseTile, cellOverrides: lshape });
    expect(after.cellCount).toBeLessThan(12);
    expect(after.cellCount).toBeGreaterThan(0);
  });
});
