# FarmPlotter (Farm Layout Engine)

An interactive 2D farmland planning and crop layout application for designing raised beds, orchard blocks, intercropped polycultures, and garden plots with real-world dimensions, hexagonal & grid plant packing, agronomic soil/drip calculators, and print-ready vector blueprints.

![FarmPlotter Workspace Editor](docs/images/workspace-editor.png)

## Key Features

- **Multi-Farmland Projects Home:** Manage multiple farmland layouts from a project dashboard—search, create, open, duplicate, or delete farmlands. Cached farmlands render immediately while cloud sync runs in the background, with a live storage status badge (`Cloud Service`, `Backend Service`, or `Local Storage`).
- **Interactive 2D Canvas:** Drag, resize, zoom, snap to grid, and add neighboring beds via north/south/east/west `+` edge handles with live ghost previews.
- **Bed Grid Painter (Multi-Crop & Non-Rectangular Carving):** Double-click any bed (or press `E` / `Enter` / click **Edit Bed Grid & Mix**) to paint individual cells, fill entire rows/columns (`R1..Rn` / `C1..Cn`), drag freehand across square or hexagonal cells, apply 1-click companion patterns (`Row Strips`, `Border Ring`, `Checker`, `L-Shape Bed`), bulk-swap crops, or carve **`Path / Void`** cutouts inside a single rectangular bed.
- **1,036-Crop & Infrastructure Catalog:** Search categorized vegetables, fruits, herbs, grains, nuts/trees, flowers, cover crops, livestock/bees, and farm structures (`CropCatalogModal`), plus **Recent Icons**, **2×5 Botanical Color Presets**, collapsible **Custom Color** picker, and label/icon visibility toggles for both **Active** and **Planned** beds.
- **Hexagonal Packing & Plant Spacing:** Switch between **Row × Col** grids and **Plant Spacing** (`Square`, `Hex-H`, `Hex-V`, `Auto`) with upfront plant-count comparisons and hexagonal polygon rendering.
- **Soil, Mulch & Drip Irrigation Calculators:** Calculate topsoil/compost/aeration volumes, bag counts, wood mulch, drip lateral tubing, GPM flow demand, watering runtime, and zone splits for a selected bed or the whole farm.
- **Field Mode & Mobile Split-Sheet UI:** Lock canvas geometry for on-farm inspections (`Field Mode` with large `≥48 px` quick actions), or edit styles and inspect beds on mobile/tablet inside a split-screen sheet that keeps your live plot visible above.
- **Plot & Default Bed Settings:** Configure global plot summary unit, default new bed unit/width/height, and default display toggles once—inherited by **+ New Bed**, canvas **`+` handles**, and **Neighbors**.
- **Undo / Redo & Explicit Save:** Full 50-step layout history (`Ctrl/Cmd + Z`, `Ctrl/Cmd + Y`), automatic debounced persistence, offline `localStorage` fallback, and a rectangular actionable **Save** control (`Saved` → `Saved Now`).
- **Print-Ready Vector Blueprints:** Live preview with **Print-Ready PDF** (Page 1 dedicated 100% to the farm layout map with scale bar, North arrow, mixed cell colors/icons, and carved voids; Page 2 containing the full **Crop Legend & Planting Schedule** table), **Vector SVG**, **High-Res PNG**, and **Browser Print**.
- **On-Demand Feature Tour:** Click **`?`** in the header of either Farmlands Home or the Workspace Editor for an interactive walkthrough.

| Farmlands Home | Bed Grid Painter |
| :---: | :---: |
| ![Farmlands Home](docs/images/farmlands-home.png) | ![Bed Grid Painter Modal](docs/images/bed-grid-painter.png) |

## Repository Structure

