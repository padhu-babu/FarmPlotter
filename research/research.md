# FarmPlotter Spatial Layout and Crop Planning Web Application Blueprint

This engineering blueprint specifies the complete Agile requirements, visual UI renders, software architecture, diagrams, and coding-agent-ready scaffolds for **FarmPlotter**, a full-stack web application for tracking existing farm plots (`active` status) and planning future plantings (`planned` status) on an interactive 2D spatial canvas.

The application pairs a **React + Konva** canvas frontend with a **Flask + Pydantic v2** REST API that persists all layouts in atomic local JSON files behind an abstract `FarmRepository` contract, allowing seamless migration to Firebase Firestore or MongoDB without changing API routes or UI code.

Two spatial engines power the core user workflow:
1. **Canonical Metric Spatial Engine:** Every rectangular tile stores its position and dimensions internally in canonical meters (`m`) while displaying and accepting edits in `ft`, `m`, `in`, or `cm`, ensuring flush four-edge snapping (`north`, `south`, `east`, `west`) and manual drag-resizing without cumulative unit conversion drift.
2. **Dual-Mode Cell Subdivision:** Each tile supports either explicit `rows × cols` partitioning (`grid_count`) or agronomic `center_gap` spacing where adjacent plant centers remain one crop-gap apart—styled in a WCAG-verified white-and-pleasant-green interface with a hex color picker, fruit/vegetable icon tray, label maker, and multi-format printable exports (vector SVG, high-DPI PDF, PNG, and browser print view).

---

## 1. Agile Product Backlog, Requirements, and Sprint Roadmap

### 1.1 Dual-State Farm Inventory and Planning Model

To manage active crops alongside upcoming seasonal expansions on a single map, every tile carries a `status` field (`"active"` or `"planned"`), optional planting and expected harvest dates, and layer filter visibility:
- **Active tiles** render with crisp solid borders and saturated crop fills.
- **Planned tiles** render with dashed `#4CAF7D` borders, a soft `#ECF7F0` wash, and a high-contrast `"PLANNED"` amber pill (`#B45309` on `#FEF3C7`, 4.51:1 contrast).
- Users can toggle **All**, **Active Only**, or **Planned Only** views from the top bar and promote any planned bed to active in one click when planting begins.

### 1.2 Agile Epics, User Stories, and Acceptance Criteria

| Epic ID | Story ID | User Story | Acceptance Criteria | Priority |
| :--- | :--- | :--- | :--- | :--- |
| EP-01: Canvas & Tiles | US-01 | As a farmer, I want to create a rectangular tile with custom width, height, and units (`ft`, `m`, `in`, `cm`) so that my digital beds match field measurements. | Creating a tile converts inputs to meters; tile renders proportionally on canvas; dimensions `<= 0` are rejected by UI and Pydantic validation. | P0 |
| EP-01: Canvas & Tiles | US-02 | As a farmer, I want to add a new tile directly to the North, South, East, or West edge of any selected tile so that I can build contiguous beds and walkways rapidly. | Clicking any of the four edge `+` handles places a touching tile (`0 m` gap by default, or configurable walkway offset) aligned to `start`, `center`, or `end` without triggering false overlap errors. | P0 |
| EP-01: Canvas & Tiles | US-03 | As a farmer, I want to resize any tile either by typing exact dimensions/units or by dragging canvas handles so that I can iterate visually or by tape measure. | Dragging Konva Transformer handles updates `width_m`/`height_m`, resets `scaleX`/`scaleY` to `1`, snaps to grid increment, and recalculates internal cells in real time. | P0 |
| EP-02: Subdivision | US-04 | As a farmer, I want to divide a tile into an explicit number of rows and columns so that I can allocate uniform plots or nursery trays. | Entering `rows >= 1` and `cols >= 1` renders exact `width / cols` by `height / rows` cells; total cell count displays in the tile footer and summary panel. | P0 |
| EP-02: Subdivision | US-05 | As a farmer, I want to specify a required crop gap so that the tile automatically divides into cells whose centers are that exact gap apart. | Entering a gap (e.g., `1.5 ft` for tomatoes) computes `floor(W / gap_x) × floor(H / gap_y)` cells in half-gap mode, centers or offsets unused remainder, and displays plant count and remainder width. | P0 |
| EP-03: Crop Styling | US-06 | As a farmer, I want to pick a custom color, choose a fruit/vegetable icon, and add a custom label to any tile so that crops are identifiable at a glance. | Color picker (`react-colorful`) sets fill/border tint; searchable icon tray assigns crop icons; label maker configures title, variety subtitle, and font scale. | P0 |
| EP-04: State & Planning | US-07 | As a farmer, I want to mark tiles as Active or Planned and undo/redo edits so that I can safely test layout changes. | Toggle switches Active/Planned visual style; filter bar switches layer visibility; `Ctrl+Z`/`Ctrl+Y` reverts or reapplies up to 50 canvas mutations via `zundo`. | P1 |
| EP-05: Persistence & Print | US-08 | As a farmer, I want layouts saved as backend JSON files and exported as printable PDF, SVG, or PNG files with a crop legend so that I can carry blueprints into the field. | `PUT /api/v1/farms/:id` atomically writes JSON via `filelock`; Export modal generates vector `.svg`, high-DPI `.pdf` with crop schedule table, or `pixelRatio: 2–3` `.png`. | P1 |

### 1.3 Functional and Non-Functional Requirements

