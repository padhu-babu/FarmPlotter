from abc import ABC, abstractmethod
from typing import Optional

from schemas import CropPreset, FarmDocument


class ConflictError(Exception):
    """Raised when an optimistic concurrency revision check fails."""


class FarmRepository(ABC):
    @abstractmethod
    def list_farms(self) -> list[dict]:
        """Return lightweight metadata list: [{id, name, updatedAt, tileCount}]."""
        raise NotImplementedError

    @abstractmethod
    def get_farm(self, farm_id: str) -> Optional[FarmDocument]:
        """Fetch full FarmDocument by ID, or None if missing."""
        raise NotImplementedError

    @abstractmethod
    def save_farm(
        self, farm: FarmDocument, expected_revision: Optional[int] = None
    ) -> FarmDocument:
        """Atomically persist FarmDocument, bump revision, and preserve createdAt."""
        raise NotImplementedError

    @abstractmethod
    def delete_farm(self, farm_id: str) -> bool:
        """Delete farm by ID. Returns True if removed."""
        raise NotImplementedError

    @abstractmethod
    def list_crop_presets(self) -> list[CropPreset]:
        """Return saved fruit/vegetable presets for the Icon & Crop Tray."""
        raise NotImplementedError

    @abstractmethod
    def save_crop_preset(self, preset: CropPreset) -> CropPreset:
        """Atomically upsert a fruit/vegetable crop preset."""
        raise NotImplementedError
