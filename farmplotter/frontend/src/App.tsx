import { useEffect, useMemo, useRef } from "react";
import type Konva from "konva";
import { TopCommandBar } from "./components/layout/TopCommandBar";
import { CropStudioSidebar } from "./components/panels/CropStudioSidebar";
import { TileInspector } from "./components/panels/TileInspector";
import { FarmStage } from "./components/canvas/FarmStage";
import { ExportModal } from "./components/modals/ExportModal";
import { useFarmStore } from "./store/useFarmStore";
import { farmLayoutToSVG } from "./utils/svgExporter";
import { toMeters } from "./utils/geometry";

export function App() {
  const stageRef = useRef<Konva.Stage | null>(null);
  const initLoad = useFarmStore((s) => s.initLoad);
  const farm = useFarmStore((s) => s.farm);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const updateTile = useFarmStore((s) => s.updateTile);
  const deleteTile = useFarmStore((s) => s.deleteTile);

  useEffect(() => {
    void initLoad();
  }, [initLoad]);

  // Global keyboard shortcuts: Undo/Redo, Delete, Arrow nudging (NFR-02)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isInput) return;

      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          useFarmStore.temporal.getState().redo();
        } else {
          useFarmStore.temporal.getState().undo();
        }
        return;
      }
      if (meta && e.key.toLowerCase() === "y") {
        e.preventDefault();
        useFarmStore.temporal.getState().redo();
        return;
      }

      if (!selectedTileId) return;
      const tile = farm.tiles.find((t) => t.id === selectedTileId);
      if (!tile) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteTile(selectedTileId);
        return;
      }

      const step = toMeters(e.shiftKey ? 1 : 0.25, tile.displayUnit);
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        updateTile(tile.id, { x_m: Number((tile.x_m - step).toFixed(4)) });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        updateTile(tile.id, { x_m: Number((tile.x_m + step).toFixed(4)) });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateTile(tile.id, { y_m: Number((tile.y_m - step).toFixed(4)) });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        updateTile(tile.id, { y_m: Number((tile.y_m + step).toFixed(4)) });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [farm.tiles, selectedTileId, updateTile, deleteTile]);

  const printSvg = useMemo(
    () =>
      farmLayoutToSVG(farm, {
        paperSize: "a4",
        orientation: "landscape",
        showPlanned: viewFilter !== "active",
        showLegend: true,
      }),
    [farm, viewFilter]
  );

  return (
    <>
      <div className="print:hidden w-screen h-screen overflow-hidden flex flex-col bg-white text-[#14261C]">
        <TopCommandBar />
        <div className="flex flex-1 min-h-0">
          <CropStudioSidebar />
          <FarmStage stageRef={stageRef} />
          <TileInspector />
        </div>
        <ExportModal stageRef={stageRef} />
      </div>

      {/* Dedicated @media print layout */}
      <div className="hidden print:block w-full bg-white">
        <img
          src={`data:image/svg+xml;utf8,${encodeURIComponent(printSvg)}`}
          alt="FarmPlotter Print Blueprint"
          className="w-full h-auto"
        />
      </div>
    </>
  );
}

export default App;
