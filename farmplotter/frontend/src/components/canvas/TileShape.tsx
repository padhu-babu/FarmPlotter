import { useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from "react-konva";
import {
  cellOverrideKey,
  computeSubdivision,
  formatDimension,
  getHexVertices,
} from "../../utils/geometry";
import { resolveCellAppearance } from "../../utils/bedPainter";
import { loadCropIconImage } from "../../utils/cropIcons";
import type { Tile } from "../../types/farm";

import {
  handleKonvaTransformEnd,
  PIXELS_PER_METER,
  type GeometryPatch,
} from "./tileTransform";

export { handleKonvaTransformEnd, PIXELS_PER_METER };

interface TileShapeProps {
  tile: Tile;
  isSelected: boolean;
  isOverlapping: boolean;
  locked?: boolean;
  snapStep_m: number;
  onSelect: () => void;
  onDoubleClick?: () => void;
  onUpdateGeometry: (id: string, patch: GeometryPatch) => void;
  registerNode: (id: string, node: Konva.Group | null) => void;
}

export function TileShape({
  tile,
  isSelected,
  isOverlapping,
  locked = false,
  snapStep_m,
  onSelect,
  onDoubleClick,
  onUpdateGeometry,
  registerNode,
}: TileShapeProps) {
  const groupRef = useRef<Konva.Group | null>(null);
  const [, setIconTick] = useState(0);

  const widthPx = tile.width_m * PIXELS_PER_METER;
  const heightPx = tile.height_m * PIXELS_PER_METER;
  const xPx = tile.x_m * PIXELS_PER_METER;
  const yPx = tile.y_m * PIXELS_PER_METER;

  const sub = useMemo(() => computeSubdivision(tile), [tile]);
  const iconImage = loadCropIconImage(tile.style.iconId, () =>
    setIconTick((n) => n + 1)
  );

  useEffect(() => {
    registerNode(tile.id, groupRef.current);
    return () => registerNode(tile.id, null);
  }, [tile.id, registerNode]);

  const fillColor = tile.style.fillColor;
  const borderColor = isOverlapping ? "#DC2626" : tile.style.borderColor;

  const fontSize =
    tile.style.labelFontSize === "sm"
      ? 11
      : tile.style.labelFontSize === "lg"
        ? 16
        : 13;

  const dimLabel = `${formatDimension(tile.width_m, tile.displayUnit)} × ${formatDimension(tile.height_m, tile.displayUnit)}`;

  const cellLimitReached = sub.cells.length > 400;

  return (
    <Group
      ref={groupRef}
      id={tile.id}
      x={xPx}
      y={yPx}
      width={widthPx}
      height={heightPx}
      draggable={!locked}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onDblClick={(e) => {
        e.cancelBubble = true;
        onSelect();
        onDoubleClick?.();
      }}
      onDblTap={(e) => {
        e.cancelBubble = true;
        onSelect();
        onDoubleClick?.();
      }}
      onDragEnd={(e) => {
        const snap = (m: number) =>
          snapStep_m > 0 ? Math.round(m / snapStep_m) * snapStep_m : m;
        onUpdateGeometry(tile.id, {
          x_m: Number(snap(e.target.x() / PIXELS_PER_METER).toFixed(4)),
          y_m: Number(snap(e.target.y() / PIXELS_PER_METER).toFixed(4)),
        });
      }}
      onTransformEnd={(e) => {
        handleKonvaTransformEnd(e.target, tile, onUpdateGeometry, snapStep_m);
      }}
    >
      {/* Tile background + border */}
      <Rect
        width={widthPx}
        height={heightPx}
        fill={fillColor}
        opacity={tile.status === "planned" ? 0.85 : 0.92}
        stroke={isSelected ? "#2E9E63" : borderColor}
        strokeWidth={isSelected || isOverlapping ? 2.5 : 1.75}
        dash={
          isOverlapping
            ? [6, 4]
            : tile.status === "planned"
              ? [7, 4]
              : undefined
        }
        cornerRadius={6}
      />

      {/* Clipped internal cells, icons, and labels */}
      <Group
        clipX={0}
        clipY={0}
        clipWidth={widthPx}
        clipHeight={heightPx}
      >
        {/* Subdivision cells */}
        {!cellLimitReached &&
          sub.cells.map((cell) => {
            const cx = cell.cx_m * PIXELS_PER_METER;
            const cy = cell.cy_m * PIXELS_PER_METER;
            const rx = cell.x_m * PIXELS_PER_METER;
            const ry = cell.y_m * PIXELS_PER_METER;
            const rw = cell.w_m * PIXELS_PER_METER;
            const rh = cell.h_m * PIXELS_PER_METER;
            const iconSz = Math.min(22, Math.max(10, Math.min(rw, rh) * 0.45));

            const cellKey = cellOverrideKey(cell.row, cell.col);
            const app = resolveCellAppearance(cell, tile.cellOverrides, tile.style);
            const isVoid = app.kind === "void";
            const cellFill = isVoid
              ? "#FFFFFF"
              : app.isOverridden
                ? app.fillColor
                : undefined;
            const cellStroke = isVoid
              ? "#94A3B8"
              : app.isOverridden
                ? app.borderColor
                : "#1F7A4C";
            const cellIcon =
              !isVoid && tile.style.showCellIcons && rw >= 18 && rh >= 18
                ? app.isOverridden && app.iconId !== (tile.style.iconId || "openmoji:seedling")
                  ? loadCropIconImage(app.iconId, () => setIconTick((n) => n + 1))
                  : iconImage
                : undefined;

            return (
              <Group key={cellKey}>
                {cell.isHex ? (
                  <Line
                    points={getHexVertices(
                      cx,
                      cy,
                      Math.max(
                        4,
                        cell.hexRadius_m
                          ? cell.hexRadius_m * PIXELS_PER_METER
                          : Math.min(rw, rh) * 0.48
                      ),
                      cell.hexOrientation ?? "pointy"
                    ).flatMap((p) => [p.x, p.y])}
                    closed
                    fill={cellFill}
                    opacity={isVoid ? 0.65 : app.isOverridden ? 0.92 : 0.34}
                    stroke={cellStroke}
                    strokeWidth={0.8}
                    dash={[3, 3]}
                    listening={false}
                  />
                ) : (
                  <Rect
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    fill={cellFill}
                    stroke={cellStroke}
                    strokeWidth={0.8}
                    opacity={isVoid ? 0.65 : app.isOverridden ? 0.9 : 0.28}
                    dash={isVoid || !app.isOverridden ? [3, 3] : undefined}
                    listening={false}
                  />
                )}
                {!isVoid &&
                  (tile.style.showCellIcons && cellIcon && rw >= 18 && rh >= 18 ? (
                    <KonvaImage
                      image={cellIcon}
                      x={cx - iconSz / 2}
                      y={cy - iconSz / 2}
                      width={iconSz}
                      height={iconSz}
                      listening={false}
                      opacity={tile.status === "planned" ? 0.65 : 0.95}
                    />
                  ) : (
                    <Circle
                      x={cx}
                      y={cy}
                      radius={Math.min(4, Math.max(2, Math.min(rw, rh) * 0.1))}
                      fill={app.isOverridden ? app.borderColor : "#1F7A4C"}
                      opacity={0.75}
                      listening={false}
                    />
                  ))}
              </Group>
            );
          })}

        {/* Status Pill */}
        {tile.status === "planned" && widthPx >= 72 && (
          <Group x={8} y={7} listening={false}>
            <Rect width={56} height={16} fill="#FEF3C7" cornerRadius={4} />
            <Text
              text="PLANNED"
              width={56}
              height={16}
              align="center"
              verticalAlign="middle"
              fontSize={9}
              fontStyle="bold"
              fill="#B45309"
            />
          </Group>
        )}

        {/* Header Icon + Title + Variety */}
        {tile.style.showHeader !== false && (
          <>
            {iconImage && widthPx >= 50 && heightPx >= 36 && (
              <KonvaImage
                image={iconImage}
                x={widthPx - 26}
                y={6}
                width={18}
                height={18}
                listening={false}
              />
            )}

            <Group x={8} y={tile.status === "planned" ? 26 : 8} listening={false}>
              <Rect
                width={Math.max(20, widthPx - 38)}
                height={tile.style.variety ? 30 : 18}
                fill="#FFFFFF"
                opacity={0.78}
                cornerRadius={4}
              />
              <Text
                x={4}
                y={2}
                width={Math.max(16, widthPx - 46)}
                text={tile.style.label}
                fontSize={fontSize}
                fontStyle="bold"
                fill="#14261C"
                ellipsis
                wrap="none"
              />
              {tile.style.variety && (
                <Text
                  x={4}
                  y={fontSize + 4}
                  width={Math.max(16, widthPx - 46)}
                  text={tile.style.variety}
                  fontSize={10}
                  fill="#4A6355"
                  ellipsis
                  wrap="none"
                />
              )}
            </Group>
          </>
        )}
      </Group>

      {/* External bottom dimension callout */}
      {tile.style.showDimensions && (
        <Text
          x={0}
          y={heightPx + 4}
          width={widthPx}
          align="center"
          text={`${dimLabel} (${sub.cellCount})`}
          fontSize={11}
          fill="#4A6355"
          listening={false}
        />
      )}
    </Group>
  );
}
