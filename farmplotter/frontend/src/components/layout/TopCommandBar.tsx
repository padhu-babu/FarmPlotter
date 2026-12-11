import {
  ArrowLeft,
  Calculator,
  CloudOff,
  HelpCircle,
  Loader2,
  Lock,
  Plus,
  Printer,
  Redo2,
  Save,
  Settings,
  ShieldCheck,
  Sprout,
  Undo2,
} from "lucide-react";
import { useStore } from "zustand";
import { getEffectiveDefaultTile, useFarmStore } from "../../store/useFarmStore";
import { formatDimension } from "../../utils/geometry";
import type { ViewFilter } from "../../types/farm";

const FILTERS: { id: ViewFilter; label: string; shortLabel: string }[] = [
  { id: "all", label: "All", shortLabel: "All" },
  { id: "active", label: "Active Only", shortLabel: "Active" },
  { id: "planned", label: "Planned Only", shortLabel: "Planned" },
];

export function TopCommandBar() {
  const farm = useFarmStore((s) => s.farm);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const saveState = useFarmStore((s) => s.saveState);
  const justSaved = useFarmStore((s) => s.justSaved);
  const lastSavedAt = useFarmStore((s) => s.lastSavedAt);
  const setFarmName = useFarmStore((s) => s.setFarmName);
  const setViewFilter = useFarmStore((s) => s.setViewFilter);
  const addNewTile = useFarmStore((s) => s.addNewTile);
  const setExportModalOpen = useFarmStore((s) => s.setExportModalOpen);
  const setDefaultTileModalOpen = useFarmStore((s) => s.setDefaultTileModalOpen);
  const setCalculatorsModalOpen = useFarmStore((s) => s.setCalculatorsModalOpen);
  const fieldMode = useFarmStore((s) => s.fieldMode);
  const setFieldMode = useFarmStore((s) => s.setFieldMode);
  const setTourOpen = useFarmStore((s) => s.setTourOpen);
  const saveNow = useFarmStore((s) => s.saveNow);
  const undo = useFarmStore((s) => s.undo);
  const redo = useFarmStore((s) => s.redo);
  const goHome = useFarmStore((s) => s.goHome);

  const canUndo = useStore(useFarmStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useFarmStore.temporal, (s) => s.futureStates.length > 0);

  const defaultTile = getEffectiveDefaultTile(farm);

  const renderFilterTabs = (compact = false) => (
    <div
      role="tablist"
      aria-label="Plot Status Filter"
      className="inline-flex bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5 shrink-0"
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
            className={`px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer whitespace-nowrap ${
              active
                ? "bg-white text-[#14261C] font-semibold shadow-xs"
                : "text-[#4A6355] font-medium hover:text-[#14261C]"
            }`}
          >
            {compact ? f.shortLabel : f.label}
          </button>
        );
      })}
    </div>
  );

  const renderActionButtons = (mobileRow = false) => (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="inline-flex items-center border border-[#D1E7D8] rounded-lg bg-white overflow-hidden">
        <button
          type="button"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={!canUndo}
          onClick={undo}
          className="p-1.5 lg:p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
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
          className="p-1.5 lg:p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        data-tour="tile-defaults"
        aria-label="Plot and default bed settings"
        title={`Plot & Default Bed Settings (${farm.defaultUnit} • ${formatDimension(defaultTile.width_m, defaultTile.displayUnit)} × ${formatDimension(defaultTile.height_m, defaultTile.displayUnit)})`}
        onClick={() => setDefaultTileModalOpen(true)}
        className="p-1.5 lg:p-2 text-[#4A6355] bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] hover:bg-[#F6F9F7] hover:text-[#14261C] rounded-lg transition-colors cursor-pointer"
      >
        <Settings className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => setCalculatorsModalOpen(true)}
        title="Soil, Mulch & Drip Irrigation Calculators"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#14261C] bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] hover:bg-[#F6F9F7] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        <Calculator className="w-3.5 h-3.5 text-[#1F7A4C]" />
        <span className={mobileRow ? "inline" : "hidden xl:inline"}>
          {mobileRow ? "Calc" : "Calculators"}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={fieldMode}
        onClick={() => setFieldMode(!fieldMode)}
        title="Glove-Friendly Field Mode: locks canvas dragging & shows large touch controls"
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
          fieldMode
            ? "bg-[#B45309] text-white border-[#B45309] shadow-xs"
            : "bg-white text-[#4A6355] border-[#D1E7D8] hover:border-[#1F7A4C] hover:text-[#14261C]"
        }`}
      >
        {fieldMode ? (
          <Lock className="w-3.5 h-3.5" />
        ) : (
          <ShieldCheck className="w-3.5 h-3.5 text-[#1F7A4C]" />
        )}
        <span>{fieldMode ? (mobileRow ? "Locked" : "Field Locked") : mobileRow ? "Field" : "Field Mode"}</span>
      </button>

      <button
        type="button"
        data-tour="new-tile"
        onClick={addNewTile}
        disabled={fieldMode}
        className="inline-flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-xs font-semibold text-[#1F7A4C] bg-white border border-[#1F7A4C] hover:bg-[#ECF7F0] disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>New Bed</span>
      </button>

      <button
        type="button"
        data-tour="export-btn"
        onClick={() => setExportModalOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Export</span>
      </button>
    </div>
  );

  return (
    <header
      data-tour="top-bar"
      className="print:hidden w-full max-w-full min-w-0 overflow-hidden bg-white border-b border-[#D1E7D8] z-30 shrink-0"
    >
      {/* Primary Row */}
      <div className="h-13 lg:h-14 w-full min-w-0 px-2.5 sm:px-3 lg:px-4 flex items-center justify-between gap-2">
        {/* Left: Back to Farmlands Breadcrumb + Farm Name + Clickable Save Status Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 lg:flex-initial">
          <button
            type="button"
            onClick={() => void goHome()}
            title="Back to All Farmlands"
            data-tour="back-farmlands"
            className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 text-xs font-medium text-[#4A6355] hover:text-[#14261C] hover:bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="w-5 h-5 rounded-md bg-[#ECF7F0] flex items-center justify-center text-[#1F7A4C]">
              <Sprout className="w-3.5 h-3.5" />
            </span>
            <span className="hidden xl:inline">Farmlands</span>
          </button>

          <span className="hidden sm:inline text-[#D1E7D8]">/</span>

          <input
            type="text"
            size={1}
            aria-label="Farm Name"
            value={farm.name}
            onChange={(e) => setFarmName(e.target.value)}
            className="text-sm font-semibold text-[#14261C] bg-transparent border border-transparent hover:border-[#D1E7D8] focus:border-[#1F7A4C] focus:outline-none rounded-md px-1.5 sm:px-2 py-1 w-0 min-w-0 flex-1 sm:flex-initial sm:w-44 lg:w-52 truncate"
          />

          <button
            type="button"
            data-tour="save-controls"
            onClick={() => void saveNow()}
            disabled={saveState === "saving"}
            title={
              lastSavedAt
                ? `Last saved at ${new Date(lastSavedAt).toLocaleTimeString()} — click to save now`
                : "Click to save changes now"
            }
            className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 shrink-0 ${
              saveState === "offline"
                ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A] hover:bg-[#FDE68A]/60"
                : justSaved
                  ? "bg-[#1F7A4C] text-white border-[#1F7A4C]"
                  : "bg-[#F6F9F7] text-[#14261C] border-[#D1E7D8] hover:border-[#1F7A4C] hover:bg-[#ECF7F0]"
            }`}
          >
            {saveState === "saving" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1F7A4C]" />
            ) : saveState === "offline" ? (
              <CloudOff className="w-3.5 h-3.5" />
            ) : (
              <Save
                className={`w-3.5 h-3.5 ${
                  justSaved ? "text-white" : "text-[#1F7A4C]"
                }`}
              />
            )}
            <span className="whitespace-nowrap">
              {saveState === "saving"
                ? "Saving..."
                : saveState === "offline"
                  ? justSaved
                    ? "Saved Locally"
                    : "Save Local"
                  : justSaved
                    ? "Saved Now"
                    : "Saved"}
            </span>
          </button>
        </div>

        {/* Center (Desktop lg+): View Filter */}
        <div className="hidden lg:flex items-center">
          {renderFilterTabs(false)}
        </div>

        {/* Right (Desktop lg+): Actions + Tour, or Tour button on mobile */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:flex">{renderActionButtons(false)}</div>

          <button
            type="button"
            data-tour="tour-trigger"
            aria-label="Open feature tour"
            title="Feature Guide & Tour"
            onClick={() => setTourOpen(true)}
            className="p-1.5 lg:p-2 rounded-lg border border-[#D1E7D8] bg-white text-[#4A6355] hover:text-[#1F7A4C] hover:bg-[#ECF7F0] cursor-pointer transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Secondary Scrollable Quick-Action Row on Mobile / Tablet (< lg) */}
      <div className="lg:hidden w-full max-w-full min-w-0 flex items-center gap-2 px-2.5 sm:px-3 py-1.5 border-t border-[#D1E7D8]/70 bg-[#F7FAF8]/70 overflow-x-auto">
        {renderActionButtons(true)}
        <span className="w-px h-4 bg-[#D1E7D8] shrink-0" />
        {renderFilterTabs(true)}
      </div>
    </header>
  );
}
