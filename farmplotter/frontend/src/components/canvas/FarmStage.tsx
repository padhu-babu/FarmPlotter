import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import { Layer, Line, Stage, Transformer } from "react-konva";
import {
  Calculator,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Sprout,
  Unlock,
  X,
} from "lucide-react";
import { getEffectiveDefaultTile, useFarmStore } from "../../store/useFarmStore";
import { computeSubdivision, hasTileOverlap, toMeters } from "../../utils/geometry";
import { EdgeAddHandles } from "./EdgeAddHandles";
import { PIXELS_PER_METER, TileShape } from "./TileShape";

interface FarmStageProps {
  stageRef: React.RefObject<Konva.Stage | null>;
  mobileSheetOpen?: boolean;
}

export function FarmStage({ stageRef, mobileSheetOpen = false }: FarmStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());
  const pinchStateRef = useRef<{ dist: number; center: { x: number; y: number } } | null>(null);
  const pendingMobileFocusRef = useRef(false);
  const pendingFullFitRef = useRef(false);
  const transitionHeightRef = useRef<number>(0);
  const prevMobileSheetRef = useRef(mobileSheetOpen);

  const [size, setSize] = useState(() => ({
    width: typeof window !== "undefined" ? Math.min(window.innerWidth, 900) : 390,
    height:
      typeof window !== "undefined" ? Math.max(280, window.innerHeight - 160) : 520,
  }));
  const [stagePos, setStagePos] = useState({ x: 40, y: 40 });
  const [stageScale, setStageScale] = useState(1);

  const farm = useFarmStore((s) => s.farm);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const snapEnabled = useFarmStore((s) => s.snapEnabled);
  const edgeAlignment = useFarmStore((s) => s.edgeAlignment);
  const walkwayGap_m = useFarmStore((s) => s.walkwayGap_m);
  const fitRequest = useFarmStore((s) => s.fitRequest);
  const zoomRequest = useFarmStore((s) => s.zoomRequest);
  const fieldMode = useFarmStore((s) => s.fieldMode);

  const selectTile = useFarmStore((s) => s.selectTile);
  const updateTile = useFarmStore((s) => s.updateTile);
  const addTileOnEdge = useFarmStore((s) => s.addTileOnEdge);
  const setSnapEnabled = useFarmStore((s) => s.setSnapEnabled);
  const setFieldMode = useFarmStore((s) => s.setFieldMode);
  const setCalculatorsModalOpen = useFarmStore((s) => s.setCalculatorsModalOpen);
  const setBedPainterModalOpen = useFarmStore((s) => s.setBedPainterModalOpen);

  const visibleTiles = useMemo(() => {
    if (viewFilter === "all") return farm.tiles;
    return farm.tiles.filter((t) => t.status === viewFilter);
  }, [farm.tiles, viewFilter]);

  const snapStep_m = snapEnabled
    ? toMeters(farm.defaultUnit === "m" ? 0.25 : 0.5, farm.defaultUnit)
    : 0;

  const registerNode = useCallback((id: string, node: Konva.Group | null) => {
    if (node) nodeMapRef.current.set(id, node);
    else nodeMapRef.current.delete(id);
  }, []);

  // Resize observer for viewport canvas
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Attach Transformer to selected node (disabled in glove-friendly Field Mode)
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const node = selectedTileId ? nodeMapRef.current.get(selectedTileId) : null;
    if (!fieldMode && node && visibleTiles.some((t) => t.id === selectedTileId)) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedTileId, visibleTiles, fieldMode]);

  const fitToFarm = useCallback(() => {
    if (visibleTiles.length === 0) {
      setStageScale(1);
      setStagePos({ x: 40, y: 40 });
      return;
    }
    const minX = Math.min(...visibleTiles.map((t) => t.x_m)) * PIXELS_PER_METER;
    const minY = Math.min(...visibleTiles.map((t) => t.y_m)) * PIXELS_PER_METER;
    const maxX =
      Math.max(...visibleTiles.map((t) => t.x_m + t.width_m)) * PIXELS_PER_METER;
    const maxY =
      Math.max(...visibleTiles.map((t) => t.y_m + t.height_m)) * PIXELS_PER_METER;
    const contentW = Math.max(80, maxX - minX);
    const contentH = Math.max(80, maxY - minY);
    const pad = 90;
    const nextScale = Math.min(
      1.6,
      Math.max(
        0.25,
        Math.min((size.width - pad * 2) / contentW, (size.height - pad * 2) / contentH)
      )
    );
    setStageScale(nextScale);
    setStagePos({
      x: size.width / 2 - (minX + contentW / 2) * nextScale,
      y: size.height / 2 - (minY + contentH / 2) * nextScale,
    });
  }, [visibleTiles, size.width, size.height]);

  const focusSelectedTile = useCallback(() => {
    const target = visibleTiles.find((t) => t.id === selectedTileId) ?? null;
    if (!target) {
      fitToFarm();
      return;
    }
    const minX = target.x_m * PIXELS_PER_METER;
    const minY = target.y_m * PIXELS_PER_METER;
    const contentW = Math.max(40, target.width_m * PIXELS_PER_METER);
    const contentH = Math.max(40, target.height_m * PIXELS_PER_METER);
    const pad = 28;
    const nextScale = Math.min(
      1.35,
      Math.max(
        0.25,
        Math.min((size.width - pad * 2) / contentW, (size.height - pad * 2) / contentH)
      )
    );
    setStageScale(nextScale);
    setStagePos({
      x: size.width / 2 - (minX + contentW / 2) * nextScale,
      y: size.height / 2 - (minY + contentH / 2) * nextScale,
    });
  }, [visibleTiles, selectedTileId, size.width, size.height, fitToFarm]);

  useEffect(() => {
    const wasOpen = prevMobileSheetRef.current;
    prevMobileSheetRef.current = mobileSheetOpen;
    if (mobileSheetOpen && !wasOpen) {
      transitionHeightRef.current = size.height;
      pendingMobileFocusRef.current = true;
      pendingFullFitRef.current = false;
    } else if (!mobileSheetOpen && wasOpen) {
      transitionHeightRef.current = size.height;
      pendingFullFitRef.current = true;
      pendingMobileFocusRef.current = false;
    }
  }, [mobileSheetOpen, size.height]);

  useEffect(() => {
    if (mobileSheetOpen && pendingMobileFocusRef.current) {
      if (size.height !== transitionHeightRef.current) {
        pendingMobileFocusRef.current = false;
        focusSelectedTile();
        return;
      }
      const timer = setTimeout(() => {
        if (pendingMobileFocusRef.current) {
          pendingMobileFocusRef.current = false;
          focusSelectedTile();
        }
      }, 60);
      return () => clearTimeout(timer);
    }
    if (!mobileSheetOpen && pendingFullFitRef.current) {
      if (size.height !== transitionHeightRef.current) {
        pendingFullFitRef.current = false;
        fitToFarm();
        return;
      }
      const timer = setTimeout(() => {
        if (pendingFullFitRef.current) {
          pendingFullFitRef.current = false;
          fitToFarm();
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [mobileSheetOpen, size.width, size.height, focusSelectedTile, fitToFarm]);

  useEffect(() => {
    if (mobileSheetOpen) {
      focusSelectedTile();
    }
    // Re-center only when switching selected tile while mobile sheet is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTileId]);

  useEffect(() => {
    if (fitRequest > 0) fitToFarm();
  }, [fitRequest, fitToFarm]);

  useEffect(() => {
    if (zoomRequest !== 0) {
      setStageScale((s) => Math.min(3, Math.max(0.25, s + zoomRequest * 0.15)));
    }
  }, [zoomRequest]);

  // Subtle background grid lines in world coordinates
  const gridLines = useMemo(() => {
    const stepPx =
      toMeters(farm.defaultUnit === "m" ? 1 : 2, farm.defaultUnit) *
      PIXELS_PER_METER;
    const startX = Math.floor(-stagePos.x / stageScale / stepPx - 2) * stepPx;
    const endX =
      Math.ceil((size.width - stagePos.x) / stageScale / stepPx + 2) * stepPx;
    const startY = Math.floor(-stagePos.y / stageScale / stepPx - 2) * stepPx;
    const endY =
      Math.ceil((size.height - stagePos.y) / stageScale / stepPx + 2) * stepPx;

    const lines: { key: string; points: number[]; major: boolean }[] = [];
    for (let gx = startX, i = 0; gx <= endX && i < 180; gx += stepPx, i++) {
      lines.push({
        key: `vx-${gx}`,
        points: [gx, startY, gx, endY],
        major: Math.round(gx / stepPx) % 5 === 0,
      });
    }
    for (let gy = startY, i = 0; gy <= endY && i < 180; gy += stepPx, i++) {
      lines.push({
        key: `hy-${gy}`,
        points: [startX, gy, endX, gy],
        major: Math.round(gy / stepPx) % 5 === 0,
      });
    }
    return lines;
  }, [farm.defaultUnit, size.width, size.height, stagePos, stageScale]);

  const selectedTile =
    visibleTiles.find((t) => t.id === selectedTileId) ?? null;
  const defaultTile = getEffectiveDefaultTile(farm);

  const totalPlants = useMemo(
    () => visibleTiles.reduce((sum, t) => sum + computeSubdivision(t).cellCount, 0),
    [visibleTiles]
  );

  return (
    <main
      ref={containerRef}
      data-tour="farm-canvas"
      className="print:hidden relative flex-1 min-w-0 h-full bg-white overflow-hidden select-none touch-none"
    >
      <div className="absolute inset-0 overflow-hidden">
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={stagePos.x}
        y={stagePos.y}
        scaleX={stageScale}
        scaleY={stageScale}
        draggable
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setStagePos({ x: e.target.x(), y: e.target.y() });
          }
        }}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage()) {
            selectTile(null);
          }
        }}
        onTap={(e) => {
          if (e.target === e.target.getStage()) {
            selectTile(null);
          }
        }}
        onTouchMove={(e) => {
          const touches = e.evt.touches;
          if (touches.length !== 2) return;
          e.evt.preventDefault();
          const stage = e.target.getStage();
          if (!stage) return;
          if (stage.isDragging()) stage.stopDrag();

          const rect = stage.container().getBoundingClientRect();
          const p1 = { x: touches[0].clientX - rect.left, y: touches[0].clientY - rect.top };
          const p2 = { x: touches[1].clientX - rect.left, y: touches[1].clientY - rect.top };
          const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

          const prev = pinchStateRef.current;
          if (!prev) {
            pinchStateRef.current = { dist, center };
            return;
          }
          if (prev.dist <= 0) return;

          const oldScale = stageScale;
          const nextScale = Math.min(3, Math.max(0.25, oldScale * (dist / prev.dist)));
          const pointTo = {
            x: (center.x - stagePos.x) / oldScale,
            y: (center.y - stagePos.y) / oldScale,
          };
          const dx = center.x - prev.center.x;
          const dy = center.y - prev.center.y;
          setStageScale(nextScale);
          setStagePos({
            x: center.x - pointTo.x * nextScale + dx,
            y: center.y - pointTo.y * nextScale + dy,
          });
          pinchStateRef.current = { dist, center };
        }}
        onTouchEnd={() => {
          pinchStateRef.current = null;
        }}
        onWheel={(e) => {
          e.evt.preventDefault();
          const stage = e.target.getStage();
          if (!stage) return;
          const oldScale = stage.scaleX();
          const pointer = stage.getPointerPosition();
          if (!pointer) return;
          const mousePointTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
          };
          const factor = 1.07;
          const direction = e.evt.deltaY > 0 ? -1 : 1;
          const nextScale = Math.min(
            3,
            Math.max(0.25, direction > 0 ? oldScale * factor : oldScale / factor)
          );
          setStageScale(nextScale);
          setStagePos({
            x: pointer.x - mousePointTo.x * nextScale,
            y: pointer.y - mousePointTo.y * nextScale,
          });
        }}
      >
        {/* Static Grid Layer */}
        <Layer listening={false}>
          {gridLines.map((line) => (
            <Line
              key={line.key}
              points={line.points}
              stroke={line.major ? "#D1E7D8" : "#EEF5F0"}
              strokeWidth={(line.major ? 1.1 : 0.7) / stageScale}
            />
          ))}
        </Layer>

        {/* Interactive Farm Tiles Layer */}
        <Layer>
          {visibleTiles.map((tile) => (
            <TileShape
              key={tile.id}
              tile={tile}
              isSelected={tile.id === selectedTileId}
              isOverlapping={hasTileOverlap(tile, farm.tiles)}
              snapStep_m={snapStep_m}
              locked={fieldMode}
              onSelect={() => selectTile(tile.id)}
              onDoubleClick={() => {
                if (!fieldMode) setBedPainterModalOpen(true);
              }}
              onUpdateGeometry={updateTile}
              registerNode={registerNode}
            />
          ))}

          <Transformer
            ref={transformerRef}
            rotateEnabled={false}
            flipEnabled={false}
            keepRatio={false}
            borderStroke="#2E9E63"
            borderStrokeWidth={2}
            anchorStroke="#1F7A4C"
            anchorFill="#FFFFFF"
            anchorSize={11}
            boundBoxFunc={(oldBox, newBox) =>
              newBox.width < 18 || newBox.height < 18 ? oldBox : newBox
            }
          />

          {selectedTile && !fieldMode && (
            <EdgeAddHandles
              tile={selectedTile}
              defaultWidth_m={defaultTile.width_m}
              defaultHeight_m={defaultTile.height_m}
              stageScale={stageScale}
              alignment={edgeAlignment}
              walkwayGap_m={walkwayGap_m}
              onAddEdge={(edge) => addTileOnEdge(selectedTile.id, edge)}
            />
          )}
        </Layer>
      </Stage>
      </div>

      {/* Canvas HUD: compact pill during mobile split-sheet preview, full HUD otherwise */}
      {mobileSheetOpen ? (
        <div className="absolute top-2 right-2 bg-white/95 backdrop-blur border border-[#D1E7D8] rounded-lg shadow-xs px-1.5 py-1 flex items-center gap-1 text-[11px] text-[#14261C]">
          <button
            type="button"
            onClick={focusSelectedTile}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-[#ECF7F0] rounded font-medium cursor-pointer"
          >
            <Maximize2 className="w-3 h-3 text-[#1F7A4C]" />
            Focus
          </button>
          <span className="w-px h-3.5 bg-[#D1E7D8]" />
          <button
            type="button"
            onClick={fitToFarm}
            className="px-1.5 py-0.5 hover:bg-[#ECF7F0] rounded font-medium cursor-pointer"
          >
            All
          </button>
        </div>
      ) : (
        <div className="absolute bottom-3 left-2 right-2 sm:right-auto sm:bottom-4 sm:left-4 bg-white/95 backdrop-blur border border-[#D1E7D8] rounded-xl shadow-sm px-2 sm:px-2.5 py-1.5 flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2 text-xs text-[#14261C]">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              title="Zoom Out"
              onClick={() => setStageScale((s) => Math.max(0.25, s / 1.15))}
              className="p-1 hover:bg-[#ECF7F0] rounded-md cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono font-semibold w-10 text-center">
              {Math.round(stageScale * 100)}%
            </span>
            <button
              type="button"
              title="Zoom In"
              onClick={() => setStageScale((s) => Math.min(3, s * 1.15))}
              className="p-1 hover:bg-[#ECF7F0] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="hidden sm:inline w-px h-4 bg-[#D1E7D8]" />

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={fitToFarm}
              className="inline-flex items-center gap-1 px-2 py-1 hover:bg-[#ECF7F0] rounded-md font-medium cursor-pointer"
            >
              <Maximize2 className="w-3 h-3 text-[#1F7A4C]" />
              Fit
            </button>

            <button
              type="button"
              onClick={() => setSnapEnabled(!snapEnabled)}
              className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                snapEnabled
                  ? "bg-[#ECF7F0] text-[#1F7A4C]"
                  : "text-[#4A6355] hover:bg-[#F7FAF8]"
              }`}
            >
              Snap: {snapEnabled ? "On" : "Off"}
            </button>
          </div>

          <span className="hidden sm:inline w-px h-4 bg-[#D1E7D8]" />

          <span className="font-medium text-[#4A6355] px-1 text-[11px] sm:text-xs">
            {visibleTiles.length} Bed{visibleTiles.length === 1 ? "" : "s"} •{" "}
            {totalPlants} Plants
          </span>
        </div>
      )}

      {/* Field Mode Lock Indicator */}
      {fieldMode && (
        <div className="absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#B45309] text-white text-xs font-semibold shadow-sm">
          <Lock className="w-3.5 h-3.5" />
          <span>Field Mode Locked</span>
          <button
            type="button"
            onClick={() => setFieldMode(false)}
            className="ml-1 px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-[11px] cursor-pointer"
          >
            Unlock
          </button>
        </div>
      )}

      {/* Glove-Friendly Single-Handed Field Action Sheet */}
      {fieldMode && selectedTile && !mobileSheetOpen && (
        <div
          role="region"
          aria-label="Field Mode Quick Actions"
          className="absolute bottom-14 sm:bottom-4 left-2 right-2 sm:left-auto sm:right-4 sm:w-80 z-30 bg-white/98 backdrop-blur border-2 border-[#1F7A4C] rounded-2xl shadow-xl p-3 flex flex-col gap-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#14261C] truncate">
                {selectedTile.style.label}
              </div>
              <div className="text-xs text-[#4A6355]">
                {computeSubdivision(selectedTile).cellCount} plants •{" "}
                <span className="uppercase font-semibold">
                  {selectedTile.status}
                </span>
                {selectedTile.plantedAt ? ` • Planted ${selectedTile.plantedAt}` : ""}
              </div>
            </div>
            <button
              type="button"
              aria-label="Deselect bed"
              onClick={() => selectTile(null)}
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#4A6355] hover:bg-[#ECF7F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                updateTile(selectedTile.id, {
                  status: selectedTile.status === "active" ? "planned" : "active",
                })
              }
              className="min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border border-[#D1E7D8] bg-[#F7FAF8] hover:bg-[#ECF7F0] text-[#14261C] cursor-pointer"
            >
              {selectedTile.status === "active" ? "Move to Planned" : "Mark Active"}
            </button>

            <button
              type="button"
              onClick={() =>
                updateTile(selectedTile.id, {
                  status: "active",
                  plantedAt: new Date().toISOString().slice(0, 10),
                })
              }
              className="min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold bg-[#1F7A4C] hover:bg-[#17603B] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sprout className="w-4 h-4" />
              Planted Today
            </button>

            <button
              type="button"
              onClick={() => setCalculatorsModalOpen(true)}
              className="min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border border-[#B8DEC6] bg-[#ECF7F0] hover:bg-[#DDF2E5] text-[#1F7A4C] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              Soil &amp; Drip Calc
            </button>

            <button
              type="button"
              onClick={() => setFieldMode(false)}
              className="min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border border-[#FCD34D] bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              Unlock Canvas
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
