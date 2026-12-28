# Agronomic Spacing, Soil & Drip Calculators, and Field Mode Guide

This guide explains the Phase 2A agronomic planning tools in **FarmPlotter** in plain language—how the math works behind the scenes and what every input and output means on the farm.

---

## 1. Hexagonal Packing & Auto-Best Spacing

In **Bed Layout Inspector -> Spacing -> Plant Spacing**, you can switch **Spacing Pattern** between four options:

| Pattern | How Plants Are Placed | Cell Outline Drawn | Best Used When |
| :--- | :--- | :--- | :--- |
| **Square** | Traditional rows & columns (`Gap X × Gap Y`) | Rectangles | Row cultivation tools, wheel hoes, or unequal row vs. in-row gaps |
| **Hex-H** | 60° staggered horizontal rows along bed length | Pointy-top hexagons | Wide raised beds with equal plant-to-plant distance `S` |
| **Hex-V** | 60° staggered vertical columns along bed width | Flat-top hexagons | Long narrow beds (`width >> height`) where vertical staggering adds extra plants |
| **Auto Best** | Evaluates **Square**, **Hex-H**, and **Hex-V** and picks the highest yield | Hexagon or Rectangle matching winner | Maximizing plants per bed automatically (keeps **Square** on ties) |

### Why Staggered Hex Fits More Plants
In an equilateral-triangle grid with uniform plant spacing `S`:
- Neighboring rows/columns sit `S × √3 / 2 ≈ 0.866 × S` apart instead of `1.00 × S`.
- Odd rows shift sideways by `S / 2`, so every plant stays at least full distance `S` from every neighbor in all directions while packing up to **10–15.4% more plants** in typical beds.
- **Note:** On some bed sizes (like `10 ft × 4 ft` at `1.0 ft` spacing), a square grid (`4 × 10 = 40`) beats staggered hex (`39`) because the half-step edge offset drops a plant per odd row—**Auto Best** checks all three so you never lose yield accidentally.

---

## 2. Soil, Compaction & Mulch Calculator

Click **Calculators** in the top bar (or **Soil & Drip Calc** in the Tile Inspector / Field Mode) and open the **Soil & Mulch** tab.

Choose whether to calculate for the **Selected Bed** or **Whole Farm** (all visible beds).

### Inputs Explained

| Field | Plain-English Meaning | Typical Values & Guardrails |
| :--- | :--- | :--- |
| **Fill Scenario** | **New Fill (+10%)** builds a new bed and automatically adds **10%** extra soil because loose mix settles after watering. **Bed Refresh** calculates a flat top-up without adding 10%. | Use **New Fill** on new frames; **Bed Refresh** (`~5 cm`) between seasons |
| **Soil Blend Preset** | Splits your total soil into **Topsoil** (mineral body), **Compost** (nutrients & biology), and **Aeration** (perlite, pumice, or vermiculite so soil stays fluffy and drains well). | **Standard (60/30/10)**, **Mel's Mix (33/33/34)**, or **Premium Loam (40/40/20)** |
| **Bed / Top-Up Depth (cm)** | How deep the mix goes. | `15–25 cm` greens/herbs · `30 cm` general veggies · `35–45 cm` root crops · `>60 cm` prompts a Hügelkultur base note |
| **Mulch Layer (cm)** | Thickness of wood chips, bark, or straw spread on top to block weeds and slow evaporation. | `8 cm` (~3 in) is standard; set `0` to skip mulch |
| **Compost EC (dS/m)** | Salt-level reading (`Electrical Conductivity`) printed on some commercial bulk compost lab sheets. | Leave `0` if unknown; values **`>10 dS/m`** trigger a salinity warning to leach/dilute before seeding |
| **Native Clay Soil Underneath** | Check if the bed sits directly on heavy native clay. | Triggers the clay safety guardrail: **never mix sand into clay** (it can compact like concrete); top-dress with coarse mulch instead |

