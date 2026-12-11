from __future__ import annotations

from datetime import datetime, timezone
import json
import os
from pathlib import Path
from typing import Optional

from filelock import FileLock

from repositories.base import ConflictError, FarmRepository
from schemas import CropPreset, FarmDocument, SAFE_ID_RE

DEFAULT_CROP_PRESETS: list[dict] = [
    {
        "id": "tomato",
        "name": "Tomato",
        "category": "vegetable",
        "iconId": "openmoji:tomato",
        "defaultColor": "#E5534B",
        "recommendedGap_m": 0.4572,
        "defaultUnit": "ft",
    },
    {
        "id": "carrot",
        "name": "Carrot",
        "category": "vegetable",
        "iconId": "openmoji:carrot",
        "defaultColor": "#ED8936",
        "recommendedGap_m": 0.1016,
        "defaultUnit": "in",
    },
    {
        "id": "lettuce",
        "name": "Lettuce",
        "category": "vegetable",
        "iconId": "openmoji:leafy-green",
        "defaultColor": "#2E9E63",
        "recommendedGap_m": 0.254,
        "defaultUnit": "in",
    },
    {
        "id": "corn",
        "name": "Sweet Corn",
        "category": "vegetable",
        "iconId": "openmoji:ear-of-corn",
        "defaultColor": "#D69E2E",
        "recommendedGap_m": 0.3048,
        "defaultUnit": "ft",
    },
    {
        "id": "eggplant",
        "name": "Eggplant",
        "category": "vegetable",
        "iconId": "openmoji:eggplant",
        "defaultColor": "#805AD5",
        "recommendedGap_m": 0.4572,
        "defaultUnit": "ft",
    },
    {
        "id": "pepper",
        "name": "Bell Pepper",
        "category": "vegetable",
        "iconId": "openmoji:bell-pepper",
        "defaultColor": "#DD6B20",
        "recommendedGap_m": 0.381,
        "defaultUnit": "in",
    },
    {
        "id": "strawberry",
        "name": "Strawberry",
        "category": "fruit",
        "iconId": "openmoji:strawberry",
        "defaultColor": "#E53E3E",
        "recommendedGap_m": 0.3048,
        "defaultUnit": "ft",
    },
    {
        "id": "watermelon",
        "name": "Watermelon",
        "category": "fruit",
        "iconId": "openmoji:watermelon",
        "defaultColor": "#38A169",
        "recommendedGap_m": 0.9144,
        "defaultUnit": "ft",
    },
    {
        "id": "mango",
        "name": "Mango Tree",
        "category": "fruit",
        "iconId": "openmoji:mango",
        "defaultColor": "#D97706",
        "recommendedGap_m": 4.0,
        "defaultUnit": "m",
    },
    {
        "id": "basil",
        "name": "Sweet Basil",
        "category": "herb",
        "iconId": "openmoji:herb",
        "defaultColor": "#1F7A4C",
        "recommendedGap_m": 0.254,
        "defaultUnit": "in",
    },
    {
        "id": "seedling",
        "name": "Nursery Bed",
        "category": "herb",
        "iconId": "openmoji:seedling",
        "defaultColor": "#4CAF7D",
        "recommendedGap_m": 0.1524,
        "defaultUnit": "in",
    },
    {
        "id": "walkway",
        "name": "Path / Structure",
        "category": "structure",
        "iconId": "openmoji:wood",
        "defaultColor": "#8D6E63",
        "recommendedGap_m": 1.0,
        "defaultUnit": "m",
    },
]


class JsonFileRepository(FarmRepository):
    def __init__(self, base_dir: str | Path = "./data") -> None:
        self.base_dir = Path(base_dir)
        self.farms_dir = self.base_dir / "farms"
        self.crops_file = self.base_dir / "crops_catalog.json"
        self.farms_dir.mkdir(parents=True, exist_ok=True)
        if not self.crops_file.exists():
            with FileLock(f"{self.crops_file}.lock"):
                if not self.crops_file.exists():
                    self._write_json_unlocked(self.crops_file, DEFAULT_CROP_PRESETS)

    def _farm_path(self, farm_id: str) -> Path:
        if not SAFE_ID_RE.fullmatch(farm_id):
            raise ValueError(f"Invalid farm_id: {farm_id!r}")
        return self.farms_dir / f"{farm_id}.json"

    def _write_json_unlocked(self, target: Path, payload: object) -> None:
        tmp_path = target.with_suffix(".json.tmp")
        tmp_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        os.replace(tmp_path, target)

    def list_farms(self) -> list[dict]:
        results = []
        for path in sorted(self.farms_dir.glob("*.json")):
            with FileLock(f"{path}.lock"):
                if not path.exists():
                    continue
                data = json.loads(path.read_text(encoding="utf-8"))
            results.append(
                {
                    "id": data["id"],
                    "name": data["name"],
                    "updatedAt": data.get("updatedAt"),
                    "tileCount": len(data.get("tiles", [])),
                }
            )
        return results

    def get_farm(self, farm_id: str) -> Optional[FarmDocument]:
        path = self._farm_path(farm_id)
        with FileLock(f"{path}.lock"):
            if not path.exists():
                return None
            raw = json.loads(path.read_text(encoding="utf-8"))
        return FarmDocument.model_validate(raw)

    def save_farm(
        self, farm: FarmDocument, expected_revision: Optional[int] = None
    ) -> FarmDocument:
        path = self._farm_path(farm.id)
        now_iso = datetime.now(timezone.utc).isoformat()
        with FileLock(f"{path}.lock"):
            if path.exists():
                existing = FarmDocument.model_validate(
                    json.loads(path.read_text(encoding="utf-8"))
                )
                if (
                    expected_revision is not None
                    and existing.revision != expected_revision
                ):
                    raise ConflictError(
                        f"Revision mismatch: expected {expected_revision}, got {existing.revision}"
                    )
                next_rev = existing.revision + 1
                created_at = existing.createdAt
            else:
                if expected_revision is not None:
                    raise ConflictError(
                        f"Revision mismatch: expected {expected_revision}, farm does not exist"
                    )
                next_rev = 1
                created_at = farm.createdAt or now_iso

            updated = farm.model_copy(
                update={
                    "revision": next_rev,
                    "createdAt": created_at,
                    "updatedAt": now_iso,
                }
            )
            self._write_json_unlocked(path, updated.model_dump(mode="json"))
        return updated

    def delete_farm(self, farm_id: str) -> bool:
        path = self._farm_path(farm_id)
        with FileLock(f"{path}.lock"):
            if not path.exists():
                return False
            path.unlink()
        return True

    def list_crop_presets(self) -> list[CropPreset]:
        with FileLock(f"{self.crops_file}.lock"):
            raw = json.loads(self.crops_file.read_text(encoding="utf-8"))
        return [CropPreset.model_validate(item) for item in raw]

    def save_crop_preset(self, preset: CropPreset) -> CropPreset:
        with FileLock(f"{self.crops_file}.lock"):
            raw = (
                json.loads(self.crops_file.read_text(encoding="utf-8"))
                if self.crops_file.exists()
                else []
            )
            presets = {p.id: p for p in (CropPreset.model_validate(item) for item in raw)}
            presets[preset.id] = preset
            serialized = [p.model_dump(mode="json") for p in presets.values()]
            self._write_json_unlocked(self.crops_file, serialized)
        return preset
