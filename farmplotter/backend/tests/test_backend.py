from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys

import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app import create_app
from repositories.base import ConflictError
from repositories.json_repo import JsonFileRepository
from schemas import CropPreset, FarmDocument


@pytest.fixture()
def repo(tmp_path: Path) -> JsonFileRepository:
    return JsonFileRepository(tmp_path)


@pytest.fixture()
def client(repo: JsonFileRepository):
    app = create_app(repo=repo)
    app.config["TESTING"] = True
    return app.test_client()


def test_default_crops_seeded(client):
    res = client.get("/api/v1/crops")
    assert res.status_code == 200
    crops = res.get_json()["crops"]
    assert len(crops) >= 10
    assert any(c["id"] == "tomato" for c in crops)


def test_put_get_delete_farm_and_preserve_created_at(client):
    payload = {
        "name": "North Ridge",
        "defaultUnit": "ft",
        "tiles": [
            {
                "id": "tile_1",
                "x_m": 0.0,
                "y_m": 0.0,
                "width_m": 3.048,
                "height_m": 1.2192,
                "displayUnit": "ft",
                "status": "active",
            }
        ],
    }
    r1 = client.put("/api/v1/farms/north-ridge", json=payload)
    assert r1.status_code == 200
    d1 = r1.get_json()
    assert d1["revision"] == 1
    created_at = d1["createdAt"]

    payload["createdAt"] = "1999-01-01T00:00:00+00:00"
    payload["name"] = "North Ridge Updated"
    r2 = client.put("/api/v1/farms/north-ridge", json=payload)
    assert r2.status_code == 200
    d2 = r2.get_json()
    assert d2["revision"] == 2
    assert d2["createdAt"] == created_at

    r_list = client.get("/api/v1/farms")
    assert r_list.status_code == 200
    assert r_list.get_json()["farms"][0]["tileCount"] == 1

    r_del = client.delete("/api/v1/farms/north-ridge")
    assert r_del.status_code == 204
    assert client.get("/api/v1/farms/north-ridge").status_code == 404


def test_rejects_invalid_farm_id_and_json_array(client):
    r_bad_id = client.put("/api/v1/farms/bad..id", json={"name": "Bad"})
    assert r_bad_id.status_code == 400

    r_arr = client.put("/api/v1/farms/valid-id", json=[1, 2, 3])
    assert r_arr.status_code == 400


def test_optimistic_concurrency_if_match(client):
    client.put("/api/v1/farms/test-farm", json={"name": "V1"})
    r_conflict = client.put(
        "/api/v1/farms/test-farm",
        json={"name": "V2"},
        headers={"If-Match": "99"},
    )
    assert r_conflict.status_code == 409


def test_concurrent_saves_do_not_corrupt_json_or_lose_crops(repo: JsonFileRepository):
    def write_farm(i: int):
        doc = FarmDocument(id="concurrent-farm", name=f"Iter {i}")
        repo.save_farm(doc)

    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(write_farm, range(20)))

    final_doc = repo.get_farm("concurrent-farm")
    assert final_doc is not None
    assert final_doc.revision == 20

    def add_crop(i: int):
        repo.save_crop_preset(
            CropPreset(
                id=f"custom_{i}",
                name=f"Crop {i}",
                category="vegetable",
                iconId="openmoji:seedling",
                defaultColor="#1F7A4C",
                recommendedGap_m=0.3,
                defaultUnit="ft",
            )
        )

    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(add_crop, range(15)))

    ids = {c.id for c in repo.list_crop_presets()}
    for i in range(15):
        assert f"custom_{i}" in ids


def test_persists_default_tile_settings(client):
    payload = {
        "name": "Orchard",
        "defaultUnit": "m",
        "defaultTile": {
            "width_m": 6.0,
            "height_m": 2.0,
            "displayUnit": "m",
            "showCellIcons": True,
            "showDimensions": True,
            "showHeader": False,
        },
        "tiles": [],
    }
    res = client.put("/api/v1/farms/orchard", json=payload)
    assert res.status_code == 200
    saved = res.get_json()
    assert saved["defaultTile"] == {
        "width_m": 6.0,
        "height_m": 2.0,
        "displayUnit": "m",
        "showCellIcons": True,
        "showDimensions": True,
        "showHeader": False,
    }