### Outputs Explained
- **Total Soil (`m³` and `L`):** Total volume needed across your scoped bed(s).
- **40 L Bags & Weight:** Equivalent count of standard `40 L` nursery bags and estimated damp weight (`~0.85 kg/L`).
- **Sourcing Tier:** Advises whether volume fits in a car (`<200 L`), standard bagged pickup (`200–800 L`), or bulk truck delivery (`≥800 L`).
- **Blend Split (`L`):** Liters of Topsoil, Compost, and Aeration needed to mix the selected preset.
- **Wood/Bark Mulch:** Total mulch volume (`m³`) and `50 L` mulch bag count.

---

## 3. Drip Irrigation Hydraulics Calculator

Open the **Drip Irrigation** tab inside the **Agronomic Bed Calculators** modal to size drip lines, tap flow capacity, watering duration, and irrigation zones.

### Inputs Explained

| Field | Plain-English Meaning | Tips |
| :--- | :--- | :--- |
| **Soil Texture Preset** | Automatically sets **Emitter Spacing**, **Row Spacing**, and **Emitter Flow** based on how sideways vs. downward water moves in your soil. | **Sandy** (`6" × 10" @ 0.5 GPH`), **Loam** (`12" × 12" @ 0.5 GPH`), **Clay** (`12" × 16" @ 0.5 GPH`), **Field Row** (`12" × 36" @ 0.24 GPH`) |
| **Supply Flow (GPM)** | How fast your tap, hose bib, or pump supplies water in **Gallons Per Minute**. | Measure by timing a 5-gallon bucket: `5 gal / 1 min = 5 GPM` |
| **Target Depth (in)** | How many inches of water to apply in one irrigation cycle. | `1.0 in` = standard deep weekly soak |
| **Emitter Spacing (in)** | Distance between drip holes along a single drip pipe. | Usually `12 in` for raised beds (`6 in` for sandy soil) |
| **Row / Lateral Spacing (in)** | Distance between parallel drip pipes ("laterals") across the bed's width. | On a `4 ft` (48 in) wide bed at `12 in` spacing -> **4 parallel laterals** |
| **Emitter Flow (GPH)** | Drip rate per single drip hole in **Gallons Per Hour**. | `0.5 GPH` for raised-bed tubing; `0.24 GPH` for long field tape |
| **Slope / Elevation Gain (ft)** | How many vertical feet uphill the bed sits above your water source (`0` if flat). | Gains **`>3 ft`** (`1 ft ≈ 0.433 psi` head loss) trigger a warning to use **Pressure-Compensating (PC)** emitters |

### Outputs Explained
- **Total Tubing (`ft` | laterals · emitters):** Total drip line length needed (`parallel pipes × bed length`) and total drip holes.
- **Flow Demand (`GPM`):** Combined flow of all emitters vs. your tap's **80% safe operating budget** (keeps a 20% buffer against pressure drops).
- **Runtime (`min`):** How long to run your tap/timer to deliver **Target Depth**, accounting for **90% drip application efficiency**.
- **Zones Needed:** How many separate valves/runs to split beds into when **Flow Demand** exceeds `80%` of your **Supply Flow**.

---

## 4. Glove-Friendly Field Mode

Click **Field Mode** in the top bar (shown as **Field** on narrow screens) when taking a phone or tablet out to the garden:
- **Canvas Protection:** Locks bed dragging, resize handles, edge `+` handles, and keyboard nudging/deletion so accidental touches cannot move beds.
- **Large Touch Sheet (`≥48 px`):** Tapping any bed opens a bottom quick-action card with one-tap controls:
  - **Mark Active / Move to Planned**
  - **Planted Today** (marks bed `Active` and stamps today's date in `plantedAt`)
  - **Soil & Drip Calc** (opens calculators straight to that bed)
  - **Unlock Canvas** (exits Field Mode)
