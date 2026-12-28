# FarmPlotter Architecture & API Reference

FarmPlotter uses a split frontend/backend architecture: a React 19 + Konva interactive editor with client-side agronomic math and pure vector blueprint generation, paired with a Flask + Pydantic v2 persistence service supporting local atomic JSON storage and MongoDB Atlas.

---

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Frontend (React 19 + TypeScript + Vite + Design Language A)             │
│                                                                         │
│  FarmlandsHome ──► useFarmStore (Zustand + Zundo + localStorage cache)  │
│                         │                                               │
│         ┌───────────────┼───────────────────────┐                       │
│         ▼               ▼                       ▼                       │
│   FarmStage       Sidebars & Modals       blueprintLayout.ts            │
│   (react-konva)   ├── CropStudioSidebar   ├──► svgExporter.ts (SVG/Print)│
│   TileShape       ├── TileInspector (3-tab)└──► pdfExporter.ts (2p PDF)│
│   EdgeAddHandles  ├── BedGridPainterModal (+ bedPainter.ts)             │
│                   ├── CropCatalogModal (+ 1,036 cropCatalog.ts)         │
│                   ├── BedCalculatorsModal (+ agronomy.ts)               │
│                   └── DefaultTileModal / ExportModal / FeatureTour      │
└─────────────────────────┬───────────────────────────────────────────────┘
                          │ REST JSON (/api/v1 via Vite proxy or VITE_API_BASE_URL)
                          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Backend (Flask + Gunicorn + Pydantic v2)                                │
│                                                                         │
│  app.py (Routes) ──► FarmService ──► JsonFileRepository / MongoRepository│
│                                       ├── data/crops_catalog.json       │
│                                       └── data/farms/<farm_id>.json     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Frontend Architecture (`farmplotter/frontend/src`)

### State, Caching & Undo History (`store/useFarmStore.ts`)
- **Zustand + Zundo (`temporal`):** Undo/redo tracks `{ farm: state.farm }` with a 50-step limit and structural equality over `id`, `name`, `defaultUnit`, `defaultTile`, and `tiles` (including sparse `cellOverrides`).
- **Clean History Isolation:** Hydration (`openFarm`, `createFarm`) and server metadata write-backs (`revision`, `updatedAt`) run inside `withoutHistory(...)` (`temporal.pause()` / `resume()`) so background saves never pollute undo/redo stacks.
- **Instant Cached Startup & Offline Queue:** `initLoad` immediately reads `localStorage` (`farmplotter:farms:v1`) for 0 ms UI rendering while syncing remote backend state and flushing `farmplotter:pending_sync:v1` in the background.

### Geometry, Bed Painting & Agronomics
- **World Coordinates (`utils/geometry.ts`):** Coordinates (`x_m`, `y_m`), dimensions (`width_m`, `height_m`), and spacing (`gapX_m`, `gapY_m`, `customMargin_m`) are stored canonically in **meters**, while UI and exports convert to `displayUnit` (`m`, `cm`, `ft`, `in`).
- **Subdivision Solver (`computeSubdivision`):** Supports `grid_count` and `center_gap` (`square`, `hex_horizontal`, `hex_vertical`, `hex_auto_best`), always computes `spacingComparison` upfront across all patterns, and subtracts `kind: "void"` entries in `tile.cellOverrides` from `cellCount`.
- **Sparse Per-Cell Painting (`utils/bedPainter.ts`):** Pure immutable helpers manage `"row,col"` `CellOverride` stamps (`crop`, `void`, `reset`), row/column/box selections, 1-click companion patterns (`strips`, `ring`, `checker`, `lshape`), crop-group replacement, and mix summarization.
- **Agronomic Math (`utils/agronomy.ts`):** Soil compaction (`+10%` new fill), blend splits, bag weights, mulch volumes, EC/clay guardrails, drip laterals, GPM demand, runtime, elevation head loss, and zone counts.

### Shared Blueprint & Vector Export Pipeline
- **Shared Layout Engine (`utils/blueprintLayout.ts`):** Computes paper dimensions (`a4` / `letter`, `landscape` / `portrait`), metric scale bar, North arrow, cell/icon thresholds (`cellIconSize` down to `1.8 mm` cell dimensions, dot fallback below `1.8 mm` or `> 400` cells), per-cell override styling (`fillColor`, `borderColor`, `iconId`, `isVoid`), and `buildCropSummary()` (splitting mixed beds proportionally by cell area & plant count while excluding `void` cells).
- **`utils/svgExporter.ts`:** Renders single-sheet SVG (`farmLayoutToSVG`) with `<symbol>` + `<use>` crop icons inside `<defs>`, per-cell override polygons/rects, and optional inline summary legend. Used for Vector SVG export, Browser Print, and live modal previews.
- **`utils/pdfExporter.ts`:** `buildFarmPDFDoc()` passes `showLegend: false` to `computeBlueprintLayout()` so **Page 1** allocates full printable height to the farm plot down to a compact footer, while **Page 2** renders the full `jspdf-autotable` **Crop Legend & Planting Schedule** using `buildCropSummary(layout.visibleTiles)`.

