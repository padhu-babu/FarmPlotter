import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import {
  CROP_CATALOG,
  CROP_CATEGORY_TREE,
  type CropCatalogItem,
  type CropCategoryId,
} from "../../data/cropCatalog";
import { CROP_ICON_CATALOG, getCropIconDataUri } from "../../utils/cropIcons";

type CatalogViewMode = "crops" | "core_icons";

export function CropCatalogModal() {
  const open = useFarmStore((s) => s.cropCatalogModalOpen);
  const setOpen = useFarmStore((s) => s.setCropCatalogModalOpen);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const tiles = useFarmStore((s) => s.farm.tiles);
  const updateTileStyle = useFarmStore((s) => s.updateTileStyle);

  const selectedTile = tiles.find((t) => t.id === selectedTileId) ?? null;

  const [viewMode, setViewMode] = useState<CatalogViewMode>("crops");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CropCategoryId | "all">("all");
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [expandedCat, setExpandedCat] = useState<CropCategoryId | null>("vegetables");
  const [applyTitleAndColor, setApplyTitleAndColor] = useState(true);

  const [pendingCrop, setPendingCrop] = useState<CropCatalogItem | null>(null);
  const [pendingCoreIconId, setPendingCoreIconId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPendingCrop(null);
    setPendingCoreIconId(selectedTile?.style.iconId ?? null);
  }, [open, selectedTile?.style.iconId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const filteredCrops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CROP_CATALOG.filter((item) => {
      if (!q) {
        if (activeSubcategory && item.subcategoryId !== activeSubcategory) {
          return false;
        }
        if (activeCategory !== "all" && item.categoryId !== activeCategory) {
          return false;
        }
        return true;
      }
      if (activeSubcategory && item.subcategoryId !== activeSubcategory) {
        return false;
      }
      if (activeCategory !== "all" && item.categoryId !== activeCategory) {
        return false;
      }
      return item.keywords.some((k) => k.includes(q));
    });
  }, [query, activeCategory, activeSubcategory]);

  const filteredCoreIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CROP_ICON_CATALOG;
    return CROP_ICON_CATALOG.filter(
      (entry) =>
        entry.label.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  if (!open) return null;

  const commitCropSelection = (crop: CropCatalogItem) => {
    if (!selectedTile) return;
    if (applyTitleAndColor) {
      updateTileStyle(selectedTile.id, {
        iconId: crop.iconId,
        label: crop.name,
        fillColor: crop.defaultFill,
        borderColor: crop.defaultBorder,
      });
    } else {
      updateTileStyle(selectedTile.id, { iconId: crop.iconId });
    }
    setOpen(false);
  };

  const commitCoreIconSelection = (iconId: string) => {
    if (!selectedTile) return;
    updateTileStyle(selectedTile.id, { iconId });
    setOpen(false);
  };

  const handleApply = () => {
    if (!selectedTile) return;
    if (viewMode === "crops" && pendingCrop) {
      commitCropSelection(pendingCrop);
      return;
    }
    if (viewMode === "core_icons" && pendingCoreIconId) {
      commitCoreIconSelection(pendingCoreIconId);
    }
  };

  const canApply =
    Boolean(selectedTile) &&
    ((viewMode === "crops" && Boolean(pendingCrop)) ||
      (viewMode === "core_icons" && Boolean(pendingCoreIconId)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop and Structure Catalog"
      className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/35 backdrop-blur-xs p-2.5 sm:p-4"
    >
      <div className="w-full max-w-[840px] h-[88dvh] max-h-[680px] min-w-0 bg-white border border-[#D1E7D8] rounded-2xl shadow-xl overflow-hidden flex flex-col">
        {/* Header & Search Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#D1E7D8] flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-[#14261C] whitespace-nowrap">
              Crop &amp; Structure Catalog
            </h2>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#ECF7F0] text-[#1F7A4C] border border-[#D1E7D8]">
              {CROP_CATALOG.length.toLocaleString()}
            </span>
          </div>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#4A6355] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 1,000+ crops, herbs, trees, varieties (e.g. okra, turmeric, bhindi)..."
              aria-label="Search crop catalog"
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg text-[#14261C] placeholder:text-[#4A6355]/75 focus:outline-none focus:bg-white focus:border-[#1F7A4C]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#4A6355] hover:text-[#14261C] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("crops")}
              className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                viewMode === "crops"
                  ? "bg-[#1F7A4C] text-white"
                  : "text-[#4A6355] hover:text-[#14261C]"
              }`}
            >
              All Crops
            </button>
            <button
              type="button"
              onClick={() => setViewMode("core_icons")}
              className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                viewMode === "core_icons"
                  ? "bg-[#1F7A4C] text-white"
                  : "text-[#4A6355] hover:text-[#14261C]"
              }`}
            >
              Icons ({CROP_ICON_CATALOG.length})
            </button>
          </div>

          <button
            type="button"
            aria-label="Close crop catalog"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content */}
        {viewMode === "crops" ? (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            {/* Mobile Horizontal Category Strip */}
            <div className="md:hidden px-3 py-2 border-b border-[#D1E7D8] bg-[#F7FAF8] flex items-center gap-1.5 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setActiveSubcategory(null);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  activeCategory === "all"
                    ? "bg-[#1F7A4C] text-white"
                    : "bg-white border border-[#D1E7D8] text-[#4A6355]"
                }`}
              >
                All ({CROP_CATALOG.length})
              </button>
              {CROP_CATEGORY_TREE.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setActiveSubcategory(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    activeCategory === cat.id
                      ? "bg-[#1F7A4C] text-white"
                      : "bg-white border border-[#D1E7D8] text-[#4A6355]"
                  }`}
                >
                  {cat.label} ({cat.count})
                </button>
              ))}
            </div>

            {/* Desktop Expandable Category -> Subcategory Rail */}
            <aside className="hidden md:flex md:w-56 shrink-0 border-r border-[#D1E7D8] bg-[#F7FAF8]/60 flex-col overflow-y-auto p-2.5 gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setActiveSubcategory(null);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  activeCategory === "all"
                    ? "bg-[#ECF7F0] text-[#1F7A4C]"
                    : "text-[#14261C] hover:bg-white"
                }`}
              >
                <span>All Categories</span>
                <span className="text-[11px] opacity-75">{CROP_CATALOG.length}</span>
              </button>

              {CROP_CATEGORY_TREE.map((cat) => {
                const isExpanded = expandedCat === cat.id || activeCategory === cat.id;
                const catSelected = activeCategory === cat.id && !activeSubcategory;
                return (
                  <div key={cat.id} className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setActiveSubcategory(null);
                        setExpandedCat(isExpanded && expandedCat === cat.id ? null : cat.id);
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                        catSelected
                          ? "bg-[#ECF7F0] text-[#1F7A4C]"
                          : "text-[#14261C] hover:bg-white"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#4A6355]" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#4A6355]" />
                        )}
                        <span className="truncate">{cat.label}</span>
                      </span>
                      <span className="text-[10px] text-[#4A6355] shrink-0">
                        {cat.count}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="pl-5 flex flex-col gap-0.5 pb-1">
                        {cat.subcategories.map((sub) => {
                          const subActive = activeSubcategory === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                setActiveCategory(cat.id);
                                setActiveSubcategory(sub.id);
                              }}
                              className={`w-full text-left px-2 py-1 rounded-md text-[11px] flex items-center justify-between cursor-pointer ${
                                subActive
                                  ? "bg-[#1F7A4C] text-white font-semibold"
                                  : "text-[#4A6355] hover:bg-white hover:text-[#14261C]"
                              }`}
                            >
                              <span className="truncate">{sub.label}</span>
                              <span className="text-[10px] opacity-80 shrink-0 ml-1">
                                {sub.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </aside>

            {/* Right Labeled Crop Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 bg-white">
              <div className="flex items-center justify-between mb-2.5 text-[11px] text-[#4A6355]">
                <span>
                  Showing <strong className="text-[#14261C]">{filteredCrops.length}</strong>{" "}
                  {filteredCrops.length === 1 ? "entry" : "entries"}
                  {query.trim() ? ` matching "${query.trim()}"` : ""}
                </span>
                <span className="hidden sm:inline text-[10px]">
                  Click to preview • Double-click to apply immediately
                </span>
              </div>

              {filteredCrops.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#4A6355]">
                  No crops matched &ldquo;{query}&rdquo;. Try another keyword or switch to All Categories.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {filteredCrops.map((crop) => {
                    const isPicked = pendingCrop?.id === crop.id;
                    return (
                      <button
                        key={crop.id}
                        type="button"
                        onClick={() => setPendingCrop(crop)}
                        onDoubleClick={() => commitCropSelection(crop)}
                        className={`relative flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isPicked
                            ? "bg-[#ECF7F0] border-2 border-[#1F7A4C] shadow-xs"
                            : "bg-white border-[#D1E7D8] hover:border-[#2E9E63] hover:bg-[#F7FAF8]/60"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#F7FAF8] border border-[#D1E7D8] flex items-center justify-center shrink-0">
                          <img
                            src={getCropIconDataUri(crop.iconId)}
                            alt={crop.name}
                            className="w-5 h-5"
                          />
                        </div>
                        <div className="min-w-0 flex-1 pr-3">
                          <div className="text-xs font-semibold text-[#14261C] truncate">
                            {crop.name}
                          </div>
                          <div className="text-[10px] text-[#4A6355] truncate">
                            {crop.familyTag}
                          </div>
                        </div>
                        {isPicked && (
                          <span className="w-4 h-4 rounded-full bg-[#1F7A4C] text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Core Distinct Icons View */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-white">
            <div className="text-[11px] text-[#4A6355] mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1F7A4C]" />
              <span>
                Distinct bundled OpenMoji icon shapes ({filteredCoreIcons.length}) — updates icon only without overwriting custom bed titles.
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {filteredCoreIcons.map((entry) => {
                const isPicked = pendingCoreIconId === entry.iconId;
                return (
                  <button
                    key={entry.iconId}
                    type="button"
                    onClick={() => setPendingCoreIconId(entry.iconId)}
                    onDoubleClick={() => commitCoreIconSelection(entry.iconId)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-left cursor-pointer transition-all ${
                      isPicked
                        ? "bg-[#ECF7F0] border-2 border-[#1F7A4C]"
                        : "bg-white border-[#D1E7D8] hover:border-[#2E9E63]"
                    }`}
                  >
                    <img
                      src={getCropIconDataUri(entry.iconId)}
                      alt={entry.label}
                      className="w-6 h-6 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14261C] truncate">
                        {entry.label}
                      </div>
                      <div className="text-[10px] text-[#4A6355] capitalize">
                        {entry.category}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#D1E7D8] bg-[#F7FAF8] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {viewMode === "crops" ? (
            <label className="flex items-center gap-2 text-xs text-[#14261C] cursor-pointer">
              <input
                type="checkbox"
                checked={applyTitleAndColor}
                onChange={(e) => setApplyTitleAndColor(e.target.checked)}
                className="accent-[#1F7A4C] w-4 h-4"
              />
              <span>Also update Bed Title &amp; botanical color when selecting a crop</span>
            </label>
          ) : (
            <span className="text-xs text-[#4A6355]">
              Selected icon keeps your existing bed title and color intact.
            </span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-[#4A6355] bg-white border border-[#D1E7D8] hover:bg-[#F7FAF8] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canApply}
              onClick={handleApply}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] disabled:opacity-45 disabled:pointer-events-none rounded-lg cursor-pointer"
            >
              {selectedTile ? "Apply to Selected Bed" : "Select a Bed First"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
