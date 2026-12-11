import type { CropPreset, FarmDocument, FarmSummaryItem } from "../types/farm";

export function resolveApiBase(envBase?: string): string {
  const clean = (envBase ?? "").trim().replace(/\/+$/, "");
  if (!clean) return "/api/v1";
  if (clean.endsWith("/api/v1")) return clean;
  if (clean.endsWith("/api")) return `${clean}/v1`;
  return `${clean}/api/v1`;
}

const API_BASE = resolveApiBase(import.meta.env?.VITE_API_BASE_URL);

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }
  return (await res.json()) as T;
}

export const farmClient = {
  async getHealth(): Promise<{ status: string; storage: string } | null> {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (!res.ok) return null;
      return (await res.json()) as { status: string; storage: string };
    } catch {
      return null;
    }
  },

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
