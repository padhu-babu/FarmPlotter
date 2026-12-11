# FarmPlotter User Guide

This guide walks through every screen and tool in FarmPlotter, from managing multiple farmland projects to exporting print-ready vector blueprints.

---

## 1. Farmlands Home (Projects Dashboard)

When you open FarmPlotter, you start on **Your Farmlands**, where each farmland layout is managed as an independent project.

![Farmlands Home](images/farmlands-home.png)

- **Open a Farmland:** Click the project title or **Open Farmland** on any card.
- **Create a New Farmland:** Click **+ New Farmland**, enter a name, select your default measurement unit (`ft`, `m`, `in`, or `cm`), and choose whether to begin with a blank canvas or 3 sample beds.
- **Search, Duplicate & Delete:** Filter projects by name, click the copy icon to clone an existing layout, or click the trash icon (with inline confirmation) to remove a project.
- **Feature Tour:** Click **Tour** in the header anytime to launch a walkthrough of the home dashboard.

---

## 2. Workspace Editor Overview

Opening a farmland launches the 3-pane interactive planner:

![FarmPlotter Workspace Editor](images/workspace-editor.png)

- **Top Command Bar:** Navigation back to **Farmlands**, editable farm name, explicit **Save** icon + status pill, **All / Active Only / Planned Only** filter, global unit switcher, **Undo / Redo**, **Default Tile Settings**, **+ New Tile**, **Export / Print**, and the `?` **Tour** trigger.
- **Left Sidebar (Crop & Style Studio):** Crop icon search, color picker, swatches, and label visibility controls.
- **Center Canvas:** Interactive Konva stage with pan, scroll zoom, resize handles, snapping, edge `+` handles, and a bottom-left HUD (`Zoom`, `Fit`, `Snap`, and live bed/plant totals).
- **Right Sidebar (Tile Inspector):** Coordinates, dimensions, Row × Col / Center Gap subdivision, neighbor bed placement, status promotion, and Farm Summary when no bed is selected.

---

## 3. Saving & Undo / Redo

- **Autosave + Explicit Save:** Edits automatically save after a short pause, and clicking the **Save** icon next to the status pill flushes saves immediately—updating the badge to **Saved Now** (or **Saved Locally** when offline).
- **Undo / Redo:** Use the top-right **Undo** / **Redo** buttons (or `Ctrl/Cmd + Z` and `Ctrl/Cmd + Y`) to step forward and backward across up to 50 layout changes.

---

## 4. Default Tile Settings

Click the dimensions button next to **+ New Tile** (for example `10 ft × 4 ft`) to configure defaults for newly created beds:

![Default Tile Settings Modal](images/default-tile-settings.png)

- Set **Dimension Unit** (`ft`, `m`, `in`, `cm`), **Default Width**, and **Default Height**.
- Choose **Default Display Options** (`Show Cell Icons`, `Show Dimensions`, and `Show Title, Variety & Icon`).
- Any bed added from **+ New Tile**, canvas **`+` edge handles**, or the right-side **Add Neighbor Tile** (`N`, `S`, `E`, `W`) buttons automatically inherits these defaults.

---

## 5. Crop & Style Studio (Left Sidebar)

Select any bed on the canvas to style it:

