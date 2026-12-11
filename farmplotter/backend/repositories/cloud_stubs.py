"""Drop-in Firebase Firestore & MongoDB adapters implementing FarmRepository."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from repositories.base import ConflictError, FarmRepository
from schemas import CropPreset, FarmDocument


class FirestoreRepository(FarmRepository):
    def __init__(self, firestore_client) -> None:
        self.db = firestore_client

    def list_farms(self) -> list[dict]:
        docs = self.db.collection("farms").stream()
        return [
            {
                "id": d.id,
                "name": d.to_dict().get("name"),
                "updatedAt": d.to_dict().get("updatedAt"),
                "tileCount": len(d.to_dict().get("tiles", [])),
            }
            for d in docs
        ]

    def get_farm(self, farm_id: str) -> Optional[FarmDocument]:
        snap = self.db.collection("farms").document(farm_id).get()
        return FarmDocument.model_validate(snap.to_dict()) if snap.exists else None

    def save_farm(
        self, farm: FarmDocument, expected_revision: Optional[int] = None
    ) -> FarmDocument:
        doc_ref = self.db.collection("farms").document(farm.id)
        snap = doc_ref.get()
        now_iso = datetime.now(timezone.utc).isoformat()
        if snap.exists:
            existing = FarmDocument.model_validate(snap.to_dict())
            if expected_revision is not None and existing.revision != expected_revision:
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
            update={"revision": next_rev, "createdAt": created_at, "updatedAt": now_iso}
        )
        doc_ref.set(updated.model_dump(mode="json"))
        return updated

    def delete_farm(self, farm_id: str) -> bool:
        doc_ref = self.db.collection("farms").document(farm_id)
        if not doc_ref.get().exists:
            return False
        doc_ref.delete()
        return True

    def list_crop_presets(self) -> list[CropPreset]:
        return [
            CropPreset.model_validate(d.to_dict())
            for d in self.db.collection("crop_presets").stream()
        ]

    def save_crop_preset(self, preset: CropPreset) -> CropPreset:
        self.db.collection("crop_presets").document(preset.id).set(
            preset.model_dump(mode="json")
        )
        return preset


class MongoRepository(FarmRepository):
    def __init__(
        self, mongo_db, default_crops: Optional[list[dict]] = None
    ) -> None:
        self.farms = mongo_db["farms"]
        self.crops = mongo_db["crop_presets"]
        self.farms.create_index("id", unique=True)
        self.crops.create_index("id", unique=True)
        if default_crops and self.crops.estimated_document_count() == 0:
            self.crops.insert_many([dict(c) for c in default_crops])

    def list_farms(self) -> list[dict]:
        return [
            {
                "id": d["id"],
                "name": d["name"],
                "updatedAt": d.get("updatedAt"),
                "tileCount": len(d.get("tiles", [])),
            }
            for d in self.farms.find(
                {}, {"_id": 0, "id": 1, "name": 1, "updatedAt": 1, "tiles": 1}
            ).sort("id", 1)
        ]

    def get_farm(self, farm_id: str) -> Optional[FarmDocument]:
        doc = self.farms.find_one({"id": farm_id}, {"_id": 0})
        return FarmDocument.model_validate(doc) if doc else None

    def save_farm(
        self, farm: FarmDocument, expected_revision: Optional[int] = None
    ) -> FarmDocument:
        existing_doc = self.farms.find_one({"id": farm.id}, {"_id": 0})
        now_iso = datetime.now(timezone.utc).isoformat()
        if existing_doc:
            existing = FarmDocument.model_validate(existing_doc)
            if expected_revision is not None and existing.revision != expected_revision:
                raise ConflictError(
                    f"Revision mismatch: expected {expected_revision}, got {existing.revision}"
                )
            next_rev = existing.revision + 1
            created_at = existing.createdAt
            updated = farm.model_copy(
                update={
                    "revision": next_rev,
                    "createdAt": created_at,
                    "updatedAt": now_iso,
                }
            )
            res = self.farms.replace_one(
                {"id": farm.id, "revision": existing.revision},
                updated.model_dump(mode="json"),
            )
            if res.matched_count == 0:
                raise ConflictError("Concurrent update detected")
            return updated

        if expected_revision is not None:
            raise ConflictError(
                f"Revision mismatch: expected {expected_revision}, farm does not exist"
            )
        updated = farm.model_copy(
            update={"revision": 1, "createdAt": farm.createdAt or now_iso, "updatedAt": now_iso}
        )
        self.farms.insert_one(updated.model_dump(mode="json"))
        return updated

    def delete_farm(self, farm_id: str) -> bool:
        res = self.farms.delete_one({"id": farm_id})
        return res.deleted_count > 0

    def list_crop_presets(self) -> list[CropPreset]:
        return [CropPreset.model_validate(d) for d in self.crops.find({}, {"_id": 0})]

    def save_crop_preset(self, preset: CropPreset) -> CropPreset:
        self.crops.replace_one(
            {"id": preset.id}, preset.model_dump(mode="json"), upsert=True
        )
        return preset


def build_mongo_repository(
    uri: str, db_name: str = "farmplotter", default_crops: Optional[list[dict]] = None
) -> MongoRepository:
    from pymongo import MongoClient

    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    return MongoRepository(client[db_name], default_crops=default_crops)
