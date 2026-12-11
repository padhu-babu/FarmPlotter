import { useMemo, useState } from "react";
import { HexColorPicker } from "react-colorful";
import { Search, Sparkles } from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import {
  CROP_ICON_CATALOG,
  getCropIconDataUri,
  type CropIconEntry,
} from "../../utils/cropIcons";

const CATEGORIES: { id: "all" | CropIconEntry["category"]; label: string }[] = [
  { id: "all", label: "All" },
  { id: "vegetable", label: "Vegetables" },
  { id: "fruit", label: "Fruits" },
  { id: "herb", label: "Herbs" },
  { id: "structure", label: "Structures" },
];

const BOTANICAL_SWATCHES = [
  { name: "Leaf Green", border: "#1F7A4C", fill: "#ECF7F0" },
  { name: "Fresh Mint", border: "#2E9E63", fill: "#EBF9F1" },
  { name: "Tomato Red", border: "#E5534B", fill: "#FEECEB" },
  { name: "Carrot Orange", border: "#ED8936", fill: "#FFF3E8" },
  { name: "Corn Gold", border: "#D69E2E", fill: "#FEF8E6" },
  { name: "Eggplant", border: "#805AD5", fill: "#F3EEFC" },
  { name: "Blueberry", border: "#3B82F6", fill: "#EFF6FF" },
  { name: "Soil Umber", border: "#8D6E63", fill: "#F5F0EE" },
  { name: "Rose Berry", border: "#E11D48", fill: "#FFF1F2" },
  { name: "Sage Slate", border: "#4A6355", fill: "#F1F5F3" },
];

