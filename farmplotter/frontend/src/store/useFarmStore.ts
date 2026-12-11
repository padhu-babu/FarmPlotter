import { create } from "zustand";
import { temporal } from "zundo";
import { farmClient } from "../api/farmClient";
import { snapTileToEdge, toMeters } from "../utils/geometry";
import type {
  CropPreset,
  EdgeAlignment,
  EdgeDirection,
  FarmDocument,
  LengthUnit,
  Tile,
  TileStyle,
  ViewFilter,
} from "../types/farm";

const DEFAULT_FARM_ID = "north-ridge-homestead";

export function createStarterFarm(): FarmDocument {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_FARM_ID,
    schemaVersion: "1.0.0",
    name: "North Ridge Homestead",
    defaultUnit: "ft",
    revision: 1,
    createdAt: now,
    updatedAt: now,
    tiles: [
      {
        id: "bed-tomatoes",
        x_m: 1.5,
        y_m: 1.5,
        width_m: toMeters(10, "ft"),
        height_m: toMeters(4, "ft"),
        displayUnit: "ft",
        status: "active",
        cropPresetId: "tomato",
        plantedAt: "2026-04-12",
        subdivision: {
          mode: "center_gap",
          gridCount: { rows: 2, cols: 5 },
          centerGap: {
            gapX_m: toMeters(1.5, "ft"),
            gapY_m: toMeters(1.5, "ft"),
            displayUnit: "ft",
            edgeMarginMode: "half_gap",
            customMargin_m: 0,
            centerRemainder: true,
          },
        },
        style: {
          fillColor: "#FEECEB",
          borderColor: "#E5534B",
          label: "Roma Tomatoes",
          variety: "Heirloom",
          iconId: "openmoji:tomato",
          labelFontSize: "md",
          showCellIcons: true,
          showDimensions: true,
        },
      },
      {
        id: "bed-basil",
        x_m: 1.5 + toMeters(10, "ft") + toMeters(2, "ft"),
        y_m: 1.5,
        width_m: toMeters(8, "ft"),
        height_m: toMeters(4, "ft"),
        displayUnit: "ft",
        status: "planned",
        cropPresetId: "basil",
        subdivision: {
          mode: "center_gap",
          gridCount: { rows: 2, cols: 4 },
          centerGap: {
            gapX_m: toMeters(1, "ft"),
            gapY_m: toMeters(1, "ft"),
            displayUnit: "ft",
            edgeMarginMode: "half_gap",
            customMargin_m: 0,
            centerRemainder: true,
          },
        },
        style: {
          fillColor: "#ECF7F0",
          borderColor: "#4CAF7D",
          label: "Sweet Basil",
          variety: "Genovese",
          iconId: "openmoji:herb",
          labelFontSize: "md",
          showCellIcons: true,
          showDimensions: true,
        },
      },
      {
        id: "bed-lettuce",
        x_m: 1.5,
        y_m: 1.5 + toMeters(4, "ft") + toMeters(2, "ft"),
        width_m: toMeters(10, "ft"),
        height_m: toMeters(4, "ft"),
        displayUnit: "ft",
        status: "active",
        cropPresetId: "lettuce",
        plantedAt: "2026-04-02",
        subdivision: {
          mode: "grid_count",
          gridCount: { rows: 2, cols: 6 },
          centerGap: {
            gapX_m: toMeters(1, "ft"),
            gapY_m: toMeters(1, "ft"),
            displayUnit: "ft",
            edgeMarginMode: "half_gap",
            customMargin_m: 0,
            centerRemainder: true,
          },
        },
        style: {
          fillColor: "#ECF7F0",
          borderColor: "#2E9E63",
          label: "Butterhead Lettuce",
          variety: "Spring Mix",
          iconId: "openmoji:leafy-green",
          labelFontSize: "md",
          showCellIcons: true,
          showDimensions: true,
        },
      },
    ],
  };
}