| ID | Category | Specification | Verification Method |
| :--- | :--- | :--- | :--- |
| FR-01 | Geometry & Units | Support `m`, `cm`, `ft`, and `in` per tile and globally; store canonical meters (`1 ft = 0.3048 m`, `1 in = 0.0254 m`, `1 cm = 0.01 m`). | Unit tests verifying round-trip conversion accuracy (`< 1e-9` error). |
| FR-02 | Dual Subdivision | Support `grid_count` (`rows`, `cols`) and `center_gap` (`gap_x`, `gap_y`, `edge_margin_mode`, `center_remainder`) per tile. | Automated math tests verifying adjacent cell center delta equals gap. |
| FR-03 | Four-Edge Attachment | Render contextual North, South, East, West `+` triggers around the selected tile; compute flush coordinates and check strict interior overlap (`eps = 1e-5`). | Unit tests confirming touching edges do not register as overlapping. |
| FR-04 | Interactive Resize | Support numeric width/height editing and Konva Transformer corner/edge dragging with scale normalization (`scaleX = 1`, `scaleY = 1`). | Drag handler tests verifying stroke widths and cell lines remain unstretched. |
| FR-05 | Crop Palette & Labels | Provide hex color picker, preset botanical swatches, searchable fruit/vegetable icon tray, and label maker (title, variety, badge toggles). | Component tests for hex validation and icon search filtering. |
| FR-06 | Current vs. Planned | Track `status: "active" | "planned"`, `cropPresetId`, `plantedAt`, `expectedHarvestAt`, and `notes`; aggregate total area and plant count per crop by status. | Store and summary aggregation tests. |
| FR-07 | Printable Exports | Export vector SVG (`farmLayoutToSVG`), print-ready PDF (`jsPDF` + `jspdf-autotable`), high-DPI PNG (`toDataURL({ pixelRatio })`), and `@media print` view. | Structural and visual inspection of generated `.svg` and `.pdf` outputs. |
| NFR-01 | Canvas Responsiveness | Keep the Konva backing canvas sized to the viewport (transforming a group rather than allocating giant canvases) and isolate static grid layers for 150+ tile layouts. | Browser frame-time check on a 150-tile stress fixture. |
| NFR-02 | Accessibility | Maintain WCAG 2.1 AA contrast (`>= 4.5:1`) across all white and green UI surfaces and provide keyboard nudging (Arrow keys) and numeric inputs for every drag action. | Contrast audit and keyboard-only navigation check. |
| NFR-03 | Persistence Isolation | Zero filesystem imports (`os`, `pathlib`, `json`) inside Flask routes or service classes; route all persistence through `FarmRepository` ABC. | Static import check plus repository swap test. |
| NFR-04 | Concurrency Safety | Protect local JSON writes using cross-platform file locks (`filelock`) and atomic `os.replace` temp-file swaps, plus optional `If-Match` revision checks. | Concurrent `PUT` and `POST /crops` stress tests verifying zero partial writes or lost updates. |
| NFR-05 | Export Reliability | Guard against browser canvas pixel area caps during high-DPI PNG/PDF export and render bundled offline SVG icons (`data:image/svg+xml`) so `toDataURL()` never taints. | Cross-origin taint check and oversized-canvas fallback test. |

### 1.4 Four-Sprint Agile Delivery Roadmap

| Sprint | Duration | Sprint Goal | Key Deliverables |
| :--- | :--- | :--- | :--- |
| Sprint 1 | Weeks 1–2 | Foundation, Contracts & Geometry Core | Vite + React + Tailwind v4 scaffold; Flask + Pydantic v2 API; `FarmRepository` ABC + `JsonFileRepository`; unit conversion and subdivision math library with unit tests. |
| Sprint 2 | Weeks 3–4 | Interactive Konva Canvas & Four-Edge Builder | Pan/zoom Stage; `TileShape` with Transformer drag-resize; four-edge `+` snapping handles; overlap warning indicator; `grid_count` and `center_gap` live rendering. |
| Sprint 3 | Weeks 5–6 | Crop Designer, Icon Tray & Dual-State Planning | White & green workspace styling; `react-colorful` picker; bundled fruit/vegetable icon tray; Label Maker; Active vs. Planned layer filter; Zustand + `zundo` undo/redo; debounced auto-save. |
| Sprint 4 | Weeks 7–8 | Printable Export Engine & Migration Readiness | Pure-data `farmLayoutToSVG` generator with legend/scale/compass; `jsPDF` + `jspdf-autotable` print-ready blueprint; `@media print` view; `FirestoreRepository` & `MongoRepository` adapters + QA. |

> [!IMPORTANT]
> **Definition of Done (DoD):** TypeScript and Pydantic checks pass with zero errors, geometry and repository unit tests pass, WCAG 2.1 AA contrast ratios hold for all controls, export paths pass CORS-taint checks, and schema definitions remain synchronized between `frontend/src/types/farm.ts` and `backend/schemas.py`.

---

## 2. Visual Design System and Website UI Renders

### 2.1 White and Pleasant Green Design Tokens

| Token Name | Hex Value | Visual Role | Verified Contrast Ratio (WCAG 2.1) |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | Primary canvas backdrop and floating panels | Base white surface |
| `--bg-surface-alt` | `#F7FAF8` | Sidebars, inspector rail, subtle card insets | Soft mint-white tint |
| `--bg-sage-tint` | `#ECF7F0` | Active navigation fill, planned bed wash, summary pills | Calm botanical highlight |
| `--border-subtle` | `#D1E7D8` | Panel dividers, tile borders, canvas minor gridlines | Crisp light-sage stroke |
| `--green-primary` | `#1F7A4C` | Primary CTA buttons (`+ New Tile`, `Export / Print`), active tabs | 5.32:1 on `#FFFFFF` (AA); 4.85:1 on `#ECF7F0` (AA) |
| `--green-primary-hover` | `#17603B` | Hover/pressed state for primary buttons | 7.57:1 on `#FFFFFF` (AAA) |
| `--green-accent` | `#2E9E63` | Selection outline, Transformer anchors, edge `+` handles | Fresh leaf-green indicator |
| `--green-planned-border` | `#4CAF7D` | Dashed stroke (`[6, 4]`) on Planned farm tiles | Visual distinction from solid Active beds |
| `--text-primary` | `#14261C` | Headings, tile dimensions, primary labels | 15.86:1 on `#FFFFFF` (AAA); 14.45:1 on `#ECF7F0` (AAA) |
| `--text-secondary` | `#4A6355` | Axis units, remainder notes, helper captions | 6.55:1 on `#FFFFFF` (AA) |
| `--amber-planned` / `--amber-bg` | `#B45309` / `#FEF3C7` | `"PLANNED"` status badge text and background fill | 4.51:1 (AA) |