def test_mongo_repository_seeds_crops_and_crud(monkeypatch):
    from app import resolve_storage_backend
    from repositories.cloud_stubs import MongoRepository
    from repositories.json_repo import DEFAULT_CROP_PRESETS

    class FakeCollection:
        def __init__(self):
            self.docs = []

        def create_index(self, *_args, **_kwargs):
            return "id_1"

        def estimated_document_count(self):
            return len(self.docs)

        def insert_many(self, items):
            self.docs.extend(dict(i) for i in items)

        def insert_one(self, item):
            self.docs.append(dict(item))

        def find_one(self, filt, _proj=None):
            for d in self.docs:
                if all(d.get(k) == v for k, v in filt.items()):
                    return {k: v for k, v in d.items() if k != "_id"}
            return None

        def replace_one(self, filt, doc, upsert=False):
            for idx, d in enumerate(self.docs):
                if all(d.get(k) == v for k, v in filt.items()):
                    self.docs[idx] = dict(doc)
                    return type("Res", (), {"matched_count": 1})()
            if upsert:
                self.docs.append(dict(doc))
            return type("Res", (), {"matched_count": 0})()

        def delete_one(self, filt):
            before = len(self.docs)
            self.docs = [d for d in self.docs if not all(d.get(k) == v for k, v in filt.items())]
            return type("Res", (), {"deleted_count": before - len(self.docs)})()

        def find(self, _filt=None, _proj=None):
            rows = [{k: v for k, v in d.items() if k != "_id"} for d in self.docs]

            class Cursor(list):
                def sort(self, key, _dir=1):
                    return sorted(self, key=lambda r: r.get(key, ""))

            return Cursor(rows)

    class FakeDB:
        def __init__(self):
            self.cols = {"farms": FakeCollection(), "crop_presets": FakeCollection()}

        def __getitem__(self, name):
            return self.cols[name]

    mongo_repo = MongoRepository(FakeDB(), default_crops=DEFAULT_CROP_PRESETS)
    assert len(mongo_repo.list_crop_presets()) == len(DEFAULT_CROP_PRESETS)

    saved1 = mongo_repo.save_farm(FarmDocument(id="atlas-farm", name="Atlas Plot"))
    assert saved1.revision == 1
    saved2 = mongo_repo.save_farm(FarmDocument(id="atlas-farm", name="Atlas Plot 2"))
    assert saved2.revision == 2
    assert mongo_repo.list_farms()[0]["id"] == "atlas-farm"
    assert mongo_repo.delete_farm("atlas-farm") is True

    monkeypatch.setenv("MONGODB_URI", "mongodb+srv://example")
    monkeypatch.delenv("STORAGE_BACKEND", raising=False)
    assert resolve_storage_backend() == "mongodb"


def test_persists_hex_spacing_pattern_and_preserves_legacy_defaults(client):
    payload = {
        "name": "Hex Test Farm",
        "defaultUnit": "ft",
        "tiles": [
            {
                "id": "hex_tile",
                "x_m": 0.0,
                "y_m": 0.0,
                "width_m": 3.048,
                "height_m": 1.2192,
                "displayUnit": "ft",
                "status": "active",
                "subdivision": {
                    "mode": "center_gap",
                    "gridCount": {"rows": 1, "cols": 1},
                    "centerGap": {
                        "gapX_m": 0.2286,
                        "gapY_m": 0.2286,
                        "displayUnit": "ft",
                        "edgeMarginMode": "half_gap",
                        "customMargin_m": 0.0,
                        "centerRemainder": True,
                        "pattern": "hex_auto_best",
                    },
                },
            }
        ],
    }
    res_put = client.put("/api/v1/farms/hex-farm", json=payload)
    assert res_put.status_code == 200
    saved = res_put.get_json()
    assert saved["tiles"][0]["subdivision"]["centerGap"]["pattern"] == "hex_auto_best"

    res_get = client.get("/api/v1/farms/hex-farm")
    assert res_get.status_code == 200
    assert (
        res_get.get_json()["tiles"][0]["subdivision"]["centerGap"]["pattern"]
        == "hex_auto_best"
    )


def test_persists_cell_overrides_on_tiles(client):
    payload = {
        "name": "Mixed Bed Farm",
        "defaultUnit": "ft",
        "tiles": [
            {
                "id": "mixed_tile",
                "x_m": 0.0,
                "y_m": 0.0,
                "width_m": 3.048,
                "height_m": 1.2192,
                "displayUnit": "ft",
                "status": "active",
                "cellOverrides": {
                    "0,0": {
                        "kind": "crop",
                        "label": "Sweet Basil",
                        "fillColor": "#ECF7F0",
                        "borderColor": "#1F7A4C",
                        "iconId": "openmoji:herb",
                    },
                    "1,2": {"kind": "void"},
                },
            }
        ],
    }
    res_put = client.put("/api/v1/farms/mixed-bed-farm", json=payload)
    assert res_put.status_code == 200
    saved_tile = res_put.get_json()["tiles"][0]
    assert saved_tile["cellOverrides"]["0,0"]["label"] == "Sweet Basil"
    assert saved_tile["cellOverrides"]["1,2"]["kind"] == "void"

    res_get = client.get("/api/v1/farms/mixed-bed-farm")
    assert res_get.status_code == 200
    fetched = res_get.get_json()["tiles"][0]
    assert fetched["cellOverrides"]["0,0"]["iconId"] == "openmoji:herb"
    assert fetched["cellOverrides"]["1,2"]["kind"] == "void"