### UI Components (`src/components/`)
- `home/FarmlandsHome.tsx` — Multi-farmland dashboard, search, creation modal, duplicate, delete confirmation, storage mode badge, and cold-start wake banner.
- `layout/TopCommandBar.tsx` — Unified single-row workspace bar (`Farmlands`, editable name, actionable `Saved` control, status filter pills, Undo/Redo, Settings, `Calculators`, `Field Mode`, `+ New Bed`, `Export`, `?` Tour) + mobile 2-row responsive header.
- `canvas/FarmStage.tsx`, `TileShape.tsx`, `EdgeAddHandles.tsx`, `tileTransform.ts` — Konva stage (`PIXELS_PER_METER = 40`), pinch/wheel zoom, snap grid, 4-edge neighbor handles, per-cell overrides & hex vertices, double-click Bed Grid Painter trigger, and Field Mode touch sheet.
- `panels/CropStudioSidebar.tsx` — Catalog trigger (`1,036` crops), Recent Icons, shared `BOTANICAL_SWATCHES` 2×5 presets, collapsible `Custom Color` picker, and Label Maker toggles.
- `panels/TileInspector.tsx` — Selected bed card (`Edit Bed Grid & Mix`, status pills, dimensions/unit), 3-tab inspector (`Spacing | Schedule | Neighbors`), live mixed-crop summary pills, and Farm Inventory Summary.
- `modals/BedGridPainterModal.tsx` — Zoomed SVG grid painter (`R`/`C` headers, freehand pointer painting, `Shift+Click` ranges, `Alt/Right-click` carve, curated farm chips + catalog search, color swatches, 1-click starters, crop swap, and atomic draft undo).
- `modals/CropCatalogModal.tsx` — Category/subcategory browser and keyword search across 1,036 bundled crops (`src/data/cropCatalog.ts`) plus 97 OpenMoji glyphs (`src/utils/cropIcons.ts`).
- `modals/BedCalculatorsModal.tsx` — Tabbed **Soil & Mulch** and **Drip Irrigation** calculators scoped to `This Bed` or `Whole Farm`.
- `modals/DefaultTileModal.tsx` & `ExportModal.tsx` — Plot/bed defaults and full-page PDF / SVG / PNG / Print export modal.
- `common/NumericInput.tsx`, `InfoTip.tsx` & `tour/FeatureTour.tsx` — Draft-buffered numeric input, accessible help popovers, and spotlight tour.

---

## Backend Architecture (`farmplotter/backend`)

### Schemas (`schemas.py`)
- **`FarmDocument`:** `id` (`^[A-Za-z0-9_-]{1,64}$`), `schemaVersion` (`"1.0.0"`), `name`, `defaultUnit`, optional `defaultTile` (`DefaultTileSettings`), `revision`, `createdAt`, `updatedAt`, and `tiles` (`list[TileModel]`).
- **`TileModel`:** Spatial coordinates in meters, `displayUnit`, `status` (`"active" | "planned"`), optional planting/harvest ISO dates & notes, `subdivision` (`grid_count` or `center_gap` with `pattern`), `style` (`TileStyle`), and optional sparse `cellOverrides` (`dict[str, CellOverride]`, where `CellOverride` has `kind: "crop" | "void"` and optional crop styling).

### Repository & Persistence (`repositories/`)
- **`JsonFileRepository` (`repositories/json_repo.py`):** Per-file `FileLock` and atomic `*.json.tmp` → `os.replace` writes in `FARM_DATA_DIR` (defaults to `farmplotter/backend/data`).
- **`MongoRepository` (`repositories/cloud_stubs.py`):** Production MongoDB Atlas driver adapter selected automatically when `MONGODB_URI` or `STORAGE_BACKEND=mongodb` is configured.
- Preserves original `createdAt` across updates, increments `revision` monotonically, and supports optimistic concurrency checks via `If-Match` (`409 Conflict`).

---

## REST API Reference

Base URL: `/api/v1`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Health check and active `STORAGE_BACKEND` (`json` or `mongodb`) |
| `GET` | `/api/v1/farms` | List saved farmland summaries (`id`, `name`, `updatedAt`, `tileCount`) |
| `GET` | `/api/v1/farms/<farm_id>` | Fetch full `FarmDocument` (`404` if missing) |
| `PUT` | `/api/v1/farms/<farm_id>` | Validate and save/update `FarmDocument` (optional `If-Match` revision check) |
| `DELETE` | `/api/v1/farms/<farm_id>` | Delete a farmland (`204` on success, `404` if missing) |
| `GET` | `/api/v1/crops` | List seeded and custom crop presets (`crops_catalog.json`) |
| `POST` | `/api/v1/crops` | Validate and upsert a `CropPreset` |

---

## Verification & Testing

- **Backend (`farmplotter/backend/tests/test_backend.py`):** Tests crop seeding, farm CRUD + `createdAt`/`revision` preservation, invalid ID/payload rejection, optimistic concurrency (`If-Match`), concurrent multi-threaded saves, `defaultTile` persistence, `MongoRepository` CRUD, hex `pattern` persistence, and `cellOverrides` round-trip persistence.
- **Frontend (`farmplotter/frontend/src/**/*.test.ts`):** Vitest unit tests cover geometry & hex comparison (`geometry.test.ts`), bed grid painting & crop swap (`bedPainter.test.ts`), soil/drip agronomy formulas (`agronomy.test.ts`), crop catalog integrity (`cropCatalog.test.ts`), API client retry (`farmClient.test.ts`), Konva transform helpers (`TileShape.test.ts`), Zustand/Zundo undo-redo & cached sync (`useFarmStore.test.ts`), and SVG/PDF mixed-bed exports (`svgExporter.test.ts`, `pdfExporter.test.ts`).
