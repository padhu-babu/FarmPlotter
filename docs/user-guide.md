# FarmPlotter User Guide

This guide walks through every screen and tool in **FarmPlotter**, from managing farmland projects and painting multi-crop / carved beds to running soil & drip calculations and exporting print-ready vector blueprints.

---

## 1. Farmlands Home (Projects Dashboard)

When you open FarmPlotter, you start on **Your Farmlands**, where each farmland layout is managed as an independent project. Cached local farmlands render immediately while cloud storage connects in the background.

![Farmlands Home](images/farmlands-home.png)

- **Open a Farmland:** Click any card title or **Open Farmland** button.
- **Create a New Farmland:** Click **+ New Farmland**, enter a name, select your default measurement unit (`ft`, `m`, `in`, or `cm`), and start with either a blank canvas or 3 sample beds.
- **Search, Duplicate & Delete:** Filter projects by name, clone an existing layout with the copy icon, or remove a project with the trash icon.
- **Storage Status & Tour:** Check the top-right status pill (**Cloud Service**, **Backend Service**, or **Local Storage**) and click **`?` Tour** anytime to walk through the home screen.

---

## 2. Workspace Editor Overview

Opening a farmland launches the unified Design Language A 3-pane workspace:

![FarmPlotter Workspace Editor](images/workspace-editor.png)

- **Top Command Bar:** Navigation back to **Farmlands**, editable farm name, clickable **Saved** button (flushes immediate save with **Saved Now** / **Saved Locally** confirmation), **All / Active Only / Planned Only** filter tabs, **Undo / Redo**, **Plot & Default Bed Settings** (gear icon), **Calculators**, **Field Mode**, **+ New Bed**, **Export**, and **`?`** Tour.
- **Left Sidebar (`Crop & Style`):** 1,036-crop catalog picker, Recent Icons, 2×5 Botanical Color Presets, collapsible Custom Color picker, and Label Maker.
- **Center Canvas:** Interactive Konva stage with drag, resize, scroll zoom, grid snapping, N/S/E/W `+` edge handles, mixed-crop/carved cells, hexagonal polygon cells, and a bottom-left HUD (`Zoom`, `Fit`, `Snap`, and live bed/plant counts).
- **Right Sidebar (`Bed Layout`):** Selected bed card with **`Edit Bed Grid & Mix`** (`E` / `2×Click`), **Active / Planned** toggle, Size & Unit controls, **3 Inspector Tabs (`Spacing | Schedule | Neighbors`)**, `Duplicate` & `Delete`, and Farm Inventory Summary when no bed is selected.

---

## 3. Saving & Undo / Redo

- **Autosave + Explicit Save Button:** Layout edits automatically save after 600ms, or click the rectangular **Saved** button in the top bar anytime to force an immediate save (**Saved Now** when synced to backend, **Saved Locally** when offline).
- **Undo / Redo:** Use the top-bar **Undo** / **Redo** buttons (or `Ctrl/Cmd + Z`, `Ctrl/Cmd + Shift + Z`, `Ctrl/Cmd + Y`) to step across up to 50 layout changes—including whole Bed Grid Painter edits in single atomic steps.

---

## 4. Plot & Default Bed Settings

Click the **Settings gear icon** in the top bar to configure your farmland's summary unit and defaults for newly created beds:

![Plot and Default Bed Settings Modal](images/default-tile-settings.png)

- Set **Plot Summary & Blueprint Unit** (`ft`, `m`, `in`, `cm`) and **Default New Bed Unit**.
- Enter **Default Width** and **Default Height** (with live preview like `Next new bed size: 10 ft × 4 ft`).
- Toggle **Default Display Options** (`Show Cell Icons`, `Show Dimensions`, and `Show Title, Variety & Icon`).
- Any bed created via **+ New Bed**, canvas **`+` edge handles**, or the **Neighbors** tab inherits these defaults automatically.

---

## 5. Crop & Style Studio (Left Sidebar)

Select any bed on the canvas to style its base crop and visual settings:

![Crop and Structure Catalog Modal](images/crop-catalog-modal.png)