function makeDefaultTile(
  x_m: number,
  y_m: number,
  width_m: number,
  height_m: number,
  unit: LengthUnit
): Tile {
  const id = `tile_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    x_m,
    y_m,
    width_m,
    height_m,
    displayUnit: unit,
    status: "planned",
    subdivision: {
      mode: "center_gap",
      gridCount: { rows: 2, cols: 4 },
      centerGap: {
        gapX_m: toMeters(1.5, "ft"),
        gapY_m: toMeters(1.5, "ft"),
        displayUnit: unit,
        edgeMarginMode: "half_gap",
        customMargin_m: 0,
        centerRemainder: true,
      },
    },
    style: {
      fillColor: "#ECF7F0",
      borderColor: "#4CAF7D",
      label: "New Plot",
      iconId: "openmoji:seedling",
      labelFontSize: "md",
      showCellIcons: true,
      showDimensions: true,
    },
  };
}

function tintHexWithWhite(hex: string, whiteRatio = 0.86): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ECF7F0";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) =>
    Math.round(c * (1 - whiteRatio) + 255 * whiteRatio)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r)}${mix(g)}${mix(b)}`.toUpperCase();
}

export type SaveState = "idle" | "saving" | "saved" | "offline";

export interface FarmStoreState {
  farm: FarmDocument;
  crops: CropPreset[];
  selectedTileId: string | null;
  viewFilter: ViewFilter;
  snapEnabled: boolean;
  edgeAlignment: EdgeAlignment;
  walkwayGap_m: number;
  saveState: SaveState;
  lastError: string | null;
  zoomRequest: number;
  fitRequest: number;
  exportModalOpen: boolean;

  initLoad: () => Promise<void>;
  setFarmName: (name: string) => void;
  setDefaultUnit: (unit: LengthUnit) => void;
  setViewFilter: (filter: ViewFilter) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setEdgeAlignment: (align: EdgeAlignment) => void;
  setWalkwayGap: (gap_m: number) => void;
  selectTile: (id: string | null) => void;
  setExportModalOpen: (open: boolean) => void;
  requestFit: () => void;
  requestZoomDelta: (delta: number) => void;

