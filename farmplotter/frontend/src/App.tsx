import { useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import { LayoutGrid, Palette, SlidersHorizontal, X } from "lucide-react";
import { TopCommandBar } from "./components/layout/TopCommandBar";
import { CropStudioSidebar } from "./components/panels/CropStudioSidebar";
import { TileInspector } from "./components/panels/TileInspector";
import { FarmStage } from "./components/canvas/FarmStage";
import { ExportModal } from "./components/modals/ExportModal";
import { DefaultTileModal } from "./components/modals/DefaultTileModal";
import { FarmlandsHome } from "./components/home/FarmlandsHome";
import { FeatureTour } from "./components/tour/FeatureTour";
import { useFarmStore } from "./store/useFarmStore";
import { farmLayoutToSVG } from "./utils/svgExporter";
import { toMeters } from "./utils/geometry";

type MobilePanel = "canvas" | "studio" | "inspector";

export function App() {
  const stageRef = useRef<Konva.Stage | null>(null);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("canvas");

  const initLoad = useFarmStore((s) => s.initLoad);
  const activeView = useFarmStore((s) => s.activeView);
  const farm = useFarmStore((s) => s.farm);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const exportModalOpen = useFarmStore((s) => s.exportModalOpen);
  const defaultTileModalOpen = useFarmStore((s) => s.defaultTileModalOpen);
  const tourOpen = useFarmStore((s) => s.tourOpen);
  const updateTile = useFarmStore((s) => s.updateTile);
  const deleteTile = useFarmStore((s) => s.deleteTile);
  const undo = useFarmStore((s) => s.undo);
  const redo = useFarmStore((s) => s.redo);

  useEffect(() => {
    void initLoad();
  }, [initLoad]);

  // Reset mobile drawer to canvas when switching farms/home
  useEffect(() => {
    setMobilePanel("canvas");
  }, [activeView, farm.id]);

  // Global keyboard shortcuts in editor: Undo/Redo, Delete, Arrow nudging (NFR-02)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeView !== "editor" ||
        exportModalOpen ||
        defaultTileModalOpen ||
        tourOpen
      ) {
        return;
      }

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
          redo();
        } else {
          undo();
        }
        return;
      }
      if (meta && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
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
  }, [
    activeView,
    exportModalOpen,
    defaultTileModalOpen,
    tourOpen,
    farm.tiles,
    selectedTileId,
    updateTile,
    deleteTile,
    undo,
    redo,
  ]);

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

  if (activeView === "home") {
    return (
      <>
        <FarmlandsHome />
        <FeatureTour />
      </>
    );
  }

  const selectedTile = farm.tiles.find((t) => t.id === selectedTileId) ?? null;

  return (
    <>
      <div className="print:hidden w-full max-w-full h-dvh overflow-hidden flex flex-col bg-white text-[#14261C]">
        <TopCommandBar />

        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {/* Desktop Left Sidebar */}
          <div className="hidden lg:flex h-full">
            <CropStudioSidebar />
          </div>

          {/* Center Interactive Canvas */}
          <FarmStage stageRef={stageRef} />

          {/* Desktop Right Sidebar */}
          <div className="hidden lg:flex h-full">
            <TileInspector />
          </div>

          {/* Mobile/Tablet Left Drawer: Crop & Style Studio */}
          {mobilePanel === "studio" && (
            <div className="lg:hidden absolute inset-0 z-40 flex">
              <div className="w-full max-w-[320px] h-full bg-[#F7FAF8] border-r border-[#D1E7D8] shadow-xl flex flex-col">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b border-[#D1E7D8] shrink-0">
                  <span className="text-xs font-semibold text-[#14261C]">
                    Crop &amp; Style Studio
                  </span>
                  <button
                    type="button"
                    aria-label="Close style drawer"
                    onClick={() => setMobilePanel("canvas")}
                    className="p-1 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <CropStudioSidebar mobileDrawer />
                </div>
              </div>
              <div
                className="flex-1 bg-[#14261C]/30"
                onClick={() => setMobilePanel("canvas")}
              />
            </div>
          )}

          {/* Mobile/Tablet Right Drawer: Tile Inspector */}
          {mobilePanel === "inspector" && (
            <div className="lg:hidden absolute inset-0 z-40 flex justify-end">
              <div
                className="flex-1 bg-[#14261C]/30"
                onClick={() => setMobilePanel("canvas")}
              />
              <div className="w-full max-w-[340px] h-full bg-white border-l border-[#D1E7D8] shadow-xl flex flex-col">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#F7FAF8] border-b border-[#D1E7D8] shrink-0">
                  <span className="text-xs font-semibold text-[#14261C]">
                    {selectedTile ? `Inspect: ${selectedTile.style.label}` : "Farm Summary"}
                  </span>
                  <button
                    type="button"
                    aria-label="Close inspector drawer"
                    onClick={() => setMobilePanel("canvas")}
                    className="p-1 rounded-lg text-[#4A6355] hover:bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <TileInspector mobileDrawer />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile/Tablet Bottom Navigation Bar */}
        <nav
          aria-label="Mobile workspace panels"
          className="lg:hidden shrink-0 h-14 bg-white border-t border-[#D1E7D8] grid grid-cols-3 z-30"
        >
          <button
            type="button"
            onClick={() => setMobilePanel("canvas")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              mobilePanel === "canvas"
                ? "text-[#1F7A4C] bg-[#ECF7F0]/60"
                : "text-[#4A6355]"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Canvas</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setMobilePanel(mobilePanel === "studio" ? "canvas" : "studio")
            }
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              mobilePanel === "studio"
                ? "text-[#1F7A4C] bg-[#ECF7F0]/60"
                : "text-[#4A6355]"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Style &amp; Icons</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setMobilePanel(mobilePanel === "inspector" ? "canvas" : "inspector")
            }
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              mobilePanel === "inspector"
                ? "text-[#1F7A4C] bg-[#ECF7F0]/60"
                : "text-[#4A6355]"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{selectedTile ? "Inspector" : "Summary"}</span>
            {selectedTile && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-[26%] w-1.5 h-1.5 rounded-full bg-[#1F7A4C]"
              />
            )}
          </button>
        </nav>

        <ExportModal stageRef={stageRef} />
        <DefaultTileModal />
        <FeatureTour />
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