### 2.2 Desktop Workspace UI Render

![FarmPlotter Desktop Workspace UI Render](./renders/farmplotter-workspace.png)

Visually, the application presents a crisp white architectural workspace (`100vw × 100vh`, `overflow-hidden`) divided into four non-overlapping zones framed by `1px solid #D1E7D8` hairlines:

| Viewport Region | Dimensions & Placement | Visual Components & Behavior | White & Green Styling Details |
| :--- | :--- | :--- | :--- |
| 1. Top Command Bar | Full width (`100%`), height `56px`, fixed top | Left: Leaf brand mark + `"FarmPlotter"`, editable Farm Name input, Save Status pill (`"Saved"` / `"Saving..."`). Center: View Filter (`All` / `Active Only` / `Planned Only`) and Global Display Unit (`ft` / `m` / `in` / `cm`). Right: Undo/Redo (`zundo`), `+ New Tile`, and `Export / Print`. | `#FFFFFF` background, `1px solid #D1E7D8` bottom border. Active filter tab uses `#ECF7F0` fill with `#1F7A4C` text. Primary CTA uses `#1F7A4C` fill with `#FFFFFF` text. |
| 2. Left Crop & Style Studio | Width `280px`, scrollable | **A. Icon Tray:** Search bar, category tabs (`All`, `Vegetables`, `Fruits`, `Herbs`, `Structures`), 5-column grid of `44×44px` offline-bundled SVG fruit/veg icons. **B. Color Picker:** Embedded `HexColorPicker` (`react-colorful`) + botanical swatches. **C. Label Maker:** Title, Variety subtitle, Font Size (`S`/`M`/`L`), `"Show Cell Icons"` toggle. | `#F7FAF8` background, `1px solid #D1E7D8` right border. Selected icon button displays a `2px solid #1F7A4C` ring on `#ECF7F0`. |
| 3. Center Spatial Canvas | `flex-1`, remaining viewport | **Konva Stage:** Subtle `1 m` / `1 ft` reference grid on `#FFFFFF`. **Tiles:** Top-left `ACTIVE` or `PLANNED` badge, crop icon + label, internal dashed cell grid (`grid_count` or `center_gap` cells with planting dots/icons), shaded remainder strip, and edge dimension callouts. **Four-Edge `+` Handles:** Four circular `#1F7A4C` `+` buttons outside N/S/E/W midpoints. **Bottom-Left HUD:** Zoom `- / 100% / +`, Fit-to-Farm, Snap toggle, and Summary pill. | `#FFFFFF` backdrop with `#EEF5F0` minor lines and `#D1E7D8` major lines. Selected tile shows `#2E9E63` Transformer border and `10×10px` anchors. Collisions flash a `#DC2626` dashed outline. |
| 4. Right Tile Inspector Rail | Width `320px`, scrollable | **No Selection:** Farm-wide Crop Inventory & Area Summary grouped by Active vs. Planned. **Selected Tile:** (1) Identity: Name, Active/Planned toggle, Planted/Harvest dates. (2) Dimensions: Width, Height, Unit (`ft`/`m`/`in`/`cm`), X/Y coords. (3) Subdivision Tabs: `Row × Col` or `Center Gap` (Gap X/Y, Link X/Y, Margin mode `Half-Gap` vs. `Custom`, Center Remainder toggle, live count pill). (4) Edge Add Bar: N/S/E/W + Alignment + Walkway Gap. (5) Actions: Duplicate, Promote to Active, Delete. | `#FFFFFF` background, `1px solid #D1E7D8` left border. Subdivision cards use `#F7FAF8` inset boxes with `#1F7A4C` active tab underlines. |

### 2.3 Print and Export Preview Modal UI Render

![FarmPlotter Export and Print Modal UI Render](./renders/farmplotter-export-modal.png)

Clicking **Export / Print** opens a centered `840px` modal over a soft blurred backdrop:
- **Left 60%:** Displays a live architectural sheet preview (`A4` or `Letter`, `Landscape` or `Portrait`) containing the cropped farm bounding box framed inside a `15 mm` technical border, a North compass indicator (`N ↑`), a graphical scale bar, and a bottom-aligned **Crop Legend & Planting Summary** listing each crop's color swatch, status (`Active` vs. `Planned`), total area, and plant count.
- **Right 40%:** Houses format selector cards for **Print-Ready PDF (`.pdf`)**, **Vector SVG (`.svg`)**, **High-Resolution Image (`.png`)**, and **Browser Print View (`Ctrl+P`)**, alongside toggles for cell dots, dimension callouts, planned beds, and the planting schedule table.

---

## 3. System Architecture, Use Cases, Data Flow, and Sequence Diagrams

### 3.1 Use Case Diagram and Specification