- **Crop & Icon (1,036+ Entries):** Click **Browse 1,036 crops & structures** to search across Vegetables, Fruits & Berries, Herbs & Spices, Grains & Pulses, Nuts & Trees, Flowers & Ornamentals, Cover Crops, Livestock & Bees, and Structures (or switch to **Icons (97)** for raw OpenMoji glyphs). Click to preview or double-click to apply immediately, with optional auto-title & botanical color sync.
- **Recent Icons:** One-click pills for your 6 most recently applied icons.
- **Color Presets & Custom Color:** Pick from two rows of curated **2×5 Botanical Color Presets** targeting either border or fill tint, or expand **Custom Color** for full hex control across both **Active** and **Planned** beds.
- **Label Maker:** Edit **Title**, **Variety / Subtitle**, and **Font Size** (`S`, `M`, `L`), and toggle **Show Cell Icons**, **Show Dimensions**, and **Show Title, Variety & Icon**.

---

## 6. Bed Grid Painter (Mixed Crops, Rows/Columns & L-Shapes)

For intercropped beds, companion borders, or non-rectangular bed shapes without stacking multiple overlapping rectangles, **double-click any bed**, press **`E` / `Enter`**, or click **`Edit Bed Grid & Mix`** in the Right Inspector:

![Bed Grid Painter Modal](images/bed-grid-painter.png)

- **Row & Column Strip Fills:** Click **`R1..Rn`** along the left margin or **`C1..Cn`** along the top to replace an entire row or column in one click (`Shift+Click` headers to fill a multi-row/column range).
- **Freehand Paint & Box Select:** Click and drag continuously across any square or hexagonal cells (`Brush` mode), or **`Shift+Click`** two cells to fill a rectangular block.
- **Carve Non-Rectangular Beds (`Path / Void`):** Toggle **`Path / Void (X)`**—or hold **`Alt+Click / Drag`** or **Right-click**—to carve L-shapes, corners, aisles, or irrigation risers inside a single bed. Void slots render dashed/hatched and are excluded automatically from plant counts and crop schedules.
- **1. Stamp Tool:** Quick chips are dynamically curated from crops in the current bed and across your farm. Click **`Pick Any Crop (1036)`** to search and stamp any new crop, or customize the stamp's color via the swatches/picker.
- **2. Gesture Scope:** Switch between **`Brush (B)`**, **`Row (R)`**, and **`Col (C)`**.
- **3. Starters & Crop Mix:** Apply 1-click layouts (**`Row Strips`**, **`Border Ring`**, **`Checker`**, **`L-Shape Bed`**), view exact plant counts per crop inside the bed, or click **`Replace →`** to swap an entire crop group at once.

---

## 7. 3-Tab Bed Layout Inspector (Right Sidebar)

With a bed selected, switch cleanly across three tabs:

- **`Spacing` Tab:**
  - Toggle between **`Row × Col`** (explicit grid counts `1`–`200`) and **`Plant Spacing`** (gap `X`/`Y`, link Y to X, **Half-Gap / Custom** edge margin, **Center Remainder**, and **Spacing Pattern**: `Square`, `Hex-H`, `Hex-V`, `Auto` with live upfront plant counts for every pattern).
  - Read total planted count, spare dimension feedback, mixed-crop badge breakdown (when edited in Bed Grid Painter), and a shortcut to **Soil & Drip Calc (This Bed)**.
- **`Schedule` Tab:** Set **Planted Date**, **Target Harvest**, and custom **Bed Notes**, or promote Planned beds to Active.
- **`Neighbors` Tab:** Place adjacent beds cleanly via **N / S / E / W** buttons with **Start / Center / End** alignment and **Walkway** gap spacing, or fine-tune exact **X / Y** coordinates.

---

## 8. Agronomic Calculators & Field Mode

Click **Calculators** in the top bar (or inside the Spacing tab) to size materials and irrigation for either **This Bed** or **Whole Farm**:

![Agronomic Bed Calculators Modal](images/bed-calculators-modal.png)

