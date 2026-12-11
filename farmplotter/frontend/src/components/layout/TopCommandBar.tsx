import {
  CheckCircle2,
  CloudOff,
  Loader2,
  Plus,
  Printer,
  Redo2,
  Sprout,
  Undo2,
} from "lucide-react";
import { useStore } from "zustand";
import { useFarmStore } from "../../store/useFarmStore";
import type { LengthUnit, ViewFilter } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];
const FILTERS: { id: ViewFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active Only" },
  { id: "planned", label: "Planned Only" },
];

export function TopCommandBar() {
  const farmName = useFarmStore((s) => s.farm.name);
  const defaultUnit = useFarmStore((s) => s.farm.defaultUnit);
  const viewFilter = useFarmStore((s) => s.viewFilter);
  const saveState = useFarmStore((s) => s.saveState);
  const setFarmName = useFarmStore((s) => s.setFarmName);
  const setDefaultUnit = useFarmStore((s) => s.setDefaultUnit);
  const setViewFilter = useFarmStore((s) => s.setViewFilter);
  const addNewTile = useFarmStore((s) => s.addNewTile);
  const setExportModalOpen = useFarmStore((s) => s.setExportModalOpen);

  const canUndo = useStore(useFarmStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useFarmStore.temporal, (s) => s.futureStates.length > 0);

  return (
    <header className="print:hidden h-14 w-full bg-white border-b border-[#D1E7D8] px-4 flex items-center justify-between gap-3 z-30 shrink-0">
      {/* Left: Brand + Farm Name + Save Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C]">
            <Sprout className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[#14261C] tracking-tight text-base">
            FarmPlotter
          </span>
        </div>

        <span className="text-[#D1E7D8]">|</span>

        <input
          type="text"
          aria-label="Farm Name"
          value={farmName}
          onChange={(e) => setFarmName(e.target.value)}
          className="text-sm font-medium text-[#14261C] bg-transparent border border-transparent hover:border-[#D1E7D8] focus:border-[#1F7A4C] focus:outline-none rounded-md px-2 py-1 w-44 truncate"
        />

        <div
          className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
            saveState === "offline"
              ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
              : "bg-[#ECF7F0] text-[#1F7A4C] border-[#D1E7D8]"
          }`}
        >
          {saveState === "saving" && <Loader2 className="w-3 h-3 animate-spin" />}
          {saveState === "saved" && <CheckCircle2 className="w-3 h-3" />}
          {saveState === "offline" && <CloudOff className="w-3 h-3" />}
          <span>
            {saveState === "saving"
              ? "Saving..."
              : saveState === "offline"
                ? "Local Only"
                : "Saved"}
          </span>
        </div>
      </div>

      {/* Center: View Filter & Global Units */}
      <div className="hidden lg:flex items-center gap-3">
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
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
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
            const active = defaultUnit === u;
            return (
              <button
                key={u}
                type="button"
                onClick={() => setDefaultUnit(u)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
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

      {/* Right: Undo/Redo + New Tile + Export/Print */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="inline-flex items-center border border-[#D1E7D8] rounded-lg bg-white overflow-hidden">
          <button
            type="button"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={() => useFarmStore.temporal.getState().undo()}
            className="p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-[#D1E7D8]" />
          <button
            type="button"
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onClick={() => useFarmStore.temporal.getState().redo()}
            className="p-2 text-[#14261C] hover:bg-[#F7FAF8] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={addNewTile}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1F7A4C] bg-white border border-[#1F7A4C] hover:bg-[#ECF7F0] rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Tile
        </button>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-lg transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Export / Print
        </button>
      </div>
    </header>
  );
}