  addNewTile: () => void;
  addTileOnEdge: (anchorId: string, edge: EdgeDirection) => void;
  updateTile: (id: string, patch: Partial<Tile>) => void;
  updateTileStyle: (id: string, patch: Partial<TileStyle>) => void;
  applyCropPresetToTile: (id: string, preset: CropPreset) => void;
  duplicateTile: (id: string) => void;
  deleteTile: (id: string) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let isHydrating = false;

export const useFarmStore = create<FarmStoreState>()(
  temporal(
    (set) => ({
      farm: createStarterFarm(),
      crops: [],
      selectedTileId: "bed-tomatoes",
      viewFilter: "all",
      snapEnabled: true,
      edgeAlignment: "center",
      walkwayGap_m: 0,
      saveState: "idle",
      lastError: null,
      zoomRequest: 0,
      fitRequest: 0,
      exportModalOpen: false,

      initLoad: async () => {
        try {
          const [crops, remote] = await Promise.all([
            farmClient.listCropPresets().catch(() => []),
            farmClient.getFarm(DEFAULT_FARM_ID).catch(() => null),
          ]);
          isHydrating = true;
          if (remote) {
            set({
              farm: remote,
              crops,
              selectedTileId: remote.tiles[0]?.id ?? null,
              saveState: "saved",
            });
          } else {
            const starter = createStarterFarm();
            set({ farm: starter, crops, selectedTileId: starter.tiles[0]?.id ?? null });
            try {
              const saved = await farmClient.saveFarm(starter);
              set({ farm: saved, saveState: "saved" });
            } catch {
              set({ saveState: "offline" });
            }
          }
          useFarmStore.temporal.getState().clear();
        } finally {
          isHydrating = false;
        }
      },

      setFarmName: (name) =>
        set((s) => ({ farm: { ...s.farm, name } })),

      setDefaultUnit: (defaultUnit) =>
        set((s) => ({ farm: { ...s.farm, defaultUnit } })),

      setViewFilter: (viewFilter) => set({ viewFilter }),
      setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
      setEdgeAlignment: (edgeAlignment) => set({ edgeAlignment }),
      setWalkwayGap: (walkwayGap_m) => set({ walkwayGap_m: Math.max(0, walkwayGap_m) }),
      selectTile: (selectedTileId) => set({ selectedTileId }),
      setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
      requestFit: () => set((s) => ({ fitRequest: s.fitRequest + 1 })),
      requestZoomDelta: (delta) => set((s) => ({ zoomRequest: s.zoomRequest + delta })),

      addNewTile: () =>
        set((s) => {
          const tiles = s.farm.tiles;
          let x_m = 1;
          let y_m = 1;
          if (tiles.length > 0) {
            const maxX = Math.max(...tiles.map((t) => t.x_m + t.width_m));
            const minY = Math.min(...tiles.map((t) => t.y_m));
            x_m = maxX + 0.6;
            y_m = minY;
          }
          const unit = s.farm.defaultUnit;
          const tile = makeDefaultTile(
            x_m,
            y_m,
            toMeters(10, "ft"),
            toMeters(4, "ft"),
            unit
          );
          return {
            farm: { ...s.farm, tiles: [...tiles, tile] },
            selectedTileId: tile.id,
          };
        }),

      addTileOnEdge: (anchorId, edge) =>
        set((s) => {
          const anchor = s.farm.tiles.find((t) => t.id === anchorId);
          if (!anchor) return s;
          const newW = anchor.width_m;
          const newH = anchor.height_m;
          const pos = snapTileToEdge(
            anchor,
            edge,
            newW,
            newH,
            s.edgeAlignment,
            s.walkwayGap_m
          );
          const tile = makeDefaultTile(
            pos.x_m,
            pos.y_m,
            newW,
            newH,
            anchor.displayUnit
          );
          return {
            farm: { ...s.farm, tiles: [...s.farm.tiles, tile] },
            selectedTileId: tile.id,
          };
        }),

      updateTile: (id, patch) =>
        set((s) => ({
          farm: {
            ...s.farm,
            tiles: s.farm.tiles.map((t) => (t.id === id ? { ...t, ...patch } : t)),
          },
        })),

      updateTileStyle: (id, stylePatch) =>
        set((s) => ({
          farm: {
            ...s.farm,
            tiles: s.farm.tiles.map((t) =>
              t.id === id ? { ...t, style: { ...t.style, ...stylePatch } } : t
            ),
          },
        })),

      applyCropPresetToTile: (id, preset) =>
        set((s) => ({
          farm: {
            ...s.farm,
            tiles: s.farm.tiles.map((t) =>
              t.id === id
                ? {
                    ...t,
                    cropPresetId: preset.id,
                    subdivision: {
                      ...t.subdivision,
                      mode: "center_gap",
                      centerGap: {
                        ...t.subdivision.centerGap,
                        gapX_m: preset.recommendedGap_m,
                        gapY_m: preset.recommendedGap_m,
                        displayUnit: preset.defaultUnit,
                      },
                    },
                    style: {
                      ...t.style,
                      label: preset.name,
                      iconId: preset.iconId,
                      borderColor: preset.defaultColor,
                      fillColor:
                        t.status === "planned"
                          ? "#ECF7F0"
                          : tintHexWithWhite(preset.defaultColor),
                    },
                  }
                : t
            ),
          },
        })),

      duplicateTile: (id) =>
        set((s) => {
          const src = s.farm.tiles.find((t) => t.id === id);
          if (!src) return s;
          const copy: Tile = {
            ...structuredClone(src),
            id: `tile_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            x_m: src.x_m + src.width_m + 0.5,
          };
          return {
            farm: { ...s.farm, tiles: [...s.farm.tiles, copy] },
            selectedTileId: copy.id,
          };
        }),

      deleteTile: (id) =>
        set((s) => {
          const remaining = s.farm.tiles.filter((t) => t.id !== id);
          return {
            farm: { ...s.farm, tiles: remaining },
            selectedTileId:
              s.selectedTileId === id ? remaining[0]?.id ?? null : s.selectedTileId,
          };
        }),
    }),
    {
      partialize: (state) => ({ farm: state.farm }),
      limit: 50,
    }
  )
);

// Debounced backend persistence whenever farm document changes
useFarmStore.subscribe((state, prevState) => {
  if (isHydrating || state.farm === prevState.farm) return;
  useFarmStore.setState({ saveState: "saving" });
  if (saveTimer) clearTimeout(saveTimer);
  const snapshot = state.farm;
  saveTimer = setTimeout(async () => {
    try {
      const saved = await farmClient.saveFarm(snapshot);
      isHydrating = true;
      useFarmStore.setState((cur) => ({
        farm: { ...cur.farm, revision: saved.revision, updatedAt: saved.updatedAt },
        saveState: "saved",
        lastError: null,
      }));
    } catch (err) {
      useFarmStore.setState({
        saveState: "offline",
        lastError: err instanceof Error ? err.message : "Save failed",
      });
    } finally {
      isHydrating = false;
    }
  }, 600);
});
