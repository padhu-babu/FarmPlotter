from __future__ import annotations

from datetime import datetime, timezone
import re
from typing import Literal, Optional

from pydantic import BaseModel, Field

LengthUnit = Literal["m", "cm", "ft", "in"]
TileStatus = Literal["active", "planned"]
SubdivisionMode = Literal["grid_count", "center_gap"]
SpacingPattern = Literal["square", "hex_horizontal", "hex_vertical", "hex_auto_best"]
EdgeMarginMode = Literal["half_gap", "custom"]
CropCategory = Literal["vegetable", "fruit", "herb", "structure"]

SAFE_ID_PATTERN = r"^[A-Za-z0-9_-]{1,64}$"
SAFE_ID_RE = re.compile(SAFE_ID_PATTERN)
ISO_DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"


class GridCountConfig(BaseModel):
    rows: int = Field(default=2, ge=1, le=200)
    cols: int = Field(default=4, ge=1, le=200)


class CenterGapConfig(BaseModel):
    gapX_m: float = Field(default=0.4572, gt=0.01, le=100.0)
    gapY_m: float = Field(default=0.4572, gt=0.01, le=100.0)
    displayUnit: LengthUnit = "ft"
    edgeMarginMode: EdgeMarginMode = "half_gap"
    customMargin_m: float = Field(default=0.0, ge=0.0, le=50.0)
    centerRemainder: bool = True
    pattern: SpacingPattern = "square"


class SubdivisionConfig(BaseModel):
    mode: SubdivisionMode = "center_gap"
    gridCount: GridCountConfig = Field(default_factory=GridCountConfig)
    centerGap: CenterGapConfig = Field(default_factory=CenterGapConfig)


class CellOverride(BaseModel):
    kind: Literal["crop", "void"] = "crop"
    label: Optional[str] = Field(default=None, max_length=80)
    fillColor: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    borderColor: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    iconId: Optional[str] = Field(default=None, max_length=100)


class TileStyle(BaseModel):
    fillColor: str = Field(default="#ECF7F0", pattern=r"^#[0-9A-Fa-f]{6}$")
    borderColor: str = Field(default="#1F7A4C", pattern=r"^#[0-9A-Fa-f]{6}$")
    label: str = Field(default="New Plot", max_length=80)
    variety: Optional[str] = Field(default=None, max_length=80)
    iconId: Optional[str] = Field(default="openmoji:seedling", max_length=100)
    labelFontSize: Literal["sm", "md", "lg"] = "md"
    showCellIcons: bool = True
    showDimensions: bool = True
    showHeader: bool = True


class TileModel(BaseModel):
    id: str = Field(pattern=SAFE_ID_PATTERN)
    x_m: float
    y_m: float
    width_m: float = Field(gt=0.01, le=5000.0)
    height_m: float = Field(gt=0.01, le=5000.0)
    displayUnit: LengthUnit = "ft"
    status: TileStatus = "planned"
    cropPresetId: Optional[str] = Field(default=None, max_length=64)
    plantedAt: Optional[str] = Field(default=None, pattern=ISO_DATE_PATTERN)
    expectedHarvestAt: Optional[str] = Field(default=None, pattern=ISO_DATE_PATTERN)
    notes: Optional[str] = Field(default=None, max_length=500)
    subdivision: SubdivisionConfig = Field(default_factory=SubdivisionConfig)
    style: TileStyle = Field(default_factory=TileStyle)
    cellOverrides: Optional[dict[str, CellOverride]] = None


class CropPreset(BaseModel):
    id: str = Field(pattern=SAFE_ID_PATTERN)
    name: str = Field(min_length=1, max_length=80)
    category: CropCategory
    iconId: str = Field(min_length=1, max_length=100)
    defaultColor: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    recommendedGap_m: float = Field(gt=0.01, le=100.0)
    defaultUnit: LengthUnit = "ft"


class DefaultTileSettings(BaseModel):
    width_m: float = Field(default=3.048, gt=0.01, le=5000.0)
    height_m: float = Field(default=1.2192, gt=0.01, le=5000.0)
    displayUnit: LengthUnit = "ft"
    showCellIcons: bool = True
    showDimensions: bool = True
    showHeader: bool = True


class FarmDocument(BaseModel):
    id: str = Field(pattern=SAFE_ID_PATTERN)
    schemaVersion: Literal["1.0.0"] = "1.0.0"
    name: str = Field(min_length=1, max_length=120)
    defaultUnit: LengthUnit = "ft"
    defaultTile: Optional[DefaultTileSettings] = None
    revision: int = Field(default=1, ge=1)
    createdAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updatedAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    tiles: list[TileModel] = Field(default_factory=list)
