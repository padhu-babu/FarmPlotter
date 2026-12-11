import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import {
  getEffectiveDefaultTile,
  getFallbackDefaultTile,
  useFarmStore,
} from "../../store/useFarmStore";
import { formatDimension, fromMeters, toMeters } from "../../utils/geometry";
import { NumericInput } from "../common/NumericInput";
import type { LengthUnit } from "../../types/farm";

const UNITS: LengthUnit[] = ["ft", "m", "in", "cm"];

export function DefaultTileModal() {
  const open = useFarmStore((s) => s.defaultTileModalOpen);
  const setOpen = useFarmStore((s) => s.setDefaultTileModalOpen);
  const farm = useFarmStore((s) => s.farm);
  const setDefaultUnit = useFarmStore((s) => s.setDefaultUnit);
  const setDefaultTile = useFarmStore((s) => s.setDefaultTile);

  if (!open) return null;

  const def = getEffectiveDefaultTile(farm);
  const u = def.displayUnit;

  return (
    <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/35 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-[420px] max-h-[92dvh] overflow-y-auto bg-white border border-[#D1E7D8] rounded-2xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D1E7D8]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-semibold text-[#14261C]">
              Plot &amp; Default Bed Settings
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close default tile settings"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <p className="text-xs text-[#4A6355] leading-relaxed">
            Set the farmland&apos;s summary unit and default dimensions for new beds
            created via <strong>+ New Bed</strong>, canvas <strong>+</strong> handles,
            and right-side Neighbor buttons.
          </p>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-1.5">
              Plot Summary &amp; Blueprint Unit
            </label>
            <div className="grid grid-cols-4 bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5">
              {UNITS.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setDefaultUnit(unit)}
                  className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                    farm.defaultUnit === unit
                      ? "bg-[#1F7A4C] text-white"
                      : "text-[#4A6355] hover:text-[#14261C]"
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-1.5">
              Default New Bed Unit
            </label>
            <div className="grid grid-cols-4 bg-[#F7FAF8] border border-[#D1E7D8] rounded-lg p-0.5">
              {UNITS.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setDefaultTile({ displayUnit: unit })}
                  className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                    u === unit
                      ? "bg-[#1F7A4C] text-white"
                      : "text-[#4A6355] hover:text-[#14261C]"
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                Default Width ({u})
              </label>
              <NumericInput
                ariaLabel="Default tile width"
                step="0.25"
                min={0.1}
                value={fromMeters(def.width_m, u)}
                onChange={(val) => {
                  const meters = Math.max(0.1, toMeters(val, u));
                  setDefaultTile({ width_m: Number(meters.toFixed(6)) });
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                Default Height ({u})
              </label>
              <NumericInput
                ariaLabel="Default tile height"
                step="0.25"
                min={0.1}
                value={fromMeters(def.height_m, u)}
                onChange={(val) => {
                  const meters = Math.max(0.1, toMeters(val, u));
                  setDefaultTile({ height_m: Number(meters.toFixed(6)) });
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-[#D1E7D8] rounded-lg text-[#14261C] focus:outline-none focus:border-[#1F7A4C]"
              />
            </div>
          </div>

          <div className="bg-[#F7FAF8] border border-[#D1E7D8] rounded-xl p-3 flex flex-col gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355]">
              Default Display Options
            </div>
            <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
              <span>Show Cell Icons</span>
              <input
                type="checkbox"
                checked={def.showCellIcons ?? true}
                onChange={(e) =>
                  setDefaultTile({ showCellIcons: e.target.checked })
                }
                className="accent-[#1F7A4C] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
              <span>Show Dimensions</span>
              <input
                type="checkbox"
                checked={def.showDimensions ?? true}
                onChange={(e) =>
                  setDefaultTile({ showDimensions: e.target.checked })
                }
                className="accent-[#1F7A4C] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-[#14261C] cursor-pointer">
              <span>Show Title, Variety &amp; Icon</span>
              <input
                type="checkbox"
                checked={def.showHeader ?? true}
                onChange={(e) =>
                  setDefaultTile({ showHeader: e.target.checked })
                }
                className="accent-[#1F7A4C] w-4 h-4"
              />
            </label>
          </div>

          <div className="bg-[#ECF7F0] border border-[#D1E7D8] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-[#4A6355]">Next new bed size:</span>
            <strong className="text-[#14261C]">
              {formatDimension(def.width_m, u)} × {formatDimension(def.height_m, u)}
            </strong>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setDefaultTile(getFallbackDefaultTile(farm.defaultUnit))}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6355] hover:text-[#14261C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset defaults
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-xl cursor-pointer transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
