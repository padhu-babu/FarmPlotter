import type Konva from "konva";
import type { Tile } from "../../types/farm";

export const PIXELS_PER_METER = 60;

export type GeometryPatch = Partial<
  Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">
>;

export function handleKonvaTransformEnd(
  node: Konva.Node,
  tile: Pick<Tile, "id" | "width_m" | "height_m">,
  onUpdateGeometry: (id: string, patch: GeometryPatch) => void,
  snapStep_m = 0
) {
  const scaleX = node.scaleX();
  const scaleY = node.scaleY();
  const baseW_px = node.width() > 0 ? node.width() : tile.width_m * PIXELS_PER_METER;
  const baseH_px = node.height() > 0 ? node.height() : tile.height_m * PIXELS_PER_METER;

  const rawW_px = baseW_px * scaleX;
  const rawH_px = baseH_px * scaleY;

  const minPx = 0.25 * PIXELS_PER_METER;
  const absW_px = Math.max(minPx, Math.abs(rawW_px));
  const absH_px = Math.max(minPx, Math.abs(rawH_px));
  const nextX_px = rawW_px < 0 ? node.x() + rawW_px : node.x();
  const nextY_px = rawH_px < 0 ? node.y() + rawH_px : node.y();

  node.scaleX(1);
  node.scaleY(1);
  node.rotation(0);

  const snap = (m: number) =>
    snapStep_m > 0 ? Math.round(m / snapStep_m) * snapStep_m : m;

  onUpdateGeometry(tile.id, {
    x_m: Number(snap(nextX_px / PIXELS_PER_METER).toFixed(4)),
    y_m: Number(snap(nextY_px / PIXELS_PER_METER).toFixed(4)),
    width_m: Number(Math.max(0.25, snap(absW_px / PIXELS_PER_METER)).toFixed(4)),
    height_m: Number(Math.max(0.25, snap(absH_px / PIXELS_PER_METER)).toFixed(4)),
  });
}
