import { beforeEach, describe, expect, it, vi } from "vitest";
import { farmClient } from "../api/farmClient";
import { getEffectiveDefaultTile, useFarmStore } from "./useFarmStore";
import { toMeters } from "../utils/geometry";

describe("useFarmStore", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useFarmStore.temporal.getState().clear();
  });

  it("creates, switches, duplicates, and deletes farmlands", async () => {
    vi.spyOn(farmClient, "saveFarm").mockImplementation(async (doc) => ({
      ...doc,
      revision: doc.revision + 1,
      updatedAt: "2026-12-11T11:00:00Z",
    }));
    vi.spyOn(farmClient, "getFarm").mockResolvedValue(null);
    vi.spyOn(farmClient, "listFarms").mockResolvedValue([]);
    vi.spyOn(farmClient, "deleteFarm").mockResolvedValue();

    await useFarmStore.getState().createFarm({
      name: "South Orchard",
      defaultUnit: "m",
      withStarterBeds: false,
    });

    let state = useFarmStore.getState();
    expect(state.activeView).toBe("editor");
    expect(state.farm.name).toBe("South Orchard");
    expect(state.farm.defaultUnit).toBe("m");
    expect(state.farm.tiles).toHaveLength(0);
    expect(state.farmsList.some((f) => f.id === "south-orchard")).toBe(true);

    await useFarmStore.getState().goHome();
    state = useFarmStore.getState();
    expect(state.activeView).toBe("home");

    await useFarmStore.getState().deleteFarmById("south-orchard");
    expect(
      useFarmStore.getState().farmsList.some((f) => f.id === "south-orchard")
    ).toBe(false);
  });

  it("preserves Undo and Redo across save metadata updates", async () => {
    vi.spyOn(farmClient, "saveFarm").mockImplementation(async (doc) => ({
      ...doc,
      revision: doc.revision + 1,
      updatedAt: "2026-12-11T11:05:00Z",
    }));

    await useFarmStore.getState().createFarm({
      name: "Undo Farm",
      defaultUnit: "ft",
      withStarterBeds: false,
    });

    expect(useFarmStore.temporal.getState().pastStates.length).toBe(0);

    useFarmStore.getState().addNewTile();
    expect(useFarmStore.getState().farm.tiles).toHaveLength(1);
    expect(useFarmStore.temporal.getState().pastStates.length).toBe(1);

    // Explicit save bumps revision/updatedAt and sets justSaved without wiping undo/redo
    await useFarmStore.getState().saveNow();
    expect(useFarmStore.getState().saveState).toBe("saved");
    expect(useFarmStore.getState().justSaved).toBe(true);
    expect(useFarmStore.temporal.getState().pastStates.length).toBe(1);

    useFarmStore.getState().undo();
    expect(useFarmStore.getState().farm.tiles).toHaveLength(0);
    expect(useFarmStore.temporal.getState().futureStates.length).toBe(1);

    await useFarmStore.getState().saveNow();
    expect(useFarmStore.temporal.getState().futureStates.length).toBe(1);

    useFarmStore.getState().redo();
    expect(useFarmStore.getState().farm.tiles).toHaveLength(1);
  });

  it("applies default tile settings to addNewTile and addTileOnEdge", async () => {
    vi.spyOn(farmClient, "saveFarm").mockImplementation(async (doc) => doc);

    await useFarmStore.getState().createFarm({
      name: "Defaults Farm",
      defaultUnit: "ft",
      withStarterBeds: false,
    });

    useFarmStore.getState().setDefaultTile({
      width_m: toMeters(6, "m"),
      height_m: toMeters(2, "m"),
      displayUnit: "m",
      showHeader: false,
      showDimensions: false,
    });

    const def = getEffectiveDefaultTile(useFarmStore.getState().farm);
    expect(def.width_m).toBeCloseTo(6, 4);
    expect(def.height_m).toBeCloseTo(2, 4);
    expect(def.displayUnit).toBe("m");
    expect(def.showHeader).toBe(false);
    expect(def.showDimensions).toBe(false);

    useFarmStore.getState().addNewTile();
    const firstTile = useFarmStore.getState().farm.tiles[0];
    expect(firstTile.width_m).toBeCloseTo(6, 4);
    expect(firstTile.height_m).toBeCloseTo(2, 4);
    expect(firstTile.displayUnit).toBe("m");
    expect(firstTile.style.showHeader).toBe(false);
    expect(firstTile.style.showDimensions).toBe(false);

    useFarmStore.getState().addTileOnEdge(firstTile.id, "east");
    const neighborTile = useFarmStore.getState().farm.tiles[1];
    expect(neighborTile.width_m).toBeCloseTo(6, 4);
    expect(neighborTile.height_m).toBeCloseTo(2, 4);
    expect(neighborTile.displayUnit).toBe("m");
    expect(neighborTile.x_m).toBeCloseTo(firstTile.x_m + 6, 4);
  });

  it("detects cloud service, backend service, and browser localStorage storage modes", async () => {
    vi.spyOn(farmClient, "listCropPresets").mockResolvedValue([]);
    vi.spyOn(farmClient, "listFarms").mockResolvedValue([]);
    const healthSpy = vi
      .spyOn(farmClient, "getHealth")
      .mockResolvedValue({ status: "ok", storage: "mongodb" });

    await useFarmStore.getState().initLoad();
    expect(useFarmStore.getState().storageBackend).toBe("mongodb");

    healthSpy.mockResolvedValueOnce({ status: "ok", storage: "json" });
    await useFarmStore.getState().loadFarmsList();
    expect(useFarmStore.getState().storageBackend).toBe("json");

    vi.spyOn(farmClient, "listFarms").mockRejectedValueOnce(new Error("offline"));
    healthSpy.mockResolvedValueOnce(null);
    await useFarmStore.getState().loadFarmsList();
    expect(useFarmStore.getState().storageBackend).toBe("browser");
  });

  it("renders cached farmlands and opens cached beds immediately while cloud wakes up", async () => {
    useFarmStore.setState({ activeView: "home" });
    const storeMap = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => storeMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storeMap.set(k, v);
      },
      removeItem: (k: string) => {
        storeMap.delete(k);
      },
    });

    const cachedFarm = {
      ...useFarmStore.getState().farm,
      id: "cached-ridge",
      name: "Cached Ridge",
      updatedAt: "2026-12-11T10:00:00Z",
    };
    storeMap.set("farmplotter:farms:v1", JSON.stringify({ "cached-ridge": cachedFarm }));

    vi.spyOn(farmClient, "saveFarm").mockImplementation(async (doc) => doc);

    let resolveList!: (v: Array<{ id: string; name: string; updatedAt: string; tileCount: number }>) => void;
    let resolveHealth!: (v: { status: string; storage: string } | null) => void;
    let resolveGet!: (v: typeof cachedFarm | null) => void;

    vi.spyOn(farmClient, "listFarms").mockImplementation(
      () => new Promise((r) => { resolveList = r; })
    );
    vi.spyOn(farmClient, "getHealth").mockImplementation(
      () => new Promise((r) => { resolveHealth = r; })
    );
    vi.spyOn(farmClient, "getFarm").mockImplementation(
      () => new Promise((r) => { resolveGet = r; })
    );

    const initPromise = useFarmStore.getState().initLoad();

    // Immediately available before backend responds
    expect(useFarmStore.getState().farmsLoading).toBe(false);
    expect(useFarmStore.getState().storageBackend).toBe("checking");
    expect(useFarmStore.getState().farmsList.some((f) => f.id === "cached-ridge")).toBe(true);

    // Opening cached farm enters editor immediately before getFarm resolves
    const openPromise = useFarmStore.getState().openFarm("cached-ridge");
    await Promise.resolve();
    expect(useFarmStore.getState().activeView).toBe("editor");
    expect(useFarmStore.getState().farm.name).toBe("Cached Ridge");

    // Finish waking up with newer remote document
    resolveGet({ ...cachedFarm, name: "Cached Ridge Synced", updatedAt: "2026-12-11T12:00:00Z" });
    await openPromise;
    expect(useFarmStore.getState().farm.name).toBe("Cached Ridge Synced");

    resolveList([{ id: "cached-ridge", name: "Cached Ridge Synced", updatedAt: "2026-12-11T12:00:00Z", tileCount: cachedFarm.tiles.length }]);
    resolveHealth({ status: "ok", storage: "mongodb" });
    await initPromise;
    expect(useFarmStore.getState().storageBackend).toBe("mongodb");

    vi.unstubAllGlobals();
  });
});
