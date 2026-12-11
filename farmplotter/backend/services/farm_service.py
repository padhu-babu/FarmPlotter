from typing import Optional

from repositories.base import FarmRepository
from schemas import CropPreset, FarmDocument


class FarmService:
    def __init__(self, repo: FarmRepository) -> None:
        self.repo = repo

    def list_farms(self) -> list[dict]:
        return self.repo.list_farms()

    def get_farm(self, farm_id: str) -> Optional[FarmDocument]:
        return self.repo.get_farm(farm_id)

    def save_farm(
        self, farm: FarmDocument, expected_revision: Optional[int] = None
    ) -> FarmDocument:
        return self.repo.save_farm(farm, expected_revision=expected_revision)

    def delete_farm(self, farm_id: str) -> bool:
        return self.repo.delete_farm(farm_id)

    def list_crop_presets(self) -> list[CropPreset]:
        return self.repo.list_crop_presets()

    def save_crop_preset(self, preset: CropPreset) -> CropPreset:
        return self.repo.save_crop_preset(preset)