```mermaid
flowchart LR
    Farmer(["Farm Planner"])

    subgraph FarmPlotter["FarmPlotter Web Application"]
        UC1["UC-01: Create & Manage Farms / Initial Tiles"]
        UC2["UC-02: Subdivide Tile by Rows x Cols"]
        UC3["UC-03: Subdivide Tile by Center-to-Center Gap"]
        UC4["UC-04: Snap New Tile to N/S/E/W Edge"]
        UC5["UC-05: Drag-Resize or Edit Exact Units"]
        UC6["UC-06: Style Crop (Color, Icon, Label)"]
        UC7["UC-07: Track Active vs. Planned Layers"]
        UC8["UC-08: Export Blueprint (SVG / PDF / PNG / Print)"]
    end

    Store[("JSON File Store / Cloud DB")]

    Farmer --> UC1
    Farmer --> UC2
    Farmer --> UC3
    Farmer --> UC4
    Farmer --> UC5
    Farmer --> UC6
    Farmer --> UC7
    Farmer --> UC8

    UC1 --> Store
    UC4 --> Store
    UC5 --> Store
    UC6 --> Store
    UC7 --> Store
```

### 3.2 Layered Architecture and Swappable Persistence Diagram

```mermaid
flowchart TB
    subgraph Client["Presentation & Client State (React + Vite)"]
        UI["UI Panels: TopBar, CropStudioSidebar, TileInspector, ExportModal"]
        Canvas["Konva Canvas: FarmStage, TileShape, Transformer, EdgeAddHandles"]
        Store["Zustand Store + Zundo Undo/Redo + Debounced Sync"]
        Engines["Pure Engines: geometry.ts, svgExporter.ts, pdfExporter.ts, cropIcons.ts"]
    end

    subgraph Server["Flask REST API (Python)"]
        Routes["HTTP Transport: backend/app.py (/api/v1/* + Pydantic v2)"]
        Service["Domain Service: FarmService"]
        RepoABC["Persistence Contract: FarmRepository ABC"]
    end

    subgraph Storage["Swappable Storage Drivers"]
        JsonRepo["JsonFileRepository (filelock + os.replace)"]
        FirestoreRepo["FirestoreRepository (firebase-admin)"]
        MongoRepo["MongoRepository (pymongo)"]
    end

    UI --> Store
    Canvas --> Store
    UI --> Engines
    Canvas --> Engines
    Store -->|"PUT / GET JSON"| Routes
    Routes --> Service
    Service --> RepoABC
    RepoABC --> JsonRepo
    RepoABC -.->|"Swap in build_repository()"| FirestoreRepo
    RepoABC -.->|"Swap in build_repository()"| MongoRepo
```

| Architectural Layer | Technology & Module | Responsibilities | Dependency Boundary |
| :--- | :--- | :--- | :--- |
| 1. Presentation & Canvas | React 19, `react-konva`, Tailwind CSS v4, `react-colorful` | Renders 2D pan/zoom Stage, Transformer handles, four-edge `+` buttons, crop studio, inspector, and print modal. | Reads/dispatches to Zustand store and pure geometry/export utilities. |
| 2. Client State & History | `zustand`, `zundo` | Manages authoritative `FarmDocument`, selection state, 50-step undo/redo stack, and debounced HTTP sync. | Depends on `types/farm.ts`, `geometry.ts`, and `api/farmClient.ts`. |
| 3. Client Export & Icons | `jspdf`, `jspdf-autotable`, `svgExporter.ts`, `cropIcons.ts` | Generates pure-data vector SVG, `toDataURL({ pixelRatio })` PNG, multi-page PDF, and offline SVG data-URI icons. | Pure client computation reading Konva Stage ref and `FarmDocument`. |
| 4. HTTP Transport | Flask 3, `Flask-Cors`, Pydantic v2 | Exposes `/api/v1` REST endpoints, validates JSON objects, enforces `SAFE_ID_RE` and `If-Match`, maps errors to HTTP codes. | Calls only `FarmService`; zero direct file or DB access. |
| 5. Domain Service | `backend/services/farm_service.py` | Coordinates repository calls and domain invariants. | Depends only on `FarmRepository` ABC and `schemas.py`. |
| 6. Repository Contract | `backend/repositories/base.py` | Declares `list_farms`, `get_farm`, `save_farm`, `delete_farm`, `list_crop_presets`, `save_crop_preset`. | Depends only on `abc` and `schemas.py`. |
| 7. Storage Adapters | `JsonFileRepository`, `FirestoreRepository`, `MongoRepository` | Implements `FarmRepository` with atomic locking, revision increments, and `createdAt` preservation. | Isolated per driver; zero leakage into services or routes. |

### 3.3 Data Flow Diagrams (DFD Level 0 and Level 1)

#### DFD Level 0 (Context)

```mermaid
flowchart LR
    Farmer(["Farmer"]) -->|"Tile dims, gap/grid rules, crop styling, export commands"| System["FarmPlotter System"]
    System -->|"Interactive 2D map, live plant counts, SVG/PDF/PNG files"| Farmer
    System <-->|"Atomic FarmDocument & CropPreset JSON"| Storage[("Local JSON Store / Cloud DB")]
```

#### DFD Level 1 (Internal Pipeline)

```mermaid
flowchart LR
    Farmer(["Farmer"]) -->|"Dimensions, units, drags"| P1["P1: Geometry & Subdivision Engine"]
    P1 -->|"Canonical meter tiles & cells"| D1[("D1: Zustand + Zundo Store")]
    D1 -->|"Scene props & offline icon URIs"| P2["P2: Konva Scene Renderer"]
    P2 -->|"Interactive canvas"| Farmer
    D1 -->|"Debounced 600ms snapshot"| P3["P3: Sync Client"]
    P3 -->|"PUT /api/v1/farms/:id"| P4["P4: Flask + Pydantic Validator"]
    P4 --> P5["P5: FarmService -> FarmRepository"]
    P5 -->|"FileLock + .tmp + os.replace"| D2[("D2: data/farms/{id}.json")]
    D1 --> P6["P6: Export Pipeline (SVG / PDF / PNG)"]
    P2 --> P6
    P6 -->|"Blueprint downloads"| Farmer
```

### 3.4 Sequence Diagrams

#### Sequence A — Drag Resize and Live Center-Gap Cell Recalculation

