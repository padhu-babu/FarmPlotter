# FarmPlotter (Farm Layout Engine)

An interactive 2D farmland planning and crop layout application for designing raised beds, orchard blocks, and garden plots with real-world dimensions, automatic plant spacing, and print-ready vector blueprints.

![FarmPlotter Workspace Editor](docs/images/workspace-editor.png)

## Features

- **Multi-Farmland Projects Home:** Manage multiple farmland layouts from a project dashboard—search, create, open, duplicate, or delete farmlands.
- **Interactive 2D Canvas:** Drag, resize, zoom, snap to grid, and add neighboring beds directly via north/south/east/west `+` edge handles with live ghost previews.
- **Dual-Mode Plant Subdivision:** Calculate plant counts either by explicit **Row × Col** grids or exact plant-to-plant **Center Gap** spacing (`ft`, `m`, `in`, `cm`) with edge margin and remainder controls.
- **Crop & Style Studio:** Search categorized OpenMoji crop icons, customize **Border** and **Fill** colors for both **Active** and **Planned** beds, edit bed titles/varieties, and toggle cell icons, dimensions, and header visibility.
- **Default Tile Settings:** Configure default width, height, dimension unit, and display toggles once—applied automatically to **+ New Tile**, canvas **`+` handles**, and right-side neighbor buttons.
- **Undo / Redo & Explicit Save:** Full 50-step layout history (`Ctrl+Z` / `Ctrl+Y`), automatic debounced saving, offline local fallback, and an explicit Save button with live status confirmation.
- **Print-Ready Vector Exports:** Live WYSIWYG blueprint preview with **Print-Ready Vector PDF** (scale bar, North arrow, cell crop icons, and a Page 2 **Crop Legend & Planting Schedule** with color swatches), **Vector SVG**, **High-Res PNG**, and **Browser Print**.
- **On-Demand Feature Tour:** Click the `?` **Tour** button on either the Farmlands Home or Workspace Editor for a guided walkthrough.

![Farmlands Home Screen](docs/images/farmlands-home.png)

## Repository Structure

```text
farm-layout-engine/
├── README.md
├── docs/
│   ├── architecture.md               # Technical design, export pipeline & API reference
│   ├── user-guide.md                 # Visual walkthrough of all features & shortcuts
│   └── images/                       # Live application screenshots
├── farmplotter/
│   ├── README.md                     # Quick run commands inside farmplotter/
│   ├── backend/
│   │   ├── app.py                    # Flask REST API (/api/v1/...)
│   │   ├── schemas.py                # Pydantic v2 models (FarmDocument, TileModel, DefaultTileSettings)
│   │   ├── requirements.txt
│   │   ├── data/                     # Local JSON storage (crops_catalog.json & farms/*.json)
│   │   ├── repositories/             # Repository interface, atomic JSON store & cloud stubs
│   │   ├── services/                 # Business service layer
│   │   └── tests/                    # Backend pytest suite
│   └── frontend/
│       ├── index.html
│       ├── package.json
│       ├── vite.config.ts            # Vite dev server + /api proxy to Flask (:5000)
│       └── src/
│           ├── App.tsx               # View router (FarmlandsHome / Editor) & keyboard shortcuts
│           ├── api/                  # REST client (farmClient.ts)
│           ├── components/
│           │   ├── canvas/           # Konva FarmStage, TileShape, EdgeAddHandles, transforms
│           │   ├── common/           # Reusable NumericInput supporting free typing & 0
│           │   ├── home/             # Multi-farmland projects dashboard (FarmlandsHome.tsx)
│           │   ├── layout/           # TopCommandBar (Save, Undo/Redo, Units, Defaults, Tour)
│           │   ├── modals/           # ExportModal & DefaultTileModal
│           │   ├── panels/           # CropStudioSidebar & TileInspector
│           │   └── tour/             # Spotlighted FeatureTour overlay
│           ├── store/                # Zustand + Zundo temporal state & persistence (useFarmStore.ts)
│           ├── types/                # TypeScript domain types (farm.ts)
│           └── utils/                # Geometry math, OpenMoji icons, SVG/PDF blueprint exporters
└── research/                         # Original architecture notes, prompt & design renders
```

## Quick Start

### Prerequisites
- **Python 3.9+** (with the virtual environment in `farmplotter/backend/.venv` or your own venv)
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

- **[User Guide](docs/user-guide.md)** — Walkthrough of Farmlands Home, Canvas editing, Crop & Style Studio, Default Tile Settings, Feature Tour, Blueprint Exports, and keyboard shortcuts.
- **[Architecture & API Reference](docs/architecture.md)** — System architecture, state/undo design, shared SVG/PDF blueprint pipeline, Pydantic schemas, and REST API endpoints.
- **[Free Cloud Deployment Guide](docs/deployment.md)** — Step-by-step setup for **Vercel (Frontend) + Render (Backend) + MongoDB Atlas (Database)**.
