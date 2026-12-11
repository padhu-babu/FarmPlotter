# FarmPlotter Architecture & API Reference

FarmPlotter uses a split frontend/backend architecture: a React + Konva interactive editor with pure client-side vector blueprint rendering, backed by a lightweight Flask + Pydantic v2 JSON persistence service.

---

## System Overview

```text
┌───────────────────────────────────────────────────────────────────────┐
│ Frontend (React 19 + TypeScript + Vite)                               │
│                                                                       │
│  FarmlandsHome ──► useFarmStore (Zustand + Zundo temporal history)    │
│                         │                                             │
│         ┌───────────────┼───────────────────┐                         │
│         ▼               ▼                   ▼                         │
│   FarmStage       Sidebars & Modals   blueprintLayout.ts              │
│   (react-konva)   (CropStudio,        ├──► svgExporter.ts (Preview/SVG)│
│                    TileInspector,     └──► pdfExporter.ts (jsPDF/Table)│
│                    DefaultTileModal)                                  │
└─────────────────────────┬─────────────────────────────────────────────┘
                          │ REST JSON (/api/v1 via Vite proxy)
                          ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Backend (Flask + Pydantic v2 + FileLock)                              │
│                                                                       │
│  app.py (Routes) ──► FarmService ──► JsonFileRepository               │
│                                       ├── data/crops_catalog.json     │
│                                       └── data/farms/<farm_id>.json   │
└───────────────────────────────────────────────────────────────────────┘
```

---

## Frontend Architecture (`farmplotter/frontend/src`)

### State & History (`store/useFarmStore.ts`)
- **Zustand + Zundo (`temporal`):** Undo/redo tracks `{ farm: state.farm }` with a 50-step limit and a structural `equality` comparator over `id`, `name`, `defaultUnit`, `defaultTile`, and `tiles`.
- **Clean History Isolation:** Hydration (`openFarm`, `createFarm`) and server metadata write-backs (`revision`, `updatedAt` after autosave or manual `saveNow()`) execute inside `withoutHistory(...)` (`temporal.pause()` / `resume()`) so saving never pollutes undo history or clears redo `futureStates`.
- **Persistence & Offline Resilience:** Edits in the editor trigger a 600ms debounced `PUT /api/v1/farms/<id>`, with an immediate `saveNow()` trigger for the Save button and `localStorage` (`farmplotter:farms:v1`) fallback when offline.

### Shared Canvas & Export Geometry
- **World Coordinates (`utils/geometry.ts`):** All bed positions (`x_m`, `y_m`), sizes (`width_m`, `height_m`), and gaps (`gapX_m`, `gapY_m`, `customMargin_m`) are stored canonically in **meters**, while UI and exports convert to each tile's `displayUnit` (`m`, `cm`, `ft`, `in`).
- **Subdivision Solver (`computeSubdivision`):** Supports both `grid_count` (`rows × cols`) and `center_gap` (computing capacity, cell positions, remainder dimensions, and optional centered remainder offset).
- **Shared Blueprint Layout (`utils/blueprintLayout.ts`):** Computes paper geometry (`a4` / `letter`, `portrait` / `landscape`), world-to-mm scaling, metric scale bar, North compass position, per-tile cell/icon thresholds (`cellIconSize` down to `1.8 mm` cell dimensions, fallback to dots below `1.8 mm` or `> 400` cells), and `buildCropSummary()` legend rows.
  - **`utils/svgExporter.ts`:** Renders the layout into vector XML using reusable `<symbol>` + `<use>` OpenMoji crop icon definitions inside `<defs>`. Used by the Export Modal live preview, `.svg` download, and `@media print` view.
  - **`utils/pdfExporter.ts`:** `buildFarmPDFDoc()` renders Page 1 using `jsPDF` vector primitives (plus pre-rasterized PNG crop icons cached per `(iconId, opacity)` alias) and renders Page 2 with `jspdf-autotable`, drawing matching color/dashed swatches in column 0 via `didDrawCell`.