```mermaid
sequenceDiagram
    actor Farmer
    participant TileShape as TileShape (Konva)
    participant Geometry as geometry.ts
    participant Store as useFarmStore (Zundo)

    Farmer->>TileShape: Drags Transformer corner or edge anchor
    TileShape->>TileShape: onTransform updates temporary readout (no history)
    Farmer->>TileShape: Releases pointer (onTransformEnd)
    TileShape->>TileShape: Computes width*scaleX, height*scaleY, resets scaleX=1, scaleY=1
    TileShape->>Geometry: computeSubdivision(updatedTile)
    Geometry-->>TileShape: Recalculated rows, cols, cell centers, remainder
    TileShape->>Store: Commit single updateTileGeometry() action
    Store-->>Farmer: Canvas & Inspector update; debounced PUT queued
```

#### Sequence B — Four-Edge Tile Addition and Atomic JSON Persistence

```mermaid
sequenceDiagram
    actor Farmer
    participant Handles as EdgeAddHandles
    participant Geometry as geometry.ts
    participant Store as useFarmStore
    participant API as Flask + FarmService
    participant Repo as JsonFileRepository

    Farmer->>Handles: Clicks North "+" handle on anchor tile T1
    Handles->>Geometry: snapTileToEdge(T1, "north", w, h, align, walkwayGap)
    Geometry-->>Handles: Exact flush (x_m, y_m)
    Handles->>Geometry: rectsOverlap(candidate, existingTiles, eps=1e-5)
    Geometry-->>Handles: false for touching edges
    Handles->>Store: Appends tile T2 and schedules debounced PUT
    Store->>API: PUT /api/v1/farms/{id}
    API->>API: Validate SAFE_ID_RE + Pydantic FarmDocument
    API->>Repo: save_farm(farm, expected_revision)
    Repo->>Repo: Acquire FileLock, verify revision, write .tmp, os.replace()
    Repo-->>API: Saved FarmDocument (revision + 1)
    API-->>Store: 200 OK JSON
```

#### Sequence C — Printable Blueprint Export (Vector SVG and High-DPI PDF)

```mermaid
sequenceDiagram
    actor Farmer
    participant Modal as ExportModal
    participant SVG as svgExporter.ts
    participant PDF as pdfExporter.ts
    participant Stage as Konva Stage

    Farmer->>Modal: Chooses format (SVG / PDF / PNG), paper, and layer toggles
    alt Vector SVG Path
        Modal->>SVG: farmLayoutToSVG(farm, options)
        SVG-->>Modal: Resolution-independent XML <svg> with legend & scale bar
    else High-DPI PDF Path
        Modal->>PDF: exportFarmPDF(stage, farm, options)
        PDF->>Stage: Hide Transformer anchors, clamp pixelRatio <= 4096px
        Stage-->>PDF: Clean raster dataURL (zero CORS taint via bundled SVG URIs)
        PDF->>PDF: jsPDF page 1 map + page 2 autoTable planting schedule
        PDF-->>Modal: Trigger farm-layout.pdf download
    end
```

---

## 4. Printable Format Evaluation and Export Architecture

Konva renders pixels to an HTML5 `<canvas>` and has no built-in SVG or vector PDF export. Calling `stage.toDataURL()` at `pixelRatio: 1` looks blurry on printouts, while using an unbounded `pixelRatio` on a wide farm stage can exceed browser canvas pixel caps.

| Export Format | Library / Mechanism | Output Sharpness | Key Strengths | Constraints & Mitigations |
| :--- | :--- | :--- | :--- | :--- |
| 1. Vector SVG (`.svg`) | Pure-data `farmLayoutToSVG.ts` serializer from `FarmDocument` | Infinite vector sharpness at A4, A3, or A1 | Beds, dashed grids, North arrow, scale bar, and legend stay crisp vectors; immune to canvas size caps. | Clip per-tile text with `<clipPath>` and embed bundled crop SVG graphics inline so `.svg` files render offline. |
| 2. Print-Ready PDF (`.pdf`) | `jsPDF` + `jspdf-autotable` | High-DPI (`pixelRatio: 2–3`) map + crisp vector table | Self-contained packet with scale ratio, metadata header, and multi-row crop schedule table. | Clamp raster dimensions (`<= 4096 px` per side); render crop icons from local `data:image/svg+xml` URIs so canvas never taints. |
| 3. High-Res Image (`.png`) | `stage.toDataURL({ pixelRatio: 2 })` | `2×` or `3×` screen resolution | Fast sharing in messages or farm logs. | Temporarily hide selection Transformer handles before capture. |
| 4. Browser Print View | Dedicated print view + `@media print` | Native browser vector/HTML print | Zero export overhead; direct OS "Save as PDF" with selectable text. | Hide toolbars/sidebars with Tailwind `print:hidden` classes. |

---

## 5. Pinned Technology Stack and Repository Directory Structure

### 5.1 Core Dependencies