export function CropStudioSidebar() {
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const tiles = useFarmStore((s) => s.farm.tiles);
  const crops = useFarmStore((s) => s.crops);
  const updateTileStyle = useFarmStore((s) => s.updateTileStyle);
  const applyCropPresetToTile = useFarmStore((s) => s.applyCropPresetToTile);

  const selectedTile = tiles.find((t) => t.id === selectedTileId) ?? null;

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CropIconEntry["category"]>("all");
  const [colorTarget, setColorTarget] = useState<"border" | "fill">("border");

  const filteredIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CROP_ICON_CATALOG.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const activeColor = selectedTile
    ? colorTarget === "border"
      ? selectedTile.style.borderColor
      : selectedTile.style.fillColor
    : "#1F7A4C";

  return (
    <aside className="print:hidden w-[280px] shrink-0 bg-[#F7FAF8] border-r border-[#D1E7D8] h-[calc(100vh-56px)] overflow-y-auto p-3.5 flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-[#14261C]">
          Crop &amp; Style Studio
        </h2>
        <p className="text-xs text-[#4A6355] mt-0.5">
          {selectedTile
            ? `Styling "${selectedTile.style.label}"`
            : "Select a plot tile on the canvas"}
        </p>
      </div>

      {/* Quick Crop Presets (applies spacing + icon + color) */}
      {selectedTile && crops.length > 0 && (
        <div className="bg-white border border-[#D1E7D8] rounded-xl p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-2">
            <Sparkles className="w-3 h-3 text-[#1F7A4C]" />
            Quick Crop Presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {crops.slice(0, 8).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyCropPresetToTile(selectedTile.id, preset)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                  selectedTile.cropPresetId === preset.id
                    ? "bg-[#ECF7F0] border-[#1F7A4C] text-[#1F7A4C] font-medium"
                    : "bg-[#F7FAF8] border-[#D1E7D8] text-[#14261C] hover:border-[#2E9E63]"
                }`}
              >
                <img
                  src={getCropIconDataUri(preset.iconId)}
                  alt=""
                  className="w-3.5 h-3.5"
                />
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Icon Tray */}
      <section className="flex flex-col gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#4A6355] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tomato, mango, basil..."
            aria-label="Search crop icons"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] placeholder:text-[#4A6355]/70 focus:outline-none focus:border-[#1F7A4C]"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2 py-0.5 text-[11px] rounded-md font-medium cursor-pointer ${
                category === cat.id
                  ? "bg-[#ECF7F0] text-[#1F7A4C] border border-[#1F7A4C]/30"
                  : "text-[#4A6355] hover:bg-white"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
          {filteredIcons.map((item) => {
            const isSelected = selectedTile?.style.iconId === item.iconId;
            return (
              <button
                key={item.iconId}
                type="button"
                disabled={!selectedTile}
                title={item.label}
                onClick={() =>
                  selectedTile &&
                  updateTileStyle(selectedTile.id, { iconId: item.iconId })
                }
                className={`h-11 rounded-lg border flex flex-col items-center justify-center p-1 transition-all cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? "bg-[#ECF7F0] border-2 border-[#1F7A4C]"
                    : "bg-white border-[#D1E7D8] hover:border-[#2E9E63]"
                }`}
              >
                <img
                  src={getCropIconDataUri(item.iconId)}
                  alt={item.label}
                  className="w-6 h-6"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Color Picker */}
      <section className="flex flex-col gap-2 pt-2 border-t border-[#D1E7D8]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14261C]">Color Picker</span>
          <div className="inline-flex bg-white border border-[#D1E7D8] rounded-md p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setColorTarget("border")}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                colorTarget === "border"
                  ? "bg-[#ECF7F0] text-[#1F7A4C] font-semibold"
                  : "text-[#4A6355]"
              }`}
            >
              Border
            </button>
            <button
              type="button"
              onClick={() => setColorTarget("fill")}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                colorTarget === "fill"
                  ? "bg-[#ECF7F0] text-[#1F7A4C] font-semibold"
                  : "text-[#4A6355]"
              }`}
            >
              Fill
            </button>
          </div>
        </div>

        <div className={!selectedTile ? "opacity-50 pointer-events-none" : ""}>
          <HexColorPicker
            color={activeColor}
            onChange={(hex) => {
              if (!selectedTile) return;
              updateTileStyle(
                selectedTile.id,
                colorTarget === "border" ? { borderColor: hex } : { fillColor: hex }
              );
            }}
            style={{ width: "100%", height: "130px" }}
          />
        </div>

        <div className="flex items-center gap-2">
          <span
            className="w-6 h-6 rounded-md border border-[#D1E7D8] shrink-0"
            style={{ backgroundColor: activeColor }}
          />
          <input
            type="text"
            aria-label="Hex color code"
            disabled={!selectedTile}
            value={activeColor}
            onChange={(e) => {
              const val = e.target.value;
              if (selectedTile && /^#[0-9A-Fa-f]{6}$/.test(val)) {
                updateTileStyle(
                  selectedTile.id,
                  colorTarget === "border" ? { borderColor: val } : { fillColor: val }
                );
              }
            }}
            className="w-full px-2.5 py-1 text-xs font-mono bg-white border border-[#D1E7D8] rounded-md text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
          />
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {BOTANICAL_SWATCHES.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              disabled={!selectedTile}
              title={swatch.name}
              onClick={() =>
                selectedTile &&
                updateTileStyle(selectedTile.id, {
                  borderColor: swatch.border,
                  fillColor: swatch.fill,
                })
              }
              className="h-6 rounded-md border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: swatch.fill,
                borderColor: swatch.border,
                borderWidth: "2px",
              }}
            />
          ))}
        </div>
      </section>

      {/* Label Maker */}
      <section className="flex flex-col gap-2.5 pt-2 border-t border-[#D1E7D8]">
        <span className="text-xs font-semibold text-[#14261C]">Label Maker</span>

        <div>
          <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
            Title
          </label>
          <input
            type="text"
            disabled={!selectedTile}
            value={selectedTile?.style.label ?? ""}
            onChange={(e) =>
              selectedTile &&
              updateTileStyle(selectedTile.id, { label: e.target.value })
            }
            placeholder="e.g., Roma Tomatoes"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C] disabled:opacity-50"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
            Variety / Subtitle
          </label>
          <input
            type="text"
            disabled={!selectedTile}
            value={selectedTile?.style.variety ?? ""}
            onChange={(e) =>
              selectedTile &&
              updateTileStyle(selectedTile.id, { variety: e.target.value })
            }
            placeholder="e.g., Heirloom Determinate"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C] disabled:opacity-50"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#4A6355]">Font Size</span>
          <div className="inline-flex bg-white border border-[#D1E7D8] rounded-md p-0.5">
            {(["sm", "md", "lg"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                disabled={!selectedTile}
                onClick={() =>
                  selectedTile &&
                  updateTileStyle(selectedTile.id, { labelFontSize: sz })
                }
                className={`px-2 py-0.5 text-[11px] font-semibold uppercase rounded cursor-pointer disabled:opacity-50 ${
                  selectedTile?.style.labelFontSize === sz
                    ? "bg-[#1F7A4C] text-white"
                    : "text-[#4A6355]"
                }`}
              >
                {sz === "sm" ? "S" : sz === "md" ? "M" : "L"}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
          <span>Show Cell Icons</span>
          <input
            type="checkbox"
            disabled={!selectedTile}
            checked={selectedTile?.style.showCellIcons ?? true}
            onChange={(e) =>
              selectedTile &&
              updateTileStyle(selectedTile.id, { showCellIcons: e.target.checked })
            }
            className="accent-[#1F7A4C] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
          <span>Show Dimensions</span>
          <input
            type="checkbox"
            disabled={!selectedTile}
            checked={selectedTile?.style.showDimensions ?? true}
            onChange={(e) =>
              selectedTile &&
              updateTileStyle(selectedTile.id, { showDimensions: e.target.checked })
            }
            className="accent-[#1F7A4C] w-4 h-4"
          />
        </label>
      </section>
    </aside>
  );
}