### UI Components
- `components/home/FarmlandsHome.tsx` — Project list, search, creation modal, duplicate, and delete confirmation.
- `components/layout/TopCommandBar.tsx` — Navigation, farm rename, explicit save + status badge, filters, unit toggle, undo/redo, default tile settings trigger, `+ New Tile`, export trigger, and tour trigger.
- `components/canvas/FarmStage.tsx`, `TileShape.tsx`, `EdgeAddHandles.tsx` — Konva canvas (`PIXELS_PER_METER = 40`), drag/resize snapping, overlap highlight, and 4-edge neighbor handles with ghost previews sized to `defaultTile`.
- `components/panels/CropStudioSidebar.tsx` & `TileInspector.tsx` — Icon search, hex/swatch color picker (active for both `active` and `planned` beds), label maker (`showCellIcons`, `showDimensions`, `showHeader`), and subdivision/neighbor controls.
- `components/common/NumericInput.tsx` — Draft-buffered numeric `<input>` allowing free clearing, `0`, and decimals without mid-keystroke clamping.
- `components/modals/DefaultTileModal.tsx` & `ExportModal.tsx` — Modals for bed defaults and blueprint exports.
- `components/tour/FeatureTour.tsx` — Spotlight overlay driven by `[data-tour="..."]` attributes across both Home and Editor views.

---

## Backend Architecture (`farmplotter/backend`)

### Schemas (`schemas.py`)
- **`FarmDocument`:** `id` (`^[A-Za-z0-9_-]{1,64}$`), `schemaVersion` (`"1.0.0"`), `name`, `defaultUnit`, optional `defaultTile` (`DefaultTileSettings`), `revision`, `createdAt`, `updatedAt`, and `tiles` (`list[TileModel]`).
- **`TileModel`:** Spatial coordinates in meters, `displayUnit`, `status` (`"active" | "planned"`), optional planting/harvest ISO dates, `subdivision` (`grid_count` or `center_gap`), and `style` (`fillColor`, `borderColor`, `label`, `variety`, `iconId`, `labelFontSize`, `showCellIcons`, `showDimensions`, `showHeader`).

### Repository & Persistence (`repositories/json_repo.py`)
- Uses `FileLock` per file and atomic `*.json.tmp` → `os.replace` writes to prevent corruption under concurrent requests.
- Preserves original `createdAt` across updates and monotonically increments `revision` on every save, supporting optional optimistic concurrency via the HTTP `If-Match` header (`409 Conflict` on mismatch).
- `repositories/base.py` defines `FarmRepository`, with `repositories/cloud_stubs.py` reserved for swapping `STORAGE_BACKEND` to Firestore or MongoDB.

---

## REST API Reference

Base URL: `/api/v1`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Health check and active `STORAGE_BACKEND` |
| `GET` | `/api/v1/farms` | List saved farmland summaries (`id`, `name`, `updatedAt`, `tileCount`) |
| `GET` | `/api/v1/farms/<farm_id>` | Fetch full `FarmDocument` (`404` if missing) |
| `PUT` | `/api/v1/farms/<farm_id>` | Validate and save/update `FarmDocument` (optional `If-Match` revision check) |
| `DELETE` | `/api/v1/farms/<farm_id>` | Delete a farmland (`204` on success, `404` if missing) |
| `GET` | `/api/v1/crops` | List seeded and custom crop presets (`crops_catalog.json`) |
| `POST` | `/api/v1/crops` | Validate and upsert a `CropPreset` |

---

## Verification & Testing

- **Backend (`farmplotter/backend/tests/test_backend.py`):** Tests crop seeding, farm CRUD + `createdAt`/`revision` preservation, invalid ID/payload rejection, optimistic concurrency (`If-Match`), concurrent multi-threaded saves, and `defaultTile` persistence.
- **Frontend (`*.test.ts`):** Vitest unit tests cover geometry/subdivision math (`geometry.test.ts`), Konva transform helpers (`TileShape.test.ts`), Zustand/Zundo undo-redo + multi-farmland + default tile state (`useFarmStore.test.ts`), and SVG/PDF blueprint rendering (`svgExporter.test.ts`, `pdfExporter.test.ts`).
