import { create } from "zustand";
import { temporal } from "zundo";
import { farmClient } from "../api/farmClient";
import { snapTileToEdge, toMeters } from "../utils/geometry";
import type {
  CropPreset,
  DefaultTileSettings,
  EdgeAlignment,
  EdgeDirection,
  FarmDocument,
  FarmSummaryItem,
  LengthUnit,
  Tile,
  TileStyle,
  ViewFilter,
} from "../types/farm";

const DEFAULT_FARM_ID = "north-ridge-homestead";
const LOCAL_FARMS_STORAGE_KEY = "farmplotter:farms:v1";

export function getFallbackDefaultTile(unit: LengthUnit): DefaultTileSettings {
  if (unit === "m" || unit === "cm") {
    return {
      width_m: 3,
      height_m: 1.2,
      displayUnit: unit,
      showCellIcons: true,
      showDimensions: true,
      showHeader: true,
    };
  }
  return {
    width_m: toMeters(10, "ft"),
    height_m: toMeters(4, "ft"),
    displayUnit: unit,
    showCellIcons: true,
    showDimensions: true,
    showHeader: true,
  };
}

export function getEffectiveDefaultTile(farm: FarmDocument): DefaultTileSettings {
  return {
    ...getFallbackDefaultTile(farm.defaultUnit),
    ...farm.defaultTile,
  };
}