- **Soil & Mulch Calculator:** Computes total soil volume (`m³` / `L`), `40 L` nursery bags, sourcing tier, wood mulch volume, blend ingredients breakdown (`Topsoil / Compost / Aeration`), optional `Compost EC` salinity alerts, and native clay guardrails.
- **Drip Irrigation Calculator:** Estimates laterals, total tubing length, total emitters, `GPM` demand vs. safe 80% tap budget, watering runtime, and zone splits.
- **Field Mode:** Toggle **Field Mode** in the top bar to lock canvas edits outdoors and display large touch-friendly quick actions (`Mark Active` / `Move to Planned`, `Planted Today`, `Soil & Drip Calc`, `Unlock Canvas`).

See the dedicated [Agronomic Spacing, Soil & Drip Calculators, and Field Mode Guide](agronomy-and-field-guide.md) for full details.

---

## 9. On-Demand Guided Tour

Click **`?`** in the header of either Farmlands Home or the Workspace Editor to launch the step-by-step spotlight walkthrough:

![Feature Tour Overlay](images/feature-tour.png)

Navigate with **Next**, **Back**, step dots, `ArrowLeft` / `ArrowRight`, or `Esc` / **Skip**.

---

## 10. Export & Print Blueprints

Click **Export** in the top-right bar to preview and export your layout:

![Export and Print Blueprint Modal](images/export-modal.png)

- **Formats:**
  - **Print-Ready PDF (`.pdf`):** Generates a 2-page vector PDF—**Page 1** dedicates the full printable area to your farm layout blueprint (mixed-crop beds, cell crop icons, hexagonal polygons, `Path / Void` cutouts, scale bar, North arrow, and optional dimension callouts); **Page 2** provides the full **Crop Legend & Planting Schedule** table with matching swatches (and splits mixed beds proportionally across their crops).
  - **Vector SVG (`.svg`):** Scalable single-sheet vector blueprint with reusable `<symbol>` crop icons and inline summary legend.
  - **High-Res Image (`.png`):** High-DPI PNG snapshot of the interactive canvas.
  - **Browser Print View (`Ctrl+P`):** Prints the vector blueprint sheet cleanly via `@media print`.
- **Options:** Switch **A4 / Letter**, **Land / Port** orientation, and toggle **Cell Dots & Subdivisions**, **Dimension Callouts**, **Include Planned Beds**, **Crop Legend & Schedule Table**, and **Bed Labels & Varieties**.

---

## 11. Keyboard & Mouse Shortcuts

### Workspace Editor
| Shortcut | Action |
| :--- | :--- |
| `E` or `Enter` | Open **Bed Grid Painter** for selected bed |
| `Double-click` bed | Open **Bed Grid Painter** directly |
| `Ctrl/Cmd + Z` | Undo last layout change |
| `Ctrl/Cmd + Shift + Z` or `Ctrl/Cmd + Y` | Redo layout change |
| `Arrow Keys` | Nudge selected bed by `0.25` units |
| `Shift + Arrow Keys` | Nudge selected bed by `1.0` unit |
| `Delete` or `Backspace` | Delete selected bed |
| `Mouse Wheel` | Zoom canvas in / out at cursor |
| `Esc` (in Tour / Modals) | Close overlay or modal |

### Inside Bed Grid Painter Modal
| Shortcut | Action |
| :--- | :--- |
| Click `R1..Rn` / `C1..Cn` | Fill entire row or column (`Shift+Click` for range) |
| Drag across grid | Freehand brush paint (mouse or touch) |
| `Shift + Click` cell | Fill rectangular box from previous cell |
| `Alt + Click/Drag` or Right-click | Carve **`Path / Void`** without leaving current crop stamp |
| `B` / `R` / `C` | Switch Gesture Scope (**Brush** / **Row** / **Col**) |
| `X` | Toggle **`Path / Void`** carve stamp |
| `Ctrl/Cmd + Z` | Undo draft edit inside modal |
| `Ctrl/Cmd + Enter` | Apply changes and close modal |
| `Esc` | Cancel and discard modal draft |
