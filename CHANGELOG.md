# Changelog

All notable changes to **FarmPlotter** are documented in this file.

## [v1.5.0] - 2026-12-12

### Added
- **Agronomic Spacing & Hexagonal Polygons:** Hex-Horizontal, Hex-Vertical, and Auto-Best staggered spacing options under Center Gap mode with honeycomb polygon cells on canvas and blueprints, plus upfront `Square`, `Hex-H`, `Hex-V`, and `Auto` yield comparisons.
- **Soil, Mulch & Drip Irrigation Calculators:** Selected-bed and Whole-Farm calculators (`BedCalculatorsModal`) for topsoil/compost/aeration splits, bag counts, wood/bark mulch volumes, emitter/lateral tubing layout, GPM flow demand, irrigation zone sizing, and runtime estimates.
- **1,036-Crop & Infrastructure Catalog:** Categorized searchable catalog modal (`CropCatalogModal`) paired with a compact sidebar quick picker and expanded OpenMoji crop/structure icons (`cropCatalog.ts`, `cropIcons.ts`).
- **Field Mode:** Canvas lock toggle for field inspections and quick actions.
- **Instant Cached Startup & Background Cloud Sync:** Renders cached `localStorage` farmlands immediately while syncing remote farms in the background, plus offline/retry resilience without blocking initial startup.

### Changed
- **Unified Design Language A:** Harmonized Top Bar, Left Crop Studio, Right 3-Tab Tile Inspector (`Layout`, `Style`, `Clone`), and modals with clean white surfaces, recessed section cards, segmented pill tabs, rectangular actionable Save control, and collapsed custom color picker alongside curated preset swatches.
- **Full-Page PDF Blueprint Page 1:** Dedicates 100% of PDF Page 1 printable space to the farm layout blueprint while keeping the full Crop Legend & Planting Schedule table on Page 2, with matching live PDF preview and standardized `Bed Labels & Varieties` toggle.

## [v1.0.0] - 2026-12-11

### Added
- **Multi-Farmland Projects Home:** Search, create, open, duplicate, and delete multiple farmland projects from `Your Farmlands`, with a storage status badge (`Cloud Service`, `Backend Service`, or `Local Storage`).
- **Interactive 2D Farm Canvas:** Drag, resize, zoom, snap to grid, and place adjacent beds via 4-edge `+` handles with live ghost previews.
- **Dual-Mode Plant Subdivision:** `Row × Col` grids and exact `Center Gap` spacing (`ft`, `m`, `in`, `cm`) with edge margins and remainder calculation.
- **Crop & Style Studio:** Searchable OpenMoji crop icons, Border/Fill color picker and botanical swatches (supported for both **Active** and **Planned** beds), plus visibility toggles for cell icons, dimensions, and header title/variety/icon.
- **Default Tile Settings:** Configurable default bed width, height, dimension unit, and display options inherited by `+ New Tile`, canvas `+` handles, and neighbor placement buttons.
- **Print-Ready Vector Exports:** WYSIWYG blueprint preview with multi-page **Vector PDF** (Page 1 scale bar, North arrow, cell crop icons, and Page 2 Crop Legend & Planting Schedule with color swatches), **Vector SVG**, **High-Res PNG**, and **Browser Print**.
- **Undo/Redo & Persistence:** 50-step layout history (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`), debounced autosave, explicit Save button with status confirmation, and offline `localStorage` fallback.
- **On-Demand Feature Tour:** Interactive spotlight walkthrough available on both the Farmlands Home and Workspace Editor screens.
- **Mobile-Friendly UI:** Responsive 2-row toolbar, pinch-to-zoom canvas, split-screen bottom sheet with auto-centered live bed preview when editing styles or inspecting beds, and mobile-safe modals.
- **Cloud Deployment Support:** Ready-to-deploy setup for Vercel (Frontend), Render (Flask + Gunicorn), and MongoDB Atlas (`render.yaml`, `vercel.json`, `docs/deployment.md`).
