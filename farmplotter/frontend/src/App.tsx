import { useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { TopCommandBar } from "./components/layout/TopCommandBar";
import { CropStudioSidebar } from "./components/panels/CropStudioSidebar";
import { TileInspector } from "./components/panels/TileInspector";
import { FarmStage } from "./components/canvas/FarmStage";
import { ExportModal } from "./components/modals/ExportModal";
import { DefaultTileModal } from "./components/modals/DefaultTileModal";
import { BedCalculatorsModal } from "./components/modals/BedCalculatorsModal";
import { CropCatalogModal } from "./components/modals/CropCatalogModal";
import { BedGridPainterModal } from "./components/modals/BedGridPainterModal";
import { FarmlandsHome } from "./components/home/FarmlandsHome";
import { FeatureTour } from "./components/tour/FeatureTour";
import { useFarmStore } from "./store/useFarmStore";
import { farmLayoutToSVG } from "./utils/svgExporter";
import { toMeters } from "./utils/geometry";

type MobilePanel = "canvas" | "studio" | "inspector";

export function App() {
  const stageRef = useRef<Konva.Stage | null>(null);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("canvas");
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const initLoad = useFarmStore((s) => s.initLoad);
  const activeView = useFarmStore((s) => s.activeView);
  const farm = useFarmStore((s) => s.farm);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const exportModalOpen = useFarmStore((s) => s.exportModalOpen);
  const defaultTileModalOpen = useFarmStore((s) => s.defaultTileModalOpen);
  const calculatorsModalOpen = useFarmStore((s) => s.calculatorsModalOpen);
  const cropCatalogModalOpen = useFarmStore((s) => s.cropCatalogModalOpen);
  const bedPainterModalOpen = useFarmStore((s) => s.bedPainterModalOpen);
  const setBedPainterModalOpen = useFarmStore((s) => s.setBedPainterModalOpen);
  const fieldMode = useFarmStore((s) => s.fieldMode);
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
        calculatorsModalOpen ||
        cropCatalogModalOpen ||
        bedPainterModalOpen ||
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

      if (!selectedTileId || fieldMode) return;
      const tile = farm.tiles.find((t) => t.id === selectedTileId);
      if (!tile) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteTile(selectedTileId);
        return;
      }

      if (e.key === "Enter" || e.key.toLowerCase() === "e") {
        e.preventDefault();
        setBedPainterModalOpen(true);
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
    calculatorsModalOpen,
    cropCatalogModalOpen,
    bedPainterModalOpen,
    setBedPainterModalOpen,
    fieldMode,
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
  const mobileSheetOpen = mobilePanel !== "canvas";

  return (
    <>
      <div className="print:hidden w-full max-w-full h-dvh overflow-hidden flex flex-col bg-white text-[#14261C]">
        <TopCommandBar />

        <div className="relative flex flex-1 flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Desktop Left Sidebar */}
          <div className="hidden lg:flex h-full">
            <CropStudioSidebar />
          </div>

          {/* Center Interactive Canvas (stays visible on mobile above the bottom sheet) */}
          <div
            className={
              mobileSheetOpen
                ? `${
                    mobileSheetExpanded
                      ? "h-[24%] min-h-[128px]"
                      : "h-[38%] min-h-[168px]"
                  } shrink-0 border-b border-[#D1E7D8] lg:border-b-0 lg:flex-1 lg:h-full min-w-0 flex`
                : "flex-1 min-w-0 min-h-0 flex"
            }
          >
            <FarmStage stageRef={stageRef} mobileSheetOpen={mobileSheetOpen} />
          </div>

          {/* Mobile/Tablet Split-Screen Bottom Sheet (keeps live canvas visible above) */}
          {mobileSheetOpen && (
            <div className="lg:hidden flex-1 min-h-0 bg-white flex flex-col overflow-hidden shadow-[0_-4px_16px_rgba(20,38,28,0.06)]">
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#F7FAF8] border-b border-[#D1E7D8] shrink-0">
                <span className="text-xs font-semibold text-[#14261C] truncate">
                  {mobilePanel === "studio"
                    ? selectedTile
                      ? `Style: ${selectedTile.style.label}`
                      : "Crop & Style Studio"
                    : selectedTile
                      ? `Inspect: ${selectedTile.style.label}`
                      : "Farm Summary"}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={
                      mobileSheetExpanded ? "Collapse panel height" : "Expand panel height"
                    }
                    title={mobileSheetExpanded ? "Show larger canvas" : "Expand panel"}
                    onClick={() => setMobileSheetExpanded((v) => !v)}
                    className="p-1 rounded-lg text-[#4A6355] hover:bg-white cursor-pointer"
                  >
                    {mobileSheetExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={
                      mobilePanel === "studio"
                        ? "Close style drawer"
                        : "Close inspector drawer"
                    }
                    onClick={() => setMobilePanel("canvas")}
                    className="p-1 rounded-lg text-[#4A6355] hover:bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div
                className={`flex-1 min-h-0 overflow-y-auto ${
                  mobilePanel === "studio" ? "bg-[#F7FAF8]" : "bg-white"
                }`}
              >
                {mobilePanel === "studio" ? (
                  <CropStudioSidebar mobileDrawer />
                ) : (
                  <TileInspector mobileDrawer />
                )}
              </div>
            </div>
          )}

          {/* Desktop Right Sidebar */}
          <div className="hidden lg:flex h-full">
            <TileInspector />
          </div>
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
        <BedCalculatorsModal />
        <CropCatalogModal />
        <BedGridPainterModal />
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
