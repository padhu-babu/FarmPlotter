import { describe, expect, it, vi } from "vitest";
import type Konva from "konva";
import { handleKonvaTransformEnd, PIXELS_PER_METER } from "./tileTransform";

describe("handleKonvaTransformEnd", () => {
  it("normalizes scale to 1 and falls back to tile dimensions when Group width() is 0", () => {
    let sx = 1.5;
    let sy = 2;
    let rot = 0;
    const mockNode = {
      scaleX: (v?: number) => (v === undefined ? sx : ((sx = v), mockNode)),
      scaleY: (v?: number) => (v === undefined ? sy : ((sy = v), mockNode)),
      rotation: (v?: number) => (v === undefined ? rot : ((rot = v), mockNode)),
      width: () => 0,
      height: () => 0,
      x: () => 120,
      y: () => 60,
    } as unknown as Konva.Node;

    const onUpdate = vi.fn();
    handleKonvaTransformEnd(
      mockNode,
      { id: "t1", width_m: 2, height_m: 1 },
      onUpdate
    );

    expect(sx).toBe(1);
    expect(sy).toBe(1);
    expect(onUpdate).toHaveBeenCalledWith("t1", {
      x_m: 120 / PIXELS_PER_METER,
      y_m: 60 / PIXELS_PER_METER,
      width_m: 3,
      height_m: 2,
    });
  });
});