export function createStarterTiles(unit: LengthUnit = "ft"): Tile[] {
  return [
    {
      id: "bed-tomatoes",
      x_m: 1.5,
      y_m: 1.5,
      width_m: toMeters(10, "ft"),
      height_m: toMeters(4, "ft"),
      displayUnit: unit,
      status: "active",
      cropPresetId: "tomato",
      plantedAt: "2026-04-12",
      subdivision: {
        mode: "center_gap",
        gridCount: { rows: 2, cols: 5 },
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
      displayUnit: unit,
      status: "planned",
      cropPresetId: "basil",
      subdivision: {
        mode: "center_gap",
        gridCount: { rows: 2, cols: 4 },
        centerGap: {
          gapX_m: toMeters(1, "ft"),
          gapY_m: toMeters(1, "ft"),
          displayUnit: unit,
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
      displayUnit: unit,
      status: "active",
      cropPresetId: "lettuce",
      plantedAt: "2026-04-02",
      subdivision: {
        mode: "grid_count",
        gridCount: { rows: 2, cols: 6 },
        centerGap: {
          gapX_m: toMeters(1, "ft"),
          gapY_m: toMeters(1, "ft"),
          displayUnit: unit,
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
  ];
}

export function createStarterFarm(
  id = DEFAULT_FARM_ID,
  name = "North Ridge Homestead",
  defaultUnit: LengthUnit = "ft",
  withStarterBeds = true
): FarmDocument {
  const now = new Date().toISOString();
  return {
    id,
    schemaVersion: "1.0.0",
    name,
    defaultUnit,
    defaultTile: getFallbackDefaultTile(defaultUnit),
    revision: 1,
    createdAt: now,
    updatedAt: now,
    tiles: withStarterBeds ? createStarterTiles(defaultUnit) : [],
  };
}

function makeDefaultTile(
  x_m: number,
  y_m: number,
  defaults: DefaultTileSettings
): Tile {
  const id = `tile_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    x_m,
    y_m,
    width_m: defaults.width_m,
    height_m: defaults.height_m,
    displayUnit: defaults.displayUnit,
    status: "planned",
    subdivision: {
      mode: "center_gap",
      gridCount: { rows: 2, cols: 4 },
      centerGap: {
        gapX_m: toMeters(1.5, "ft"),
        gapY_m: toMeters(1.5, "ft"),
        displayUnit: defaults.displayUnit,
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
      showCellIcons: defaults.showCellIcons ?? true,
      showDimensions: defaults.showDimensions ?? true,
      showHeader: defaults.showHeader ?? true,
    },
  };
}

function slugifyFarmId(name: string, existingIds: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "farmland";
  if (!existingIds.has(base)) return base;
  let idx = 2;
  while (existingIds.has(`${base}-${idx}`)) idx += 1;
  return `${base}-${idx}`;
}

function readLocalFarms(): Record<string, FarmDocument> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_FARMS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, FarmDocument>;
  } catch {
    return {};
  }
}

function writeLocalFarm(farm: FarmDocument): void {
  if (typeof localStorage === "undefined") return;
  try {
    const map = readLocalFarms();
    map[farm.id] = farm;
    localStorage.setItem(LOCAL_FARMS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

function deleteLocalFarm(farmId: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const map = readLocalFarms();
    delete map[farmId];
    localStorage.setItem(LOCAL_FARMS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function toSummary(farm: FarmDocument): FarmSummaryItem {
  return {
    id: farm.id,
    name: farm.name,
    updatedAt: farm.updatedAt,
    tileCount: farm.tiles.length,
  };
}

function syncUrlFarmParam(farmId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (farmId) {
      url.searchParams.set("farm", farmId);
    } else {
      url.searchParams.delete("farm");
    }
    window.history.replaceState({}, "", url.toString());
  } catch {
    // Ignore invalid URL environments
  }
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
export type ActiveView = "home" | "editor";
export type StorageBackendMode = "checking" | "mongodb" | "json" | "browser";

export interface CreateFarmInput {
  name: string;
  defaultUnit: LengthUnit;
  withStarterBeds?: boolean;
}

export interface FarmStoreState {
  activeView: ActiveView;
  farmsList: FarmSummaryItem[];
  farmsLoading: boolean;
  storageBackend: StorageBackendMode;

  farm: FarmDocument;
  crops: CropPreset[];
  selectedTileId: string | null;
  viewFilter: ViewFilter;
  snapEnabled: boolean;
  edgeAlignment: EdgeAlignment;
  walkwayGap_m: number;
  saveState: SaveState;
  justSaved: boolean;
  lastSavedAt: string | null;
  lastError: string | null;
  zoomRequest: number;
  fitRequest: number;
  exportModalOpen: boolean;
  defaultTileModalOpen: boolean;
  calculatorsModalOpen: boolean;
  cropCatalogModalOpen: boolean;
  tourOpen: boolean;
  fieldMode: boolean;
  recentIconIds: string[];

  initLoad: () => Promise<void>;
  loadFarmsList: () => Promise<void>;
  openFarm: (farmId: string) => Promise<void>;
  createFarm: (input: CreateFarmInput) => Promise<void>;
  duplicateFarmById: (farmId: string) => Promise<void>;
  deleteFarmById: (farmId: string) => Promise<void>;
  goHome: () => Promise<void>;

  setFarmName: (name: string) => void;
  setDefaultUnit: (unit: LengthUnit) => void;
  setDefaultTile: (patch: Partial<DefaultTileSettings>) => void;
  setViewFilter: (filter: ViewFilter) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setEdgeAlignment: (align: EdgeAlignment) => void;
  setWalkwayGap: (gap_m: number) => void;
  selectTile: (id: string | null) => void;
  setExportModalOpen: (open: boolean) => void;
  setDefaultTileModalOpen: (open: boolean) => void;
  setCalculatorsModalOpen: (open: boolean) => void;
  setCropCatalogModalOpen: (open: boolean) => void;
  setTourOpen: (open: boolean) => void;
  setFieldMode: (enabled: boolean) => void;
  requestFit: () => void;
  requestZoomDelta: (delta: number) => void;

  saveNow: () => Promise<void>;
  undo: () => void;
  redo: () => void;

  addNewTile: () => void;
  addTileOnEdge: (anchorId: string, edge: EdgeDirection) => void;
  updateTile: (id: string, patch: Partial<Tile>) => void;
  updateTileStyle: (id: string, patch: Partial<TileStyle>) => void;
  applyCropPresetToTile: (id: string, preset: CropPreset) => void;
  duplicateTile: (id: string) => void;
  deleteTile: (id: string) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let justSavedTimer: ReturnType<typeof setTimeout> | null = null;
let isHydrating = false;

function withoutHistory(fn: () => void): void {
  const temporalState = useFarmStore.temporal.getState();
  temporalState.pause();
  isHydrating = true;
  try {
    fn();
  } finally {
    isHydrating = false;
    temporalState.resume();
  }
}

async function persistFarmDocument(
  snapshot: FarmDocument,
  flashFeedback: boolean
): Promise<void> {
  writeLocalFarm(snapshot);
  try {
    const saved = await farmClient.saveFarm(snapshot);
    writeLocalFarm(saved);
    withoutHistory(() => {
      useFarmStore.setState((cur) => {
        const nextFarms = cur.farmsList.some((f) => f.id === saved.id)
          ? cur.farmsList.map((f) => (f.id === saved.id ? toSummary(saved) : f))
          : [...cur.farmsList, toSummary(saved)];
        return {
          farm:
            cur.farm.id === saved.id
              ? { ...cur.farm, revision: saved.revision, updatedAt: saved.updatedAt }
              : cur.farm,
          farmsList: nextFarms,
          saveState: "saved",
          lastSavedAt: saved.updatedAt,
          justSaved: flashFeedback ? true : cur.justSaved,
          lastError: null,
        };
      });
    });
  } catch (err) {
    const nowIso = new Date().toISOString();
    useFarmStore.setState((cur) => ({
      farmsList: cur.farmsList.some((f) => f.id === snapshot.id)
        ? cur.farmsList.map((f) =>
            f.id === snapshot.id ? { ...toSummary(snapshot), updatedAt: nowIso } : f
          )
        : [...cur.farmsList, { ...toSummary(snapshot), updatedAt: nowIso }],
      saveState: "offline",
      justSaved: flashFeedback ? true : cur.justSaved,
      lastSavedAt: nowIso,
      lastError: err instanceof Error ? err.message : "Save failed",
    }));
  }

  if (flashFeedback) {
    if (justSavedTimer) clearTimeout(justSavedTimer);
    justSavedTimer = setTimeout(() => {
      useFarmStore.setState({ justSaved: false });
    }, 2500);
  }
}

function toStorageMode(
  health: { status: string; storage: string } | null
): StorageBackendMode {
  if (!health) return "browser";
  const s = health.storage?.toLowerCase();
  if (s === "mongodb" || s === "mongo") return "mongodb";
  return "json";
}

export const useFarmStore = create<FarmStoreState>()(
  temporal(
    (set, get) => ({
      activeView: "home",
      farmsList: [],
      farmsLoading: false,
      storageBackend: "checking",

      farm: createStarterFarm(),
      crops: [],
      selectedTileId: "bed-tomatoes",
      viewFilter: "all",
      snapEnabled: true,
      edgeAlignment: "center",
      walkwayGap_m: 0,
      saveState: "idle",
      justSaved: false,
      lastSavedAt: null,
      lastError: null,
      zoomRequest: 0,
      fitRequest: 0,
      exportModalOpen: false,
      defaultTileModalOpen: false,
      calculatorsModalOpen: false,
      cropCatalogModalOpen: false,
      tourOpen: false,
      fieldMode: false,
      recentIconIds: [
        "openmoji:tomato",
        "openmoji:carrot",
        "openmoji:leafy-green",
        "openmoji:hot-pepper",
        "openmoji:herb",
        "openmoji:tractor",
      ],

      loadFarmsList: async () => {
        set({ farmsLoading: true });
        try {
          const [remoteFarms, health] = await Promise.all([
            farmClient.listFarms(),
            farmClient.getHealth(),
          ]);
          set({
            farmsList: remoteFarms,
            farmsLoading: false,
            storageBackend: health ? toStorageMode(health) : "json",
          });
        } catch {
          const localMap = readLocalFarms();
          const summaries = Object.values(localMap).map(toSummary);
          set({
            farmsList: summaries,
            farmsLoading: false,
            storageBackend: "browser",
          });
        }
      },

      initLoad: async () => {
        set({ farmsLoading: true, storageBackend: "checking" });
        try {
          const [crops, remoteFarms, health] = await Promise.all([
            farmClient.listCropPresets().catch(() => []),
            farmClient.listFarms().catch(() => null),
            farmClient.getHealth(),
          ]);

          let farmsList: FarmSummaryItem[];
          let storageBackend: StorageBackendMode;
          if (remoteFarms !== null) {
            farmsList = remoteFarms;
            storageBackend = health ? toStorageMode(health) : "json";
          } else {
            storageBackend = "browser";
            const localMap = readLocalFarms();
            if (Object.keys(localMap).length === 0) {
              const starter = createStarterFarm();
              writeLocalFarm(starter);
              farmsList = [toSummary(starter)];
            } else {
              farmsList = Object.values(localMap).map(toSummary);
            }
          }

          set({ crops, farmsList, farmsLoading: false, storageBackend });

          if (typeof window !== "undefined") {
            const farmParam = new URLSearchParams(window.location.search).get("farm");
            if (farmParam) {
              await get().openFarm(farmParam);
            }
          }
        } catch {
          set({ farmsLoading: false });
        }
      },

      openFarm: async (farmId) => {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
          if (get().activeView === "editor") {
            await persistFarmDocument(get().farm, false);
          }
        }

        const remote = await farmClient.getFarm(farmId).catch(() => null);
        const local = readLocalFarms()[farmId] ?? null;
        const target = remote ?? local;
        if (!target) return;

        const hydrated: FarmDocument = {
          ...target,
          defaultTile: target.defaultTile ?? getFallbackDefaultTile(target.defaultUnit),
        };
        writeLocalFarm(hydrated);
        syncUrlFarmParam(hydrated.id);

        withoutHistory(() => {
          set({
            farm: hydrated,
            activeView: "editor",
            selectedTileId: hydrated.tiles[0]?.id ?? null,
            saveState: remote ? "saved" : "offline",
            justSaved: false,
            lastSavedAt: hydrated.updatedAt,
            lastError: null,
          });
        });
        useFarmStore.temporal.getState().clear();
      },

      createFarm: async ({ name, defaultUnit, withStarterBeds = true }) => {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        const existingIds = new Set(get().farmsList.map((f) => f.id));
        const cleanName = name.trim() || "Untitled Farmland";
        const id = slugifyFarmId(cleanName, existingIds);
        const doc = createStarterFarm(id, cleanName, defaultUnit, withStarterBeds);
        writeLocalFarm(doc);
        syncUrlFarmParam(doc.id);

        withoutHistory(() => {
          set((s) => ({
            farm: doc,
            activeView: "editor",
            selectedTileId: doc.tiles[0]?.id ?? null,
            farmsList: [...s.farmsList, toSummary(doc)],
            saveState: "saving",
            justSaved: false,
            lastSavedAt: doc.updatedAt,
          }));
        });
        useFarmStore.temporal.getState().clear();
        await persistFarmDocument(doc, false);
      },

      duplicateFarmById: async (farmId) => {
        const remote = await farmClient.getFarm(farmId).catch(() => null);
        const src = remote ?? readLocalFarms()[farmId] ?? null;
        if (!src) return;
        const existingIds = new Set(get().farmsList.map((f) => f.id));
        const copyName = `${src.name} (Copy)`;
        const copyId = slugifyFarmId(copyName, existingIds);
        const now = new Date().toISOString();
        const copy: FarmDocument = {
          ...structuredClone(src),
          id: copyId,
          name: copyName,
          revision: 1,
          createdAt: now,
          updatedAt: now,
        };
        await persistFarmDocument(copy, false);
      },

      deleteFarmById: async (farmId) => {
        deleteLocalFarm(farmId);
        await farmClient.deleteFarm(farmId).catch(() => {});
        set((s) => ({
          farmsList: s.farmsList.filter((f) => f.id !== farmId),
          ...(s.farm.id === farmId ? { activeView: "home" as ActiveView } : {}),
        }));
      },

      goHome: async () => {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
          await persistFarmDocument(get().farm, false);
        }
        syncUrlFarmParam(null);
        set({
          activeView: "home",
          exportModalOpen: false,
          defaultTileModalOpen: false,
          calculatorsModalOpen: false,
          cropCatalogModalOpen: false,
          tourOpen: false,
          fieldMode: false,
        });
        await get().loadFarmsList();
      },

      setFarmName: (name) => set((s) => ({ farm: { ...s.farm, name } })),

      setDefaultUnit: (defaultUnit) =>
        set((s) => ({ farm: { ...s.farm, defaultUnit } })),

      setDefaultTile: (patch) =>
        set((s) => {
          const current = getEffectiveDefaultTile(s.farm);
          return {
            farm: {
              ...s.farm,
              defaultTile: { ...current, ...patch },
            },
          };
        }),

      setViewFilter: (viewFilter) => set({ viewFilter }),
      setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
      setEdgeAlignment: (edgeAlignment) => set({ edgeAlignment }),
      setWalkwayGap: (walkwayGap_m) =>
        set({ walkwayGap_m: Math.max(0, walkwayGap_m) }),
      selectTile: (selectedTileId) => set({ selectedTileId }),
      setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
      setDefaultTileModalOpen: (defaultTileModalOpen) =>
        set({ defaultTileModalOpen }),
      setCalculatorsModalOpen: (calculatorsModalOpen) =>
        set({ calculatorsModalOpen }),
      setCropCatalogModalOpen: (cropCatalogModalOpen) =>
        set({ cropCatalogModalOpen }),
      setTourOpen: (tourOpen) => set({ tourOpen }),
      setFieldMode: (fieldMode) => set({ fieldMode }),
      requestFit: () => set((s) => ({ fitRequest: s.fitRequest + 1 })),
      requestZoomDelta: (delta) =>
        set((s) => ({ zoomRequest: s.zoomRequest + delta })),

      saveNow: async () => {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        set({ saveState: "saving" });
        await persistFarmDocument(get().farm, true);
      },

      undo: () => {
        const temporalState = useFarmStore.temporal.getState();
        if (temporalState.pastStates.length === 0) return;
        temporalState.undo();
        const tiles = get().farm.tiles;
        const curSel = get().selectedTileId;
        if (curSel && !tiles.some((t) => t.id === curSel)) {
          set({ selectedTileId: tiles[0]?.id ?? null });
        }
      },

      redo: () => {
        const temporalState = useFarmStore.temporal.getState();
        if (temporalState.futureStates.length === 0) return;
        temporalState.redo();
        const tiles = get().farm.tiles;
        const curSel = get().selectedTileId;
        if (curSel && !tiles.some((t) => t.id === curSel)) {
          set({ selectedTileId: tiles[0]?.id ?? null });
        }
      },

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
          const def = getEffectiveDefaultTile(s.farm);
          const tile = makeDefaultTile(x_m, y_m, def);
          return {
            farm: { ...s.farm, tiles: [...tiles, tile] },
            selectedTileId: tile.id,
          };
        }),

      addTileOnEdge: (anchorId, edge) =>
        set((s) => {
          const anchor = s.farm.tiles.find((t) => t.id === anchorId);
          if (!anchor) return s;
          const def = getEffectiveDefaultTile(s.farm);
          const pos = snapTileToEdge(
            anchor,
            edge,
            def.width_m,
            def.height_m,
            s.edgeAlignment,
            s.walkwayGap_m
          );
          const tile = makeDefaultTile(pos.x_m, pos.y_m, def);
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
        set((s) => {
          const nextRecent = stylePatch.iconId
            ? [
                stylePatch.iconId,
                ...s.recentIconIds.filter((r) => r !== stylePatch.iconId),
              ].slice(0, 6)
            : s.recentIconIds;
          return {
            recentIconIds: nextRecent,
            farm: {
              ...s.farm,
              tiles: s.farm.tiles.map((t) =>
                t.id === id ? { ...t, style: { ...t.style, ...stylePatch } } : t
              ),
            },
          };
        }),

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
                      fillColor: tintHexWithWhite(preset.defaultColor),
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
      equality: (pastState, currentState) => {
        const a = pastState.farm;
        const b = currentState.farm;
        return (
          a.id === b.id &&
          a.name === b.name &&
          a.defaultUnit === b.defaultUnit &&
          a.defaultTile === b.defaultTile &&
          a.tiles === b.tiles
        );
      },
    }
  )
);

// Debounced backend persistence whenever farm document changes in editor
useFarmStore.subscribe((state, prevState) => {
  if (isHydrating || state.activeView !== "editor" || state.farm === prevState.farm) {
    return;
  }
  useFarmStore.setState({ saveState: "saving", justSaved: false });
  if (saveTimer) clearTimeout(saveTimer);
  const snapshot = state.farm;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void persistFarmDocument(snapshot, false);
  }, 600);
});
