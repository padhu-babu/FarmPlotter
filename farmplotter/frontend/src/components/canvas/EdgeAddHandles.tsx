import { useState } from "react";
import { Circle, Group, Rect, Text } from "react-konva";
import { PIXELS_PER_METER } from "./TileShape";
import { snapTileToEdge } from "../../utils/geometry";
import type { EdgeAlignment, EdgeDirection, Tile } from "../../types/farm";

interface EdgeAddHandlesProps {
  tile: Tile;
  defaultWidth_m: number;
  defaultHeight_m: number;
  stageScale: number;
  alignment: EdgeAlignment;
  walkwayGap_m: number;
  onAddEdge: (edge: EdgeDirection) => void;
}

const EDGES: EdgeDirection[] = ["north", "south", "east", "west"];

export function EdgeAddHandles({
  tile,
  defaultWidth_m,
  defaultHeight_m,
  stageScale,
  alignment,
  walkwayGap_m,
  onAddEdge,
}: EdgeAddHandlesProps) {
  const [hoveredEdge, setHoveredEdge] = useState<EdgeDirection | null>(null);

  const invScale = 1 / Math.max(0.25, stageScale);
  const offset = 20 * invScale;
  const radius = 12 * invScale;

  const x = tile.x_m * PIXELS_PER_METER;
  const y = tile.y_m * PIXELS_PER_METER;
  const w = tile.width_m * PIXELS_PER_METER;
  const h = tile.height_m * PIXELS_PER_METER;

  const positions: Record<EdgeDirection, { cx: number; cy: number }> = {
    north: { cx: x + w / 2, cy: y - offset },
    south: { cx: x + w / 2, cy: y + h + offset },
    west: { cx: x - offset, cy: y + h / 2 },
    east: { cx: x + w + offset, cy: y + h / 2 },
  };

  const previewW = defaultWidth_m * PIXELS_PER_METER;
  const previewH = defaultHeight_m * PIXELS_PER_METER;

  const previewPos = hoveredEdge
    ? snapTileToEdge(
        tile,
        hoveredEdge,
        defaultWidth_m,
        defaultHeight_m,
        alignment,
        walkwayGap_m
      )
    : null;

  return (
    <Group>
      {previewPos && (
        <Rect
          x={previewPos.x_m * PIXELS_PER_METER}
          y={previewPos.y_m * PIXELS_PER_METER}
          width={previewW}
          height={previewH}
          fill="#ECF7F0"
          opacity={0.65}
          stroke="#2E9E63"
          strokeWidth={1.5 * invScale}
          dash={[6 * invScale, 4 * invScale]}
          cornerRadius={6}
          listening={false}
        />
      )}

      {EDGES.map((edge) => {
        const pos = positions[edge];
        const isHover = hoveredEdge === edge;
        return (
          <Group
            key={edge}
            x={pos.cx}
            y={pos.cy}
            onMouseEnter={(e) => {
              setHoveredEdge(edge);
              const container = e.target.getStage()?.container();
              if (container) container.style.cursor = "pointer";
            }}
            onMouseLeave={(e) => {
              setHoveredEdge(null);
              const container = e.target.getStage()?.container();
              if (container) container.style.cursor = "default";
            }}
            onClick={(e) => {
              e.cancelBubble = true;
              onAddEdge(edge);
            }}
            onTap={(e) => {
              e.cancelBubble = true;
              onAddEdge(edge);
            }}
          >
            <Circle
              radius={radius}
              fill={isHover ? "#17603B" : "#1F7A4C"}
              stroke="#FFFFFF"
              strokeWidth={2 * invScale}
              shadowColor="#14261C"
              shadowBlur={4}
              shadowOpacity={0.2}
            />
            <Text
              text="+"
              x={-radius}
              y={-radius}
              width={radius * 2}
              height={radius * 2}
              align="center"
              verticalAlign="middle"
              fontSize={16 * invScale}
              fontStyle="bold"
              fill="#FFFFFF"
              listening={false}
            />
          </Group>
        );
      })}
    </Group>
  );
}
