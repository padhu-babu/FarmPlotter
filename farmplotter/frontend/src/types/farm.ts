export type LengthUnit = "m" | "cm" | "ft" | "in";
export type TileStatus = "active" | "planned";
export type EdgeDirection = "north" | "south" | "east" | "west";
export type EdgeAlignment = "start" | "center" | "end";
export type SubdivisionMode = "grid_count" | "center_gap";
export type SpacingPattern =
  | "square"
  | "hex_horizontal"
  | "hex_vertical"
  | "hex_auto_best";
export type EdgeMarginMode = "half_gap" | "custom";
export type ViewFilter = "all" | "active" | "planned";

export interface GridCountConfig {
  rows: number;
  cols: number;
}

export interface CenterGapConfig {
  gapX_m: number;
  gapY_m: number;
  displayUnit: LengthUnit;
  edgeMarginMode: EdgeMarginMode;
  customMargin_m: number;
  centerRemainder: boolean;
  pattern?: SpacingPattern;
}

export interface SubdivisionConfig {
  mode: SubdivisionMode;
  gridCount: GridCountConfig;
  centerGap: CenterGapConfig;
}

export interface CellOverride {
  kind: "crop" | "void";
  label?: string;
  fillColor?: string;
  borderColor?: string;
  iconId?: string;
}

export interface TileStyle {
  fillColor: string;
  borderColor: string;
  label: string;
  variety?: string;
  iconId?: string;
  labelFontSize: "sm" | "md" | "lg";
  showCellIcons: boolean;
  showDimensions: boolean;
  showHeader?: boolean;
}

export interface Tile {
  id: string;
  x_m: number;
  y_m: number;
  width_m: number;
  height_m: number;
  displayUnit: LengthUnit;
  status: TileStatus;
  cropPresetId?: string;
  plantedAt?: string;
  expectedHarvestAt?: string;
  notes?: string;
  subdivision: SubdivisionConfig;
  style: TileStyle;
  cellOverrides?: Record<string, CellOverride>;
}

export interface CropPreset {
  id: string;
  name: string;
  category: "vegetable" | "fruit" | "herb" | "structure";
  iconId: string;
  defaultColor: string;
  recommendedGap_m: number;
  defaultUnit: LengthUnit;
}

export interface DefaultTileSettings {
  width_m: number;
  height_m: number;
  displayUnit: LengthUnit;
  showCellIcons?: boolean;
  showDimensions?: boolean;
  showHeader?: boolean;
}

export interface FarmSummaryItem {
  id: string;
  name: string;
  updatedAt?: string;
  tileCount: number;
}

export interface FarmDocument {
  id: string;
  schemaVersion: "1.0.0";
  name: string;
  defaultUnit: LengthUnit;
  defaultTile?: DefaultTileSettings;
  revision: number;
  createdAt: string;
  updatedAt: string;
  tiles: Tile[];
}
