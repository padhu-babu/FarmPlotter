from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

from flask import Flask, jsonify, request
from flask_cors import CORS
from pydantic import ValidationError
from werkzeug.exceptions import BadRequest

from repositories.base import ConflictError, FarmRepository
from repositories.cloud_stubs import build_mongo_repository
from repositories.json_repo import DEFAULT_CROP_PRESETS, JsonFileRepository
from schemas import CropPreset, FarmDocument, SAFE_ID_RE
from services.farm_service import FarmService


def resolve_storage_backend() -> str:
    explicit = os.getenv("STORAGE_BACKEND", "").strip().lower()
    if explicit:
        return explicit
    return "mongodb" if os.getenv("MONGODB_URI") else "json"


def build_repository() -> FarmRepository:
    backend = resolve_storage_backend()
    if backend == "json":
        default_dir = Path(__file__).resolve().parent / "data"
        return JsonFileRepository(os.getenv("FARM_DATA_DIR", str(default_dir)))
    if backend in ("mongo", "mongodb"):
        uri = os.getenv("MONGODB_URI", "").strip()
        if not uri:
            raise RuntimeError("MONGODB_URI must be set when STORAGE_BACKEND=mongodb")
        db_name = os.getenv("MONGODB_DB", "farmplotter").strip() or "farmplotter"
        return build_mongo_repository(
            uri, db_name=db_name, default_crops=DEFAULT_CROP_PRESETS
        )
    raise RuntimeError(f"Unsupported STORAGE_BACKEND={backend!r}. Use 'json' or 'mongodb'.")


def _resolve_cors_origins() -> str | list[str]:
    raw = os.getenv("FRONTEND_ORIGINS", "*").strip()
    if not raw or raw == "*":
        return "*"
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _parse_json_object() -> Optional[dict]:
    try:
        payload = request.get_json(force=True)
    except BadRequest:
        return None
    if payload is None:
        return {}
    if not isinstance(payload, dict):
        return None
    return payload


def create_app(repo: Optional[FarmRepository] = None) -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": _resolve_cors_origins()}})
    service = FarmService(repo or build_repository())

    @app.get("/api/v1/health")
    def health():
        return jsonify({"status": "ok", "storage": resolve_storage_backend()})

    @app.get("/api/v1/farms")
    def list_farms():
        return jsonify({"farms": service.list_farms()})

    @app.get("/api/v1/farms/<farm_id>")
    def get_farm(farm_id: str):
        if not SAFE_ID_RE.fullmatch(farm_id):
            return jsonify({"error": "Invalid farm_id"}), 400
        farm = service.get_farm(farm_id)
        if not farm:
            return jsonify({"error": "Farm not found"}), 404
        return jsonify(farm.model_dump(mode="json"))

    @app.put("/api/v1/farms/<farm_id>")
    def put_farm(farm_id: str):
        if not SAFE_ID_RE.fullmatch(farm_id):
            return jsonify({"error": "Invalid farm_id"}), 400
        payload = _parse_json_object()
        if payload is None:
            return jsonify({"error": "Request body must be a JSON object"}), 400

        expected_rev: Optional[int] = None
        if_match = request.headers.get("If-Match")
        if if_match:
            try:
                expected_rev = int(if_match.strip('"'))
            except ValueError:
                return jsonify({"error": "Invalid If-Match revision header"}), 400

        try:
            payload = {**payload, "id": farm_id}
            farm = FarmDocument.model_validate(payload)
        except ValidationError as exc:
            return jsonify({"error": "Validation failed", "details": exc.errors()}), 400

        try:
            saved = service.save_farm(farm, expected_revision=expected_rev)
        except ConflictError as exc:
            return jsonify({"error": str(exc)}), 409
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        return jsonify(saved.model_dump(mode="json")), 200

    @app.delete("/api/v1/farms/<farm_id>")
    def delete_farm(farm_id: str):
        if not SAFE_ID_RE.fullmatch(farm_id):
            return jsonify({"error": "Invalid farm_id"}), 400
        if not service.delete_farm(farm_id):
            return jsonify({"error": "Farm not found"}), 404
        return "", 204

    @app.get("/api/v1/crops")
    def list_crops():
        return jsonify(
            {"crops": [c.model_dump(mode="json") for c in service.list_crop_presets()]}
        )

    @app.post("/api/v1/crops")
    def upsert_crop():
        payload = _parse_json_object()
        if payload is None:
            return jsonify({"error": "Request body must be a JSON object"}), 400
        try:
            preset = CropPreset.model_validate(payload)
        except ValidationError as exc:
            return jsonify({"error": "Validation failed", "details": exc.errors()}), 400
        saved = service.save_crop_preset(preset)
        return jsonify(saved.model_dump(mode="json")), 201

    return app


if __name__ == "__main__":
    create_app().run(host="0.0.0.0", port=5000, debug=True)