```text
farm-layout-engine/
├── CHANGELOG.md
├── README.md
├── render.yaml                           # Render backend deployment blueprint
├── docs/
│   ├── agronomy-and-field-guide.md       # Hex packing math, soil/drip inputs & Field Mode guide
│   ├── architecture.md                   # System architecture, export pipeline, schemas & API
│   ├── deployment.md                     # Vercel + Render + MongoDB Atlas setup guide
│   ├── user-guide.md                     # Illustrated walkthrough of every feature & shortcut
│   └── images/                           # Live application screenshots
├── farmplotter/
│   ├── README.md                         # Quick local commands
│   ├── backend/
│   │   ├── app.py                        # Flask REST API (/api/v1/...)
│   │   ├── wsgi.py                       # Production Gunicorn WSGI entry point
│   │   ├── schemas.py                    # Pydantic v2 models (FarmDocument, TileModel, CellOverride, DefaultTileSettings)
│   │   ├── requirements.txt
│   │   ├── data/                         # Local JSON storage (crops_catalog.json & farms/*.json)
│   │   ├── repositories/                 # FarmRepository interface, FileLock JSON store & MongoRepository
│   │   ├── services/                     # Business service layer
│   │   └── tests/                        # Backend pytest suite
│   └── frontend/
│       ├── index.html
│       ├── package.json
│       ├── vercel.json                   # Vercel SPA routing config
│       ├── vite.config.ts                # Vite dev server + /api proxy to Flask (:5000)
│       └── src/
│           ├── App.tsx                   # View router, global shortcuts & mobile split-sheet layout
│           ├── api/                      # REST client (farmClient.ts)
│           ├── data/                     # Bundled 1,036-crop & structure catalog (cropCatalog.ts)
│           ├── components/
│           │   ├── canvas/               # FarmStage, TileShape (mixed cells & hex polygons), EdgeAddHandles
│           │   ├── common/               # NumericInput & InfoTip popovers
│           │   ├── home/                 # Multi-farmland dashboard (FarmlandsHome.tsx)
│           │   ├── layout/               # TopCommandBar (Design Language A)
│           │   ├── modals/               # BedGridPainterModal, CropCatalogModal, BedCalculatorsModal, DefaultTileModal, ExportModal
│           │   ├── panels/               # CropStudioSidebar & 3-Tab TileInspector (Spacing | Schedule | Neighbors)
│           │   └── tour/                 # Spotlighted FeatureTour overlay
│           ├── store/                    # Zustand + Zundo temporal history & instant cache/sync (useFarmStore.ts)
│           ├── types/                    # TypeScript domain types (farm.ts)
│           └── utils/                    # Geometry math, agronomy calcs, bed painter helpers, OpenMoji icons, SVG/PDF exporters
└── research/                             # Design research notes & specifications
```

## Quick Start

### Prerequisites
- **Python 3.9+** (with virtual environment in `farmplotter/backend/.venv` or your own venv)
- **Node.js 18+** and `npm`

### 1. Start the Backend (Port 5000)

```bash
cd farmplotter/backend
.venv/bin/python3 -m flask --app app run --port 5000
```

*(If creating a fresh virtual environment, install dependencies with `pip install -r requirements.txt`.)*

### 2. Start the Frontend (Port 5173)

```bash
cd farmplotter/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests directly to `http://127.0.0.1:5000`.

### 3. Run Tests & Production Build

```bash
# Backend tests (pytest)
farmplotter/backend/.venv/bin/pytest farmplotter/backend/tests -v

# Frontend unit tests (vitest)
npm --prefix farmplotter/frontend test

# Frontend TypeScript check & production bundle
npm --prefix farmplotter/frontend run build
```

## Documentation

- **[User Guide](docs/user-guide.md)** — Walkthrough of Farmlands Home, Workspace Editor, Bed Grid Painter, Crop Catalog, Spacing/Schedule/Neighbors Inspector, Agronomic Calculators, Exports, and shortcuts.
- **[Agronomic Spacing, Calculators & Field Mode Guide](docs/agronomy-and-field-guide.md)** — Plain-English guide to hexagonal yield packing, soil & mulch mixes, drip hydraulics, and glove-friendly Field Mode.
- **[Architecture & API Reference](docs/architecture.md)** — System architecture, state/history & offline cache sync, mixed-bed export pipeline, Pydantic schemas, and REST endpoints.
- **[Free Cloud Deployment Guide](docs/deployment.md)** — Step-by-step setup for **Vercel (Frontend) + Render (Backend) + MongoDB Atlas (Database)**.
