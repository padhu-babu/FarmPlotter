import {
  ArrowLeft,
  CheckCircle2,
  CloudOff,
  HelpCircle,
  Loader2,
  Plus,
  Printer,
  Redo2,
  Save,
  SlidersHorizontal,
  Sprout,
  Undo2,
} from "lucide-react";
import { useStore } from "zustand";
import { getEffectiveDefaultTile, useFarmStore } from "../../store/useFarmStore";
import { formatDimension } from "../../utils/geometry";
import type { LengthUnit, ViewFilter } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];
const FILTERS: { id: ViewFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active Only" },
  { id: "planned", label: "Planned Only" },
];

export function TopCommandBar() {
  const farm = useFarmStore((s) => s.farm);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const saveState = useFarmStore((s) => s.saveState);
  const justSaved = useFarmStore((s) => s.justSaved);
  const lastSavedAt = useFarmStore((s) => s.lastSavedAt);
  const setFarmName = useFarmStore((s) => s.setFarmName);
  const setDefaultUnit = useFarmStore((s) => s.setDefaultUnit);
  const setViewFilter = useFarmStore((s) => s.setViewFilter);
  const addNewTile = useFarmStore((s) => s.addNewTile);
  const setExportModalOpen = useFarmStore((s) => s.setExportModalOpen);
  const setDefaultTileModalOpen = useFarmStore((s) => s.setDefaultTileModalOpen);
  const setTourOpen = useFarmStore((s) => s.setTourOpen);
  const saveNow = useFarmStore((s) => s.saveNow);
  const undo = useFarmStore((s) => s.undo);
  const redo = useFarmStore((s) => s.redo);
  const goHome = useFarmStore((s) => s.goHome);

  const canUndo = useStore(useFarmStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useFarmStore.temporal, (s) => s.futureStates.length > 0);

  const defaultTile = getEffectiveDefaultTile(farm);

  return (
    <header
      data-tour="top-bar"
      className="print:hidden h-14 w-full bg-white border-b border-[#D1E7D8] px-4 flex items-center justify-between gap-2 z-30 shrink-0"
    >
      {/* Left: Back to Farmlands + Brand + Farm Name + Save Badge & Explicit Save */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => void goHome()}
          title="Back to All Farmlands"
          data-tour="back-farmlands"
          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#4A6355] hover:text-[#14261C] hover:bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Farmlands</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C]">
            <Sprout className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[#14261C] tracking-tight text-sm">
            FarmPlotter
          </span>
        </div>

        <span className="hidden sm:inline text-[#D1E7D8]">|</span>

        <input
          type="text"
          aria-label="Farm Name"
          value={farm.name}
          onChange={(e) => setFarmName(e.target.value)}
          className="text-sm font-medium text-[#14261C] bg-transparent border border-transparent hover:border-[#D1E7D8] focus:border-[#1F7A4C] focus:outline-none rounded-md px-2 py-1 w-36 sm:w-44 truncate"
        />

        <div className="inline-flex items-center gap-1 shrink-0" data-tour="save-controls">
          <button
            type="button"
            aria-label="Save farmland now"
            title="Save changes now"
            onClick={() => void saveNow()}
            disabled={saveState === "saving"}
            className="p-1.5 rounded-lg border border-[#D1E7D8] bg-white hover:bg-[#ECF7F0] hover:border-[#1F7A4C] text-[#1F7A4C] disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
          </button>

          <div
            title={
              lastSavedAt
                ? `Last saved at ${new Date(lastSavedAt).toLocaleTimeString()}`
                : undefined
            }
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-all ${
              saveState === "offline"
                ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                : justSaved
                  ? "bg-[#1F7A4C] text-white border-[#1F7A4C]"
                  : "bg-[#ECF7F0] text-[#1F7A4C] border-[#D1E7D8]"
            }`}
          >
            {saveState === "saving" && <Loader2 className="w-3 h-3 animate-spin" />}
            {saveState !== "saving" && saveState !== "offline" && (
              <CheckCircle2 className="w-3 h-3" />
            )}
            {saveState === "offline" && <CloudOff className="w-3 h-3" />}
            <span>
              {saveState === "saving"
                ? "Saving..."
                : saveState === "offline"
                  ? justSaved
                    ? "Saved Locally"
                    : "Local Only"
                  : justSaved
                    ? "Saved Now"
                    : "Saved"}
            </span>
          </div>
        </div>
      </div>

      {/* Center: View Filter & Global Units */}
      <div className="hidden lg:flex items-center gap-2.5">
        <div
          role="tablist"
          aria-label="Plot Status Filter"
          className="inline-flex bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5"
        >
          {FILTERS.map((f) => {
            const active = viewFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  active
                    ? "bg-[#ECF7F0] text-[#1F7A4C] shadow-xs"
                    : "text-[#4A6355] hover:text-[#14261C]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Global Display Unit"
          className="inline-flex bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5"
        >
          {UNITS.map((u) => {
            const active = farm.defaultUnit === u;
            return (
              <button
                key={u}
                type="button"
                onClick={() => setDefaultUnit(u)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  active
                    ? "bg-[#ECF7F0] text-[#1F7A4C]"
                    : "text-[#4A6355] hover:text-[#14261C]"
                }`}
              >
                {u}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Undo/Redo + Default Tile Settings + New Tile + Export/Print + Tour */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="inline-flex items-center border border-[#D1E7D8] rounded-lg bg-white overflow-hidden">
          <button
            type="button"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
            className="p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-[#D1E7D8]" />
          <button
            type="button"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
            className="p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          data-tour="tile-defaults"
          title={`Default Tile Settings (${formatDimension(defaultTile.width_m, defaultTile.displayUnit)} × ${formatDimension(defaultTile.height_m, defaultTile.displayUnit)})`}
          onClick={() => setDefaultTileModalOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4A6355] bg-[#F7FAF8] border border-[#D1E7D8] hover:border-[#1F7A4C] hover:text-[#14261C] rounded-lg transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1F7A4C]" />
          <span className="hidden xl:inline">
            {formatDimension(defaultTile.width_m, defaultTile.displayUnit)}×
            {formatDimension(defaultTile.height_m, defaultTile.displayUnit)}
          </span>
        </button>

        <button
          type="button"
          data-tour="new-tile"
          onClick={addNewTile}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1F7A4C] bg-white border border-[#1F7A4C] hover:bg-[#ECF7F0] rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Tile
        </button>

        <button
          type="button"
          data-tour="export-btn"
          onClick={() => setExportModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-lg transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export / Print</span>
        </button>

        <button
          type="button"
          data-tour="tour-trigger"
          aria-label="Open feature tour"
          title="Feature Guide & Tour"
          onClick={() => setTourOpen(true)}
          className="p-2 rounded-lg border border-[#D1E7D8] bg-white text-[#4A6355] hover:text-[#1F7A4C] hover:bg-[#ECF7F0] cursor-pointer transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
