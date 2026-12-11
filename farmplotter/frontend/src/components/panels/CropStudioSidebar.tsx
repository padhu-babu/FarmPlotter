import { useState } from "react";
import { HexColorPicker } from "react-colorful";
import { ChevronDown, ChevronUp, Palette } from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import { CROP_CATALOG, findCatalogLabelForTile } from "../../data/cropCatalog";
import { getCropIconDataUri } from "../../utils/cropIcons";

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

export function CropStudioSidebar({ mobileDrawer = false }: { mobileDrawer?: boolean } = {}) {
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const tiles = useFarmStore((s) => s.farm.tiles);
  const updateTileStyle = useFarmStore((s) => s.updateTileStyle);
  const recentIconIds = useFarmStore((s) => s.recentIconIds);
  const setCropCatalogModalOpen = useFarmStore((s) => s.setCropCatalogModalOpen);

  const selectedTile = tiles.find((t) => t.id === selectedTileId) ?? null;

  const [colorTarget, setColorTarget] = useState<"border" | "fill">("border");
  const [customColorOpen, setCustomColorOpen] = useState(false);

  const activeColor = selectedTile
    ? colorTarget === "border"
      ? selectedTile.style.borderColor
      : selectedTile.style.fillColor
    : "#1F7A4C";

  const activeCropLabel = findCatalogLabelForTile(
    selectedTile?.style.iconId,
    selectedTile?.style.label
  );

  return (
    <aside
      data-tour={mobileDrawer ? undefined : "crop-studio"}
      className={
        mobileDrawer
          ? "w-full bg-white p-3.5 flex flex-col gap-3.5"
          : "print:hidden w-[280px] shrink-0 bg-white border-r border-[#E2ECE6] h-full overflow-y-auto p-3.5 flex flex-col gap-3.5"
      }
    >
      {!mobileDrawer && (
        <div>
          <h2 className="text-sm font-semibold text-[#14261C]">
            Crop &amp; Style
          </h2>
          <p className="text-xs text-[#4A6355] mt-0.5">
            {selectedTile
              ? `Styling "${selectedTile.style.label}"`
              : "Select a plot tile on the canvas"}
          </p>
        </div>
      )}

      {/* Crop & Icon Picker (Option A: Compact Card + Recents + Catalog Modal) */}
      <section className="flex flex-col gap-2 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14261C]">Crop &amp; Icon</span>
          <span className="text-[10px] font-medium text-[#4A6355]">
            {CROP_CATALOG.length.toLocaleString()} crops
          </span>
        </div>

        <button
          type="button"
          disabled={!selectedTile}
          onClick={() => setCropCatalogModalOpen(true)}
          aria-label="Browse Crop and Structure Catalog"
          className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center shrink-0">
              <img
                src={getCropIconDataUri(selectedTile?.style.iconId)}
                alt={activeCropLabel}
                className="w-5 h-5"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#14261C] truncate">
                {activeCropLabel}
              </div>
              <div className="text-[10px] text-[#1F7A4C] font-medium">
                Browse {CROP_CATALOG.length.toLocaleString()} crops &amp; structures
              </div>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-[#4A6355] shrink-0" />
        </button>

        <div>
          <span className="block text-[10px] font-medium text-[#4A6355] mb-1">
            Recent Icons
          </span>
          <div className="grid grid-cols-6 gap-1.5">
            {recentIconIds.map((iconId) => {
              const isSelected = selectedTile?.style.iconId === iconId;
              return (
                <button
                  key={iconId}
                  type="button"
                  disabled={!selectedTile}
                  title={findCatalogLabelForTile(iconId)}
                  onClick={() =>
                    selectedTile &&
                    updateTileStyle(selectedTile.id, { iconId })
                  }
                  className={`h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer disabled:opacity-45 ${
                    isSelected
                      ? "bg-[#ECF7F0] border-2 border-[#1F7A4C]"
                      : "bg-white border-[#D1E7D8] hover:border-[#2E9E63]"
                  }`}
                >
                  <img
                    src={getCropIconDataUri(iconId)}
                    alt={iconId}
                    className="w-5 h-5"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Color Presets + Collapsible Custom Color Picker */}
      <section className="flex flex-col gap-2 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#14261C]">Color Presets</span>
          <span className="text-[10px] text-[#4A6355]">2 × 5 palette</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {BOTANICAL_SWATCHES.map((swatch) => {
            const isMatched =
              selectedTile?.style.fillColor.toUpperCase() === swatch.fill.toUpperCase() &&
              selectedTile?.style.borderColor.toUpperCase() === swatch.border.toUpperCase();
            return (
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
                className={`h-7 rounded-lg border cursor-pointer disabled:opacity-40 transition-transform ${
                  isMatched ? "ring-2 ring-[#1F7A4C] ring-offset-1 scale-[1.03]" : ""
                }`}
                style={{
                  backgroundColor: swatch.fill,
                  borderColor: swatch.border,
                  borderWidth: "2px",
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          disabled={!selectedTile}
          aria-expanded={customColorOpen}
          onClick={() => setCustomColorOpen((v) => !v)}
          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#D1E7D8] hover:border-[#1F7A4C] flex items-center justify-between text-xs text-[#14261C] cursor-pointer disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Palette className="w-3.5 h-3.5 text-[#1F7A4C] shrink-0" />
            <span className="font-medium truncate">Custom Color</span>
            <span
              className="w-3.5 h-3.5 rounded-sm border border-[#D1E7D8] shrink-0"
              style={{ backgroundColor: activeColor }}
            />
            <span className="text-[10px] font-mono text-[#4A6355] truncate">
              {activeColor}
            </span>
          </span>
          {customColorOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#4A6355] shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#4A6355] shrink-0" />
          )}
        </button>

        {customColorOpen && (
          <div className="flex flex-col gap-2 pt-1 bg-white border border-[#D1E7D8] rounded-xl p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#4A6355]">Target</span>
              <div className="inline-flex bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setColorTarget("border")}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-all ${
                    colorTarget === "border"
                      ? "bg-white text-[#14261C] font-semibold shadow-xs"
                      : "text-[#4A6355] font-medium hover:text-[#14261C]"
                  }`}
                >
                  Border
                </button>
                <button
                  type="button"
                  onClick={() => setColorTarget("fill")}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-all ${
                    colorTarget === "fill"
                      ? "bg-white text-[#14261C] font-semibold shadow-xs"
                      : "text-[#4A6355] font-medium hover:text-[#14261C]"
                  }`}
                >
                  Fill
                </button>
              </div>
            </div>

            <div className={`touch-none ${!selectedTile ? "opacity-50 pointer-events-none" : ""}`}>
              <HexColorPicker
                color={activeColor}
                onChange={(hex) => {
                  if (!selectedTile) return;
                  updateTileStyle(
                    selectedTile.id,
                    colorTarget === "border" ? { borderColor: hex } : { fillColor: hex }
                  );
                }}
                style={{ width: "100%", height: mobileDrawer ? "108px" : "130px" }}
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
                className="w-full px-2.5 py-1 text-xs font-mono bg-[#F7FAF8] border border-[#D1E7D8] rounded-md text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Label Maker */}
      <section className="flex flex-col gap-2.5 bg-[#F6F9F7] border border-[#E2ECE6] rounded-xl p-3">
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
          <div className="inline-flex bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5">
            {(["sm", "md", "lg"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                disabled={!selectedTile}
                onClick={() =>
                  selectedTile &&
                  updateTileStyle(selectedTile.id, { labelFontSize: sz })
                }
                className={`px-2.5 py-0.5 text-[11px] uppercase rounded-md cursor-pointer transition-all disabled:opacity-50 ${
                  selectedTile?.style.labelFontSize === sz
                    ? "bg-white text-[#14261C] font-semibold shadow-xs"
                    : "text-[#4A6355] font-medium hover:text-[#14261C]"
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

        <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
          <span>Show Title, Variety &amp; Icon</span>
          <input
            type="checkbox"
            disabled={!selectedTile}
            checked={selectedTile?.style.showHeader ?? true}
            onChange={(e) =>
              selectedTile &&
              updateTileStyle(selectedTile.id, { showHeader: e.target.checked })
            }
            className="accent-[#1F7A4C] w-4 h-4"
          />
        </label>
      </section>
    </aside>
  );
}
