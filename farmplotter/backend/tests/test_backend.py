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