| Side | Package | Version Range | Role in FarmPlotter |
| :--- | :--- | :--- | :--- |
| Frontend | `react` / `react-dom` | `^19.0.0` | Core UI framework |
| Frontend | `react-konva` / `konva` | `^19.0.0` / `^9.3.0` or `^10.0.0` | Declarative 2D canvas scene graph, layers, and Transformer resizing |
| Frontend | `zustand` / `zundo` | `^5.0.0` / `^2.2.0` | Reactive store with temporal undo/redo middleware |
| Frontend | `tailwindcss` / `@tailwindcss/vite` | `^4.0.0` | Utility-first styling for white & pleasant green workspace |
| Frontend | `lucide-react` | `^0.475.0+` | Tree-shakable UI chrome icons |
| Frontend | `@iconify-json/openmoji` + `@iconify/utils` | latest | Offline-bundled fruit/vegetable SVG data URIs (taint-free for Konva & SVG export) |
| Frontend | `react-colorful` | `^5.6.1` | Lightweight accessible hex color picker |
| Frontend | `jspdf` / `jspdf-autotable` | `^2.5.2+` / `^3.8.4+` | Client-side PDF blueprint & crop inventory table generator |
| Frontend (Test) | `vitest` | `^3.0.0+` | Unit tests for geometry, subdivision, snapping, and SVG export |
| Backend | `Flask` / `Flask-Cors` | `>=3.0.0,<4.0` / `>=4.0.0,<7.0` | REST API & local dev CORS headers |
| Backend | `pydantic` | `>=2.7.0,<3.0` | Strict v2 schema validation & serialization |
| Backend | `filelock` | `>=3.13.0,<4.0` | Cross-platform file locking for atomic JSON writes (Python 3.9+ compatible) |
| Backend (Test) | `pytest` | `>=8.0.0,<9.0` | API contract, validation, concurrency, and repository tests |
| Backend (Cloud) | `firebase-admin` / `pymongo` | optional | Drop-in adapters for Firestore or MongoDB |

> [!NOTE]
> **Why offline bundled icons instead of CDN `<Icon>` alone:** `@iconify/react` renders DOM `<svg>` nodes, which cannot mount inside a Konva `<Layer>`. Bundling `@iconify-json/openmoji` with `@iconify/utils` converts icons directly into local SVG strings and `data:image/svg+xml` URLs for both `Konva.Image` and `farmLayoutToSVG`, guaranteeing offline reliability and zero `toDataURL()` CORS tainting.

### 5.2 Monorepo Directory Structure

```text
farmplotter/
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── src/
│   │   ├── types/farm.ts                 # Canonical TypeScript interfaces
│   │   ├── utils/geometry.ts             # Unit math, 4-edge snap, AABB overlap, subdivision
│   │   ├── utils/geometry.test.ts        # Vitest math & overlap suite
│   │   ├── utils/cropIcons.ts            # Bundled offline SVG & data-URI crop icon resolver
│   │   ├── utils/svgExporter.ts          # Pure-data vector SVG blueprint generator + legend
│   │   ├── utils/pdfExporter.ts          # Clamped high-DPI PDF + autoTable generator
│   │   ├── api/farmClient.ts             # Typed fetch wrapper for /api/v1
│   │   ├── store/useFarmStore.ts         # Zustand + zundo temporal store + debounced sync
│   │   └── components/
│   │       ├── layout/TopCommandBar.tsx
│   │       ├── canvas/FarmStage.tsx
│   │       ├── canvas/TileShape.tsx
│   │       ├── canvas/EdgeAddHandles.tsx
│   │       ├── panels/CropStudioSidebar.tsx
│   │       ├── panels/TileInspector.tsx
│   │       └── modals/ExportModal.tsx
└── backend/
    ├── requirements.txt
    ├── schemas.py                        # Pydantic v2 models + SAFE_ID_PATTERN
    ├── app.py                            # Flask app factory & /api/v1 endpoints
    ├── services/farm_service.py          # Domain service layer
    ├── repositories/
    │   ├── base.py                       # FarmRepository ABC + ConflictError
    │   ├── json_repo.py                  # Atomic file-locked JSON adapter + crop seeds
    │   └── cloud_stubs.py                # FirestoreRepository & MongoRepository adapters
    ├── tests/test_backend.py             # Pytest API, validation, and concurrency suite
    └── data/                             # Runtime JSON files (farms/*.json, crops_catalog.json)
```

---

## 6. Coding-Agent-Ready Implementation Scaffolds (Patched)

### 6.1 Data Contracts (`frontend/src/types/farm.ts` & `backend/schemas.py`)

```ts
// frontend/src/types/farm.ts
export type LengthUnit = "m" | "cm" | "ft" | "in";
export type TileStatus = "active" | "planned";
export type EdgeDirection = "north" | "south" | "east" | "west";
export type EdgeAlignment = "start" | "center" | "end";
export type SubdivisionMode = "grid_count" | "center_gap";
export type EdgeMarginMode = "half_gap" | "custom";

export interface GridCountConfig {
  rows: number; // integer >= 1
  cols: number; // integer >= 1
}

export interface CenterGapConfig {
  gapX_m: number; // canonical meters > 0
  gapY_m: number; // canonical meters > 0
  displayUnit: LengthUnit;
  edgeMarginMode: EdgeMarginMode;
  customMargin_m: number; // >= 0, used when edgeMarginMode === "custom"
  centerRemainder: boolean;
}

export interface SubdivisionConfig {
  mode: SubdivisionMode;
  gridCount: GridCountConfig;
  centerGap: CenterGapConfig;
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
  plantedAt?: string; // YYYY-MM-DD
  expectedHarvestAt?: string;
  notes?: string;
  subdivision: SubdivisionConfig;
  style: TileStyle;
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

export interface FarmDocument {
  id: string;
  schemaVersion: "1.0.0";
  name: string;
  defaultUnit: LengthUnit;
  revision: number;
  createdAt: string;
  updatedAt: string;
  tiles: Tile[];
}
```

