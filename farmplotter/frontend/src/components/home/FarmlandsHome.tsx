import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Cloud,
  Copy,
  HardDrive,
  HelpCircle,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Server,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import type { LengthUnit } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];

export function FarmlandsHome() {
  const farmsList = useFarmStore((s) => s.farmsList);
  const farmsLoading = useFarmStore((s) => s.farmsLoading);
  const storageBackend = useFarmStore((s) => s.storageBackend);
  const loadFarmsList = useFarmStore((s) => s.loadFarmsList);
  const openFarm = useFarmStore((s) => s.openFarm);
  const createFarm = useFarmStore((s) => s.createFarm);
  const duplicateFarmById = useFarmStore((s) => s.duplicateFarmById);
  const deleteFarmById = useFarmStore((s) => s.deleteFarmById);
  const setTourOpen = useFarmStore((s) => s.setTourOpen);

  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState<LengthUnit>("ft");
  const [withStarterBeds, setWithStarterBeds] = useState(true);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [wakingHint, setWakingHint] = useState(false);

  useEffect(() => {
    if (storageBackend !== "checking") {
      setWakingHint(false);
      return;
    }
    const timer = setTimeout(() => setWakingHint(true), 3000);
    return () => clearTimeout(timer);
  }, [storageBackend]);

  const filteredFarms = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...farmsList].sort((a, b) =>
      (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")
    );
    if (!q) return sorted;
    return sorted.filter((f) => f.name.toLowerCase().includes(q));
  }, [farmsList, query]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await createFarm({
        name: newName.trim() || "New Farmland",
        defaultUnit: newUnit,
        withStarterBeds,
      });
      setCreateOpen(false);
      setNewName("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F7FAF8] text-[#14261C] flex flex-col">
      {/* Header */}
      <header className="min-h-16 bg-white border-b border-[#D1E7D8] px-4 sm:px-6 py-2.5 sm:py-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C] shrink-0">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#14261C] leading-tight">
              FarmPlotter
            </h1>
            <p className="hidden sm:block text-xs text-[#4A6355]">
              Farmland Layouts &amp; Planting Blueprints
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {storageBackend === "checking" ? (
            <span
              data-testid="storage-badge"
              title="Showing local cache while waking cloud sync in background"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-full border bg-[#ECF7F0]/70 text-[#1F7A4C] border-[#D1E7D8]"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden xs:inline">
                {wakingHint ? "Waking Cloud..." : "Syncing..."}
              </span>
            </span>
          ) : storageBackend === "browser" ? (
            <button
              type="button"
              data-testid="storage-badge"
              onClick={() => void loadFarmsList()}
              title="Backend unreachable — storing in browser localStorage. Click to retry service connection."
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-full border bg-[#FEF3C7] text-[#B45309] border-[#FDE68A] hover:bg-[#FDE68A]/50 cursor-pointer transition-colors"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Local Storage</span>
              <RefreshCw className="w-3 h-3 opacity-75" />
            </button>
          ) : storageBackend === "mongodb" ? (
            <span
              data-testid="storage-badge"
              title="Connected to cloud database service (MongoDB)"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-full border bg-[#ECF7F0] text-[#1F7A4C] border-[#D1E7D8]"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Cloud Service</span>
            </span>
          ) : (
            <span
              data-testid="storage-badge"
              title="Connected to FarmPlotter backend API service"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-full border bg-[#ECF7F0] text-[#1F7A4C] border-[#D1E7D8]"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Backend Service</span>
            </span>
          )}

          <button
            type="button"
            data-tour="home-tour-trigger"
            aria-label="Open feature tour"
            title="Feature Guide & Tour"
            onClick={() => setTourOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-[#4A6355] hover:text-[#1F7A4C] bg-white hover:bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl cursor-pointer transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Tour</span>
          </button>

          <button
            type="button"
            data-tour="home-create-btn"
            onClick={() => {
              setNewName("");
              setNewUnit("ft");
              setWithStarterBeds(true);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-xl cursor-pointer transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Farmland</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#14261C]">Your Farmlands</h2>
            <p className="text-xs text-[#4A6355] mt-0.5">
              Select a farmland project to edit its beds and planting layout, or
              create a new farmland.
            </p>
          </div>

          {farmsList.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#4A6355] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search farmlands..."
                aria-label="Search farmlands"
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#D1E7D8] rounded-xl text-[#14261C] placeholder:text-[#4A6355]/70 focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>
          )}
        </div>

        {wakingHint && storageBackend === "checking" && (
          <div className="bg-[#ECF7F0] border border-[#D1E7D8] text-[#1F7A4C] text-xs rounded-xl px-4 py-2 flex items-center justify-between gap-2">
            <span>
              Loaded instantly from local cache — waking cloud database in the background (~30s on free tier). You can open or edit beds now.
            </span>
          </div>
        )}

        {farmsLoading ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-40 rounded-2xl bg-white border border-[#D1E7D8] animate-pulse p-5"
                />
              ))}
            </div>
          </div>
        ) : filteredFarms.length === 0 ? (
          <div
            data-tour="home-farms-grid"
            className="bg-white border border-dashed border-[#D1E7D8] rounded-2xl p-10 text-center flex flex-col items-center gap-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#ECF7F0] text-[#1F7A4C] flex items-center justify-center">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#14261C]">
                {farmsList.length === 0
                  ? "No farmlands created yet"
                  : "No matching farmlands"}
              </h3>
              <p className="text-xs text-[#4A6355] mt-1">
                {farmsList.length === 0
                  ? "Create your first farmland project to start plotting beds, crop icons, and printable blueprints."
                  : "Try a different search term or create a new farmland."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Farmland
            </button>
          </div>
        ) : (
          <div
            data-tour="home-farms-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filteredFarms.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className="group bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void openFarm(item.id)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <h3 className="text-base font-bold text-[#14261C] group-hover:text-[#1F7A4C] transition-colors line-clamp-1">
                          {item.name}
                        </h3>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Duplicate farmland"
                          aria-label={`Duplicate ${item.name}`}
                          onClick={() => void duplicateFarmById(item.id)}
                          className="p-1.5 rounded-lg text-[#4A6355] hover:text-[#1F7A4C] hover:bg-[#ECF7F0] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete farmland"
                          aria-label={`Delete ${item.name}`}
                          onClick={() =>
                            setConfirmDeleteId(isConfirming ? null : item.id)
                          }
                          className="p-1.5 rounded-lg text-[#4A6355] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#4A6355]">
                      <span className="inline-flex items-center gap-1 bg-[#ECF7F0] text-[#1F7A4C] font-semibold px-2.5 py-0.5 rounded-full">
                        <LayoutGrid className="w-3 h-3" />
                        {item.tileCount} bed{item.tileCount === 1 ? "" : "s"}
                      </span>
                      {item.updatedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#FEE2E2]">
                      <span className="text-[11px] font-medium text-[#DC2626]">
                        Delete this farmland?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 text-[11px] font-medium text-[#4A6355] bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            void deleteFarmById(item.id);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void openFarm(item.id)}
                      className="w-full inline-flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-[#1F7A4C] bg-[#ECF7F0] hover:bg-[#1F7A4C] hover:text-white rounded-xl transition-colors cursor-pointer"
                    >
                      <span>Open Farmland</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create New Farmland Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/35 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-[420px] max-h-[92dvh] overflow-y-auto bg-white border border-[#D1E7D8] rounded-2xl shadow-xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D1E7D8]">
              <h2 className="text-sm font-semibold text-[#14261C]">
                Create New Farmland
              </h2>
              <button
                type="button"
                aria-label="Close create farmland dialog"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-[#14261C] mb-1">
                  Farmland Name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., South Orchard Plot"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#D1E7D8] rounded-xl text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261C] mb-1">
                  Default Measurement Unit
                </label>
                <div className="grid grid-cols-4 bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-0.5">
                  {UNITS.map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setNewUnit(unit)}
                      className={`py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                        newUnit === unit
                          ? "bg-[#1F7A4C] text-white"
                          : "text-[#4A6355] hover:text-[#14261C]"
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#14261C] bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={withStarterBeds}
                  onChange={(e) => setWithStarterBeds(e.target.checked)}
                  className="accent-[#1F7A4C] w-4 h-4"
                />
                <span>Start with 3 sample crop beds (Tomatoes, Basil, Lettuce)</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#4A6355] hover:bg-[#F7FAF8] rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-xl cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {creating ? "Creating..." : "Create & Open"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
