import type { CropPreset, FarmDocument, FarmSummaryItem } from "../types/farm";

const API_BASE = "/api/v1";

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }
  return (await res.json()) as T;
}

export const farmClient = {
  async listFarms(): Promise<FarmSummaryItem[]> {
    const data = await handleJson<{ farms: FarmSummaryItem[] }>(
      await fetch(`${API_BASE}/farms`)
    );
    return data.farms;
  },

  async getFarm(farmId: string): Promise<FarmDocument | null> {
    const res = await fetch(`${API_BASE}/farms/${encodeURIComponent(farmId)}`);
    if (res.status === 404) return null;
    return handleJson<FarmDocument>(res);
  },

  async saveFarm(farm: FarmDocument): Promise<FarmDocument> {
    return handleJson<FarmDocument>(
      await fetch(`${API_BASE}/farms/${encodeURIComponent(farm.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(farm),
      })
    );
  },

  async deleteFarm(farmId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/farms/${encodeURIComponent(farmId)}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Delete failed: ${res.status}`);
    }
  },

  async listCropPresets(): Promise<CropPreset[]> {
    const data = await handleJson<{ crops: CropPreset[] }>(
      await fetch(`${API_BASE}/crops`)
    );
    return data.crops;
  },
};