```python
# backend/schemas.py
from __future__ import annotations

from datetime import datetime, timezone
import re
from typing import Literal, Optional

from pydantic import BaseModel, Field

LengthUnit = Literal["m", "cm", "ft", "in"]
TileStatus = Literal["active", "planned"]
SubdivisionMode = Literal["grid_count", "center_gap"]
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


class SubdivisionConfig(BaseModel):
    mode: SubdivisionMode = "center_gap"
    gridCount: GridCountConfig = Field(default_factory=GridCountConfig)
    centerGap: CenterGapConfig = Field(default_factory=CenterGapConfig)


class TileStyle(BaseModel):
    fillColor: str = Field(default="#ECF7F0", pattern=r"^#[0-9A-Fa-f]{6}$")
    borderColor: str = Field(default="#1F7A4C", pattern=r"^#[0-9A-Fa-f]{6}$")
    label: str = Field(default="New Plot", max_length=80)
    variety: Optional[str] = Field(default=None, max_length=80)
    iconId: Optional[str] = Field(default="openmoji:seedling", max_length=100)
    labelFontSize: Literal["sm", "md", "lg"] = "md"
    showCellIcons: bool = True
    showDimensions: bool = True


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


class CropPreset(BaseModel):
    id: str = Field(pattern=SAFE_ID_PATTERN)
    name: str = Field(min_length=1, max_length=80)
    category: CropCategory
    iconId: str = Field(min_length=1, max_length=100)
    defaultColor: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    recommendedGap_m: float = Field(gt=0.01, le=100.0)
    defaultUnit: LengthUnit = "ft"


class FarmDocument(BaseModel):
    id: str = Field(pattern=SAFE_ID_PATTERN)
    schemaVersion: Literal["1.0.0"] = "1.0.0"
    name: str = Field(min_length=1, max_length=120)
    defaultUnit: LengthUnit = "ft"
    revision: int = Field(default=1, ge=1)
    createdAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updatedAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    tiles: list[TileModel] = Field(default_factory=list)
```

### 6.2 Spatial Geometry, Dual-Mode Subdivision, and Konva Transform Normalization

```ts
// frontend/src/utils/geometry.ts
import type { EdgeAlignment, EdgeDirection, LengthUnit, Tile } from "../types/farm";

export const TO_METERS: Record<LengthUnit, number> = {
  m: 1.0,
  cm: 0.01,
  ft: 0.3048,
  in: 0.0254,
};

export function toMeters(value: number, unit: LengthUnit): number {
  return value * TO_METERS[unit];
}

export function fromMeters(meters: number, unit: LengthUnit): number {
  return meters / TO_METERS[unit];
}

export function formatDimension(meters: number, unit: LengthUnit, decimals = 2): string {
  const val = fromMeters(meters, unit);
  return `${Number(val.toFixed(decimals))} ${unit}`;
}

export interface ComputedCell {
  row: number;
  col: number;
  x_m: number;
  y_m: number;
  w_m: number;
  h_m: number;
  cx_m: number;
  cy_m: number;
}

export interface SubdivisionResult {
  rows: number;
  cols: number;
  cellCount: number;
  remainderX_m: number;
  remainderY_m: number;
  offsetX_m: number;
  offsetY_m: number;
  cells: ComputedCell[];
}

export function computeSubdivision(tile: Tile): SubdivisionResult {
  const { width_m, height_m, subdivision } = tile;

  if (subdivision.mode === "grid_count") {
    const rows = Math.max(1, Math.floor(subdivision.gridCount.rows));
    const cols = Math.max(1, Math.floor(subdivision.gridCount.cols));
    const cellW = width_m / cols;
    const cellH = height_m / rows;
    const cells: ComputedCell[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cellW;
        const y = r * cellH;
        cells.push({
          row: r,
          col: c,
          x_m: x,
          y_m: y,
          w_m: cellW,
          h_m: cellH,
          cx_m: x + cellW / 2,
          cy_m: y + cellH / 2,
        });
      }
    }
    return {
      rows,
      cols,
      cellCount: rows * cols,
      remainderX_m: 0,
      remainderY_m: 0,
      offsetX_m: 0,
      offsetY_m: 0,
      cells,
    };
  }

  const { gapX_m, gapY_m, edgeMarginMode, customMargin_m, centerRemainder } =
    subdivision.centerGap;
  const safeGapX = Math.max(0.01, gapX_m);
  const safeGapY = Math.max(0.01, gapY_m);

  let cols = 0;
  let rows = 0;
  let remX = 0;
  let remY = 0;
  let offsetX = 0;
  let offsetY = 0;

  if (edgeMarginMode === "half_gap") {
    cols = Math.floor(width_m / safeGapX + 1e-9);
    rows = Math.floor(height_m / safeGapY + 1e-9);
    remX = Math.max(0, width_m - cols * safeGapX);
    remY = Math.max(0, height_m - rows * safeGapY);
    offsetX = centerRemainder ? remX / 2 : 0;
    offsetY = centerRemainder ? remY / 2 : 0;
  } else {
    const usableW = width_m - 2 * customMargin_m;
    const usableH = height_m - 2 * customMargin_m;
    cols = usableW >= -1e-9 ? Math.floor(usableW / safeGapX + 1e-9) + 1 : 0;
    rows = usableH >= -1e-9 ? Math.floor(usableH / safeGapY + 1e-9) + 1 : 0;
    const spanX = cols > 0 ? (cols - 1) * safeGapX : 0;
    const spanY = rows > 0 ? (rows - 1) * safeGapY : 0;
    remX = cols > 0 ? Math.max(0, usableW - spanX) : Math.max(0, width_m);
    remY = rows > 0 ? Math.max(0, usableH - spanY) : Math.max(0, height_m);
    const startCenterX = centerRemainder ? customMargin_m + remX / 2 : customMargin_m;
    const startCenterY = centerRemainder ? customMargin_m + remY / 2 : customMargin_m;
    offsetX = startCenterX - safeGapX / 2;
    offsetY = startCenterY - safeGapY / 2;
  }

  const cells: ComputedCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rawX = offsetX + c * safeGapX;
      const rawY = offsetY + r * safeGapY;
      const cx = rawX + safeGapX / 2;
      const cy = rawY + safeGapY / 2;
      const clampedX = Math.max(0, rawX);
      const clampedY = Math.max(0, rawY);
      const clampedRight = Math.min(width_m, rawX + safeGapX);
      const clampedBottom = Math.min(height_m, rawY + safeGapY);
      cells.push({
        row: r,
        col: c,
        x_m: clampedX,
        y_m: clampedY,
        w_m: Math.max(0, clampedRight - clampedX),
        h_m: Math.max(0, clampedBottom - clampedY),
        cx_m: cx,
        cy_m: cy,
      });
    }
  }

  return {
    rows,
    cols,
    cellCount: rows * cols,
    remainderX_m: remX,
    remainderY_m: remY,
    offsetX_m: Math.max(0, offsetX),
    offsetY_m: Math.max(0, offsetY),
    cells,
  };
}

export function snapTileToEdge(
  anchor: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  edge: EdgeDirection,
  newW_m: number,
  newH_m: number,
  align: EdgeAlignment = "start",
  walkwayGap_m = 0
): { x_m: number; y_m: number } {
  let x = anchor.x_m;
  let y = anchor.y_m;

  if (edge === "north" || edge === "south") {
    y =
      edge === "north"
        ? anchor.y_m - newH_m - walkwayGap_m
        : anchor.y_m + anchor.height_m + walkwayGap_m;
    if (align === "start") x = anchor.x_m;
    else if (align === "center") x = anchor.x_m + (anchor.width_m - newW_m) / 2;
    else x = anchor.x_m + anchor.width_m - newW_m;
  } else {
    x =
      edge === "west"
        ? anchor.x_m - newW_m - walkwayGap_m
        : anchor.x_m + anchor.width_m + walkwayGap_m;
    if (align === "start") y = anchor.y_m;
    else if (align === "center") y = anchor.y_m + (anchor.height_m - newH_m) / 2;
    else y = anchor.y_m + anchor.height_m - newH_m;
  }

  return { x_m: Number(x.toFixed(6)), y_m: Number(y.toFixed(6)) };
}

export function rectsOverlap(
  a: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  b: Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">,
  eps = 1e-5
): boolean {
  return (
    a.x_m < b.x_m + b.width_m - eps &&
    a.x_m + a.width_m > b.x_m + eps &&
    a.y_m < b.y_m + b.height_m - eps &&
    a.y_m + a.height_m > b.y_m + eps
  );
}
```