- **Icon Tray:** Search across Vegetable, Fruit, Herb, and Structure icons (OpenMoji).
- **Color Picker & Botanical Swatches:** Toggle between **Border** and **Fill** colors using the picker, hex input, or preset swatches. Custom colors apply to both **Active** and **Planned** beds (Planned beds retain a dashed outline and `PLANNED` badge).
- **Label Maker:**
  - Edit **Title**, **Variety / Subtitle**, and **Font Size** (`S`, `M`, `L`).
  - Toggle **Show Cell Icons** (crop icons inside each plant cell vs. center dots), **Show Dimensions** (bottom size and plant count label), and **Show Title, Variety & Icon** (one checkbox controlling the bed's header text and top-right icon).

---

## 6. Tile Inspector & Plant Subdivision (Right Sidebar)

- **Status & Dates:** Switch between **Active** and **Planned**, or record **Planted Date** and **Target Harvest**. Use **Promote to Active** at the bottom when a planned bed is planted.
- **Dimensions & Coordinates:** Edit **Width**, **Height**, **X**, and **Y** directly (number inputs allow clearing or typing `0` / decimals smoothly before committing).
- **Subdivision Modes:**
  - **Row × Col:** Specify exact row and column counts (`1`–`200`).
  - **Center Gap:** Specify plant-to-plant **Gap X** and **Gap Y**, link Y to X, choose **Half-Gap** or **Custom** edge margins, and toggle **Center Remainder** to compute plant capacity automatically.
- **Add Neighbor Tile:** Click **N**, **S**, **E**, or **W** with **Start / Center / End** alignment and **Walkway** spacing to place adjacent beds using your Default Tile Settings.

---

## 7. On-Demand Guided Tour

Click the **`?`** icon in the top bar of either the Farmlands Home screen or the Workspace Editor to launch the step-by-step spotlight tour:

![Feature Tour Overlay](images/feature-tour.png)

Use **Next**, **Back**, step dots, `ArrowLeft` / `ArrowRight`, or `Esc` / **Skip** to navigate or exit anytime.

---

## 8. Export & Print Blueprints

Click **Export / Print** in the top-right bar to preview and export your layout:

![Export and Print Blueprint Modal](images/export-modal.png)

- **Formats:**
  - **Print-Ready PDF (`.pdf`):** Generates a 2-page vector PDF—Page 1 utilizes the full printable page for your farm layout blueprint (beds, cell crop icons, labels, dimensions, scale bar, and North arrow); Page 2 provides the full **Crop Legend & Planting Schedule** table with matching color swatches.
  - **Vector SVG (`.svg`):** Scalable single-sheet vector diagram with reusable `<symbol>` crop icons.
  - **High-Res Image (`.png`):** High-DPI PNG snapshot of the interactive canvas.
  - **Browser Print View (`Ctrl+P`):** Prints the vector sheet cleanly via `@media print`.
- **Options:** Switch **A4 / Letter**, **Landscape / Portrait**, and toggle **Cell Dots & Subdivisions**, **Dimension Callouts**, **Include Planned Beds**, **Crop Legend & Schedule Table**, and **Bed Labels & Varieties**.

---

## 9. Agronomic Tools & Field Mode (Phase 2A)

- **Hexagonal & Auto-Best Spacing:** Available under **Center Gap** mode in the Tile Inspector (`Square`, `Hex-H`, `Hex-V`, `Auto Best`), rendering honeycomb hexagon cells and yield gains.
- **Soil, Mulch & Drip Calculators:** Click **Calculators** in the top bar (or inside the inspector) for volume, bag count, blend split, tubing length, GPM flow, runtime, and zone sizing.
- **Field Mode:** Toggle **Field Mode** in the top bar to lock canvas edits and open a glove-friendly quick-action sheet (`Mark Active`, `Planted Today`, `Soil & Drip Calc`, `Unlock`).

See the dedicated [Agronomic Spacing, Soil & Drip Calculators, and Field Mode Guide](agronomy-and-field-guide.md) for a plain-English walkthrough of every input and formula.

---

## 10. Keyboard Shortcuts (Workspace Editor)

| Shortcut | Action |
| :--- | :--- |
| `Ctrl/Cmd + Z` | Undo last layout change |
| `Ctrl/Cmd + Shift + Z` or `Ctrl/Cmd + Y` | Redo layout change |
| `Arrow Keys` | Nudge selected bed by `0.25` units |
| `Shift + Arrow Keys` | Nudge selected bed by `1.0` unit |
| `Delete` or `Backspace` | Delete selected bed |
| `Mouse Wheel` | Zoom canvas in / out at cursor |
| `Esc` (in Tour) | Close the Feature Tour |