```ts
// frontend/src/components/canvas/TileShape.tsx (patched transform normalization)
import type Konva from "konva";
import type { Tile } from "../../types/farm";

export const PIXELS_PER_METER = 60;

type GeometryPatch = Partial<Pick<Tile, "x_m" | "y_m" | "width_m" | "height_m">>;

export function handleKonvaTransformEnd(
  node: Konva.Node,
  tile: Pick<Tile, "id" | "width_m" | "height_m">,
  onUpdateGeometry: (id: string, patch: GeometryPatch) => void,
  snapStep_m = 0
) {
  const scaleX = node.scaleX();
  const scaleY = node.scaleY();
  const baseW_px = node.width() > 0 ? node.width() : tile.width_m * PIXELS_PER_METER;
  const baseH_px = node.height() > 0 ? node.height() : tile.height_m * PIXELS_PER_METER;

  const rawW_px = baseW_px * scaleX;
  const rawH_px = baseH_px * scaleY;

  const minPx = 0.25 * PIXELS_PER_METER;
  const absW_px = Math.max(minPx, Math.abs(rawW_px));
  const absH_px = Math.max(minPx, Math.abs(rawH_px));
  const nextX_px = rawW_px < 0 ? node.x() + rawW_px : node.x();
  const nextY_px = rawH_px < 0 ? node.y() + rawH_px : node.y();

  node.scaleX(1);
  node.scaleY(1);
  node.rotation(0);

  const snap = (m: number) =>
    snapStep_m > 0 ? Math.round(m / snapStep_m) * snapStep_m : m;

  onUpdateGeometry(tile.id, {
    x_m: Number(snap(nextX_px / PIXELS_PER_METER).toFixed(4)),
    y_m: Number(snap(nextY_px / PIXELS_PER_METER).toFixed(4)),
    width_m: Number(Math.max(0.25, snap(absW_px / PIXELS_PER_METER)).toFixed(4)),
    height_m: Number(Math.max(0.25, snap(absH_px / PIXELS_PER_METER)).toFixed(4)),
  });
}
```

### 6.3 Backend Implementation Reference

The patched backend implementation in `farmplotter/backend/` resolves concurrency races (`FileLock` across read-modify-write in `save_farm` and `save_crop_preset`), preserves `createdAt`, enforces `SAFE_ID_RE` (`^[A-Za-z0-9_-]{1,64}$`), adds optimistic `If-Match` revision validation (`409 Conflict`), seeds `crops_catalog.json` with default fruits/vegetables/herbs/structures, and guards against non-object JSON payloads (`400 Bad Request`).

---

## 7. Implementation Checklist

1. **Backend:** Install `farmplotter/backend/requirements.txt`, run `pytest` to verify API contracts and concurrent JSON writes, and start Flask on port `5000`.
2. **Frontend:** Scaffold `farmplotter/frontend` with Vite + React + TypeScript + Tailwind v4 + `react-konva` + `zustand` + `zundo` + `react-colorful` + `@iconify-json/openmoji` + `@iconify/utils` + `jspdf` + `jspdf-autotable` + `vitest`.
3. **Store & Canvas:** Configure `zundo` `temporal()` with `partialize` excluding transient hover/selection state, mount `FarmStage` (zoom-to-cursor + static grid layer), `TileShape` (`Group` with explicit pixel bounds), and `EdgeAddHandles` (constant screen-size `+` buttons).
4. **Export Pipeline:** Implement `farmLayoutToSVG` (with North arrow, scale bar, `<clipPath>` labels, and Crop Legend table) and `exportFarmPDF` (with `<= 4096px` raster clamping and taint-free offline SVG data URIs).
5. **Cloud Migration:** Swap `build_repository()` in `backend/app.py` to `FirestoreRepository` or `MongoRepository` without changing UI or API contracts.
