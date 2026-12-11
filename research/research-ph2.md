# **FarmPlotter Post-v1 Architecture and Implementation Plan (v1.5 to v3.0)**

This architecture specification and research plan charts the post-v1 roadmap for **FarmPlotter** from v1.5 through v3.0 atop the published React 19, react-konva, Zustand/zundo, Flask, Pydantic v2, and FarmRepository ABC baseline. Because the live GitHub repository could not be accessed during research  
1  
, every data contract, module boundary, and coding-agent scaffold below anchors exclusively to the documented v1 capabilities—atomic JSON storage, 4-edge tile snapping, row-by-column and center-gap subdivision, Active versus Planned status, and SVG/PDF/PNG export—while isolating new modules behind clean interfaces so integration requires minimal adapter wiring.  
Three empirical constraints dictate the engineering design across these four releases. First, finite-bed edge setbacks nullify the assumption that hexagonal equilateral-triangle planting always beats square grids: on narrow 3 ft and 4 ft beds at 1.0 ft plant spacing, square grids pack up to 5.0% more plants in fixed orientation (and 2.5% more even after optimizing row orientation) unless the layout solver dynamically evaluates both axes against square packing  
2  
. Second, iOS Safari's Intelligent Tracking Prevention (ITP) deletes all non-persistent script-writable storage—including IndexedDB, Cache API, and Service Worker registrations—after 7 days of browser inactivity unless the user installs the app to the Home Screen  
3  
. Third, migrating to Cloud Firestore prohibits storing a farm as a single JSON blob due to the hard 1 MiB document ceiling and 40,000-entry index limit, requiring subcollection decomposition even though subcollection documents do not count against their parent document's 1 MiB cap  
6  
.

| Release | Target Capabilities | Core Engineering Anchor | Key Risk Mitigated |
| :---- | :---- | :---- | :---- |
| **v1.5** | Orientation-aware hex packing, canopy overlap, soil/mulch/drip calculators, Konva marquee \+ block templates | Pure spatial/hydraulic solvers \+ Konva.beginUpdateBatch() 2 | Boundary plant loss on narrow beds; ![][image1] Transformer lag 2 |
| **v2.0** | Multi-year botanical-family rotation, evidence-tiered companion matrix, succession slider, nursery BOM | Time-windowed family graph \+ mortality-buffered BOM math 2 | Soil-borne pathogen carry-over; unscientific folklore advice 10 |
| **v2.5** | vite-plugin-pwa offline field mode, IndexedDB outbox, glove-friendly UI, Flask If-Match / HTTP 409 OCC | injectManifest SW \+ foreground flush \+ RFC 9110 revision checks 4 | Safari 7-day ITP storage wipes; silent multi-device overwrites 5 |
| **v3.0** | Firestore/MongoDB FarmRepository, Firebase JWT/RBAC, 7 permaculture Z-layers, rotated aerial underlays | Decomposed collections \+ TokenVerifier ABC \+ affine GSD calibration 2 | 1 MiB / 16 MiB doc ceilings; flat-grid canopy collisions 6 |

## **Version 1.5: Precision Geometry, Agronomic Calculators, and Canvas Productivity**

### **Hexagonal Equilateral-Triangle Spacing and Finite-Bed Setbacks**

Replacing v1's rectangular grid with equilateral-triangle staggered spacing maintains a uniform distance S between every adjacent plant, setting the vertical row pitch to dy \= S × √3 / 2 and shifting odd rows horizontally by S / 2  
2  
. For a bed of internal width W and height H with edge setbacks (m\_x, m\_y)—defaulting to half-gap clearance (S / 2\) or a user-defined custom\_margin to clear timber walls or drip headers—usable interior spans are U\_W \= W \- 2m\_x and U\_H \= H \- 2m\_y  
2  
. Row and column counts follow finite-floor quantization (with floating-point tolerance ε \= 10⁻⁹)  
2  
:  
![][image2]  
When center\_remainder is enabled, the solver centers the resulting lattice horizontally against the maximum span of even and odd rows and vertically against (R \- 1)dy so boundary plants never crowd one wall  
2  
. Executed boundary tests prove that finite-bed discretization frequently reverses infinite-plane expectations and depends heavily on whether staggered rows run parallel to the long axis (Hex-H) or short axis (Hex-V)  
2  
.

| Bed Dimensions (W × H) | Spacing (S) | Square Count | Hex-H Count (Rows) | Hex-V Count (Rows) | Best Hex Gain vs. Square |
| :---- | :---- | :---- | :---- | :---- | :---- |
| 10 × 4 ft | 1.0 ft | 40 | 38 (4 rows) | 39 (11 rows) | \-2.5% (Square wins; \-5.0% in Hex-H) 2 |
| 50 × 3 ft | 1.0 ft | 150 | 149 (3 rows) | 143 (57 rows) | \-0.7% (Square wins; \-4.7% in Hex-V) 2 |
| 8 × 4 ft | 1.0 ft | 32 | 30 (4 rows) | 32 (9 rows) | \+0.0% (Tie in Hex-V; \-6.3% in Hex-H) 2 |
| 10 × 4 ft | 0.75 ft | 65 | 75 (6 rows) | 68 (15 rows) | \+15.4% (Hex-H wins) 2 |
| 10 × 4 ft | 0.5 ft | 160 | 176 (9 rows) | 165 (22 rows) | \+10.0% (Hex-H wins) 2 |
| 50 × 2.5 ft | 0.5 ft | 500 | 498 (5 rows) | 518 (115 rows) | \+3.6% (Hex-V wins) 2 |

Because swapping row orientation flips a 2.5 × 50 ft bed from a loss (498 vs. 500\) to a \+3.6% gain (518 vs. 500\)  
2  
, FarmPlotter v1.5 must provide four spacing modes: square, hex\_horizontal, hex\_vertical, and hex\_auto\_best. In hex\_auto\_best, the bed inspector displays the exact plant count across square, Hex-H, and Hex-V modes so growers never lose yield to edge-remainder truncation  
2  
.

### **Canopy Density and Intercrop Overlap Modeling**

When growers tighten spacing below mature plant diameter or interplant multiple cultivars within the same bed stratum, binary center-point checks miss foliar competition. For any two plants with mature canopy radii r\_1 and r\_2 separated by center-to-center distance d, the exact circle-circle overlap area A\_overlap is 0 when d ≥ r\_1 \+ r\_2, equals π · min(r\_1, r\_2)² when one canopy encloses the other (d ≤ \|r\_1 \- r\_2\|), and otherwise evaluates via exact lens geometry  
2  
:  
![][image3]  
For two plants of canopy radius 0.30 m spaced 0.45 m apart, this equation computes 0.0408 m² of overlap, or 14.4% of an individual plant's canopy area  
2  
. FarmPlotter surfaces per-plant overlap percentages and total bed canopy coverage in the inspector, allowing growers to apply user-configured crowding thresholds—high tolerance for living-mulch ground covers versus low tolerance for disease-prone crops—since crop-specific numerical canopy-overlap yield curves were not established in the reviewed agronomic sources.

### **Raised-Bed Soil, Compaction, and Mulch Calculators**

Soil volume calculations must measure internal bed dimensions rather than exterior timber footprints and multiply V\_L \= (L\_cm × W\_cm × D\_cm) / 1000 by a 10% settling overage for initial fills, as detailed in agricultural soil calculator guidance  
19  
and commercial raised-bed soil specifications  
20  
. Crucially, the calculator separates **New Bed Fill** from **Existing Bed Refresh**, because a commercial soil supplier notes that topping up established beds solely with compost year after year produces an excessively compost-heavy root zone rather than balanced topsoil structure  
20  
.  
To prevent shallow-root stunting, the bed validator evaluates configured depth against the deepest crop assigned to that bed, drawing on calculator benchmarks  
19  
: flagging depths below 20 cm with a root-depth warning, permitting 15–25 cm for shallow greens, herbs, and strawberries, requiring 30 cm for general vegetables, recommending 35–45 cm for taproots such as carrots, parsnips, and beetroot, and suggesting Hügelkultur base layering above 60 cm  
19  
. Results output in cubic meters (recommended for bulk ordering at 800 L and above, whereas under 200 L is car-portable and 200–800 L fits standard bagged purchases) and 40 L bag counts across three blend presets—Standard (60% topsoil / 30% compost / 10% perlite), Mel's Mix (33/33/34), and Premium (40/40/20)—plus approximate delivery weight using an average garden-soil bulk density of 0.8–0.9 kg/L  
19  
.  
For surface protection and compaction prevention, Colorado State University (CSU) Extension recommends applying 3–4 inches of wood or bark chips to cushion foot traffic and prevent raindrop crusting on fine-textured clayey soils  
21  
, while University of Saskatchewan horticulture guidance recommends up to 12 cm (5 in) of mulch around trees, shrubs, and exposed bed soil alongside permanent mulched paths  
22  
. FarmPlotter's soil inspector embeds two extension guardrails: warning growers never to mix sand into clay soil (which can create concrete-like properties)  
21  
and flagging compost or soil amendments whose electrical conductivity exceeds 10 dS/m  
21  
.

### **Drip Irrigation Hydraulics and Zone Sizing Calculator**

FarmPlotter's v1.5 irrigation module translates bed geometry and soil texture into lateral footage, zone counts, and irrigation runtimes. Default emitter and lateral spacings adapt to soil capillary wicking from a commercial backyard drip guide  
23  
alongside Utah State University (USU) Extension standards specifying 6–8 mil wall thickness for single-season tape, 10–15 mil for multi-year tape, and 200-mesh filtration (stopping particles four times smaller than emitter openings)  
24  
:

| Soil Texture | Default Emitter Spacing | Default Row / Lateral Spacing | Target Emitter Rate | Design Rationale |
| :---- | :---- | :---- | :---- | :---- |
| **Sandy / Fast-Draining** | 6 in (4–8 in for onions 24 ) | 10 in (beds) 23 | 0.5–1.0 GPH 23 | Water drains vertically with narrow lateral spread 23 |
| **Loam / Raised-Bed Mix** | 12 in 23 | 12 in (beds) 23 | 0.5–0.9 GPH 23 | Balanced capillary wetting across standard root zones 23 |
| **Clay / Heavy Soil** | 12 in 23 | 16 in (beds) 23 | 0.5 GPH 23 | Wide lateral wicking; lower GPH avoids surface runoff 23 |
| **Field Row Crops** | 6–12 in (5/8 in tape) 24 | 30–72 in (2.5–6 ft) 24 | 0.16–0.45 GPH 25 | Lower flow density permits long lateral runs on 10–15 psi submains 25 |

Using bed width W\_in, length L\_in, row spacing S\_row, emitter spacing S\_emit, emitter discharge q\_GPH, supply flow Q\_sup (GPM), safety margin α \= 0.80  
25  
, and an application efficiency η\_app \= 0.90 (attainable by well-designed drip systems per Oklahoma State University Extension, versus 85% conservative baselines  
24  
), the hydraulic solver computes  
2  
:  
![][image4]  
![][image5]  
Python verification confirms that a 4 × 8 ft loam bed (12 in × 12 in grid, 0.5 GPH) requires 4 laterals (32 ft), 32 emitters, and 0.267 GPM at 0.802 in/hr, taking 83.1 minutes to deliver 1.0 net inch on 1 zone  
2  
. A 100 × 30 ft vegetable plot (36 in × 12 in grid, 0.24 GPH drip tape) requires 1,000 ft of tape (0.40 GPM per 100 ft), draws 4.00 GPM at 0.128 in/hr, and runs 519.5 minutes per net inch—consuming the full 4.00 GPM design capacity of a 5.0 GPM supply (5.0 × 0.80)  
2  
. To maintain emission uniformity within the Oklahoma State Extension threshold of ≤10% discharge variation across emitters  
27  
, the solver prompts users to keep zones roughly equal in size  
24  
, route laterals across slope or slightly downhill  
27  
, install pressure-compensating emitters and separate zone regulators when elevation varies  
24  
(converting head via ft / 2.31 \= psi  
26  
), and size Schedule 40 PVC mains so velocity never exceeds 5 ft/s  
26  
.

### **Konva Multi-Select, Block Templates, and Zundo Batching**

Multi-selection in react-konva tracks a marquee selection rectangle on Stage pointer-down when e.target \=== e.target.getStage(), testing intersection against rotated bed bounds via Konva.Util.haveIntersection(selBox, getClientRect(node)) while supporting Shift/Meta toggle clicks  
29  
. Rather than reparenting selected beds into a temporary Konva.Group—which alters node zIndex ordering—selected node references attach directly to a single Konva.Transformer instance via transformer.nodes(selectedNodes)  
29  
.  
Because Konva.Transformer modifies scaleX and scaleY rather than width and height  
29  
, onTransformEnd handlers must bake scale into explicit pixel dimensions (Math.max(minPx, node.width() \* node.scaleX())), reset scaleX and scaleY to 1, and snap before committing state  
29  
. Furthermore, mutating dozens of selected nodes during marquee drag, alignment, or **Block Template** stamping (reusable relative-coordinate JSON prefabs of grouped beds and irrigation manifolds) causes Konva.Transformer to re-measure all attached nodes on every individual property update  
9  
. Wrapping multi-node updates inside Konva.beginUpdateBatch() (supported since Konva 10.9.0) and closing via finally { finish(); } collapses transformer recalculation to a single pass  
9  
. On the Zustand state layer, because zundo does not natively coalesce bulk operations into a single undo entry, configuring a custom handleSet transaction wrapper ensures multi-bed moves and template stamps record one atomic undo/redo snapshot  
33  
.

## **Version 2.0: Temporal Crop Planning, Rotation Engines, and Procurement**

### **Multi-Year Botanical-Family Crop Rotation Engine**

Soil-borne pathogens persist across multiple growing seasons and infect entire botanical families rather than single cultivars  
10  
. University of Missouri Extension plant pathology guidance documents that tomato bacterial canker (*Clavibacter michiganensis* subsp. *michiganensis*) survives in soil residues for up to 3 years and on stakes and equipment for up to 7 months, requiring at least a 3-year break from *Solanaceae* (tomato, potato, pepper, eggplant)  
10  
, while NC State Extension specifies a 3–4 year rotation to manage black rot of *Brassicaceae*  
11  
.  
FarmPlotter v2.0 transitions beds from static labels to time-indexed PlantingEvent histories tagged with botanical family (Solanaceae, Brassicaceae, Fabaceae, Cucurbitaceae, Apiaceae, Amaryllidaceae, Asteraceae, Poaceae). Placing a crop in year Y triggers a lookback audit across \[Y \- W\_fam, Y \- 1\], defaulting W\_fam to 3 years and automatically extending to 4 years whenever a disease\_incident\_logged flag is recorded on that bed  
10  
. The engine flags family repeats with amber warnings, escalates pathogen-incident violations to red blockers, and emits a 7-month sanitization alert if stakes or trellises from an infected *Solanaceae* bed are assigned to a new bed  
10  
.

### **Evidence-Based Companion Planting Compatibility Matrix**

Extension publications emphasize that companion planting efficacy varies widely—working in specific ecological mechanisms while failing in generalized folk pairings  
12  
. FarmPlotter models pairwise crop relationships using explicit evidence\_tier, polarity, and mechanism metadata so growers can separate validated IPM strategies from unverified folklore  
12  
.

| Crop Pair | Mechanism & Ecological Role | Evidence Tier | Planner Validation Rule |
| :---- | :---- | :---- | :---- |
| **Indian mustard / collards \+ Cabbage** | Trap crop lures diamondback moth (*Plutella xylostella*) 34 | peer\_reviewed\_field | Perimeter/strip trap planting; alert if \>20% area 34 |
| **Buttercup / Blue Hubbard squash \+ Cucurbits** | Trap crop attracts striped cucumber beetle (*Acalymma vittatum*) 34 | peer\_reviewed\_field | Sow \~14 days prior to main crop; schedule pest removal 34 |
| **African marigold (*Tagetes*) \+ Tomato** | Traps *Helicoverpa armigera*; thiophene suppresses nematodes 34 | peer\_reviewed\_field | Positive IPM border/intercrop pairing 34 |
| **Alyssum / Buckwheat / Chamomile \+ Brassicas/Cucurbits** | Insectary pollen attracts hoverflies, predatory wasps, ladybugs 13 | peer\_reviewed\_field | Boosts beneficial insect score in adjacent beds 35 |
| **Legumes (*Fabaceae*) \+ Nitrogen-demanding crops** | *Rhizobium* symbiosis fixes atmospheric nitrogen 12 | extension\_recommended | Beneficial intercrop/predecessor on low-OM beds 12 |
| **Cereal rye mulch \+ Transplanted Tomato/Broccoli** | Mow-killed allelopathy suppresses weeds, spares transplants 36 | extension\_recommended | Allow transplant succession; warn against direct seeding 36 |
| **Black walnut (*Juglans nigra*) \+ *Solanaceae*** | Juglone root exudate inhibits nightshades 36 | extension\_recommended | Render exclusionary canopy/root buffer warning 36 |
| **Fennel \+ Eggplant / Sunflower \+ Potato / *Allium* \+ Bean** | Allelopathic biochemical growth suppression 37 | extension\_recommended | Antagonistic warning within shared or adjacent beds 37 |
| **Broad "repellent herb" or "improves flavor" pairings** | Generalized claims lacking controlled field consensus 13 | observational\_folklore | Hidden by default; enabled via opt-in "Show Folklore" toggle 12 |

For trap crops, a horticultural trap-cropping guide recommends capping trap area at ≤20% of the main crop footprint and seeding roughly 2 weeks ahead of the cash crop (or repeating every 2–3 weeks) alongside a mandatory pest-destruction reminder before pests migrate back onto the primary harvest  
35  
.

### **Seasonal Succession Timelines, Nursery Staging, and Mortality-Buffered BOM**

To model row, strip, mixed, and relay intercropping across a single season  
38  
, each bed accepts non-overlapping or explicitly flagged relay PlantingEvent spans defined by ISO week \[start\_week, end\_week\]. A top-mounted **Succession Timeline Slider** scrubs the Konva stage through any week t of the year: crops actively occupying beds render in solid fill, upcoming relay intercrops render as dashed outlines, and transplants still in propagation appear inside a synchronized **Nursery Staging Bench** panel back-calculated from field\_transplant\_week minus nursery\_weeks.  
Aggregating planned plantings across a season generates a **Seed and Transplant Shopping List (BOM)** that accounts for germination loss and field transplant mortality  
2  
:  
![][image6]  
On a verified test case of 100 target bed plants with an 85% germination rate, 10% field mortality buffer, and 72-cell propagation trays, the BOM outputs 112 transplants to grow, 132 seeds to sow, and 2 trays  
2  
. For direct-seeded cover crops or grains, the calculator switches to Thousand Kernel Weight (TGW) mass formulas proportional to (N\_target × TGW) / (g\_germ × (1 \- m\_field))  
39  
.

## **Version 2.5: Offline-First PWA Field Mode and Optimistic Concurrency**

### **Offline Architecture and iOS Safari Storage Constraints**

Field Mode enables greenhouse and pasture edits without cellular coverage by configuring vite-plugin-pwa with the injectManifest strategy rather than generateSW so a custom Workbox Service Worker can precache application shells while managing IndexedDB sync state  
15  
. Offline edits immediately update optimistic Zustand state and persist into two IndexedDB stores: farm\_snapshots (last server-acknowledged farm state and base\_revision) and mutation\_outbox (a FIFO log of idempotent patch operations).  
Deployment to iOS field tablets requires explicit engineering around Safari/WebKit storage rules documented by WebKit and MDN  
4  
:

| Browser Context | Per-Origin Quota (iOS 17+ / Safari 17+) | Overall Pool Quota | 7-Day ITP Eviction Risk | Engineering Mitigation in v2.5 |
| :---- | :---- | :---- | :---- | :---- |
| **iOS Safari Browser Tab** | \~60% of disk 4 | \~80% of disk 4 | **High** — deletes IndexedDB, Cache, & SW after 7 days without tab interaction 3 | Detect non-standalone mode; prompt "Add to Home Screen" 5 |
| **iOS Home Screen PWA** | \~60% of disk 4 | \~80% of disk 4 | **Exempt** — standalone context tracks its own active usage 4 | Call navigator.storage.persist() on boot 4 |
| **iOS Embedded** WKWebView | \~15% of disk 4 | \~20% of disk 4 | Subject to best-effort eviction 41 | Wrap all writes in QuotaExceededError pruning 4 |
| **Desktop Chrome / Edge** | \~60% of disk 42 | Shared pool | No 7-day ITP cap 5 | Keep active IndexedDB working set well below \~100 MB 42 |

Two WebKit quirks must shape the sync engine. First, navigator.storage.estimate() does not expose usageDetails in Safari  
44  
, so quota gauges must rely strictly on usage and quota while catching QuotaExceededError  
4  
. Second, because WebKit evicts Service Worker registrations after 7 days in browser tabs  
5  
and Background Sync API (SyncManager) support in iOS WebKit was not established in the reviewed documentation, FarmPlotter must not depend on background sync. Instead, an explicit **foreground flush loop** triggers on online, visibilitychange, app focus, and a manual "Sync Now" badge.

### **Glove-Friendly Mobile Field UX**

Touch usability research by Parhi, Karlson, and Bederson (cited by Nielsen Norman Group) establishes a minimum touch target of 1 cm × 1 cm for quick, accurate selection  
45  
, aligning with the iOS Human Interface Guidelines minimum of 44 × 44 px  
46  
. When viewport width drops below 768 px or the user toggles **Field Mode**, FarmPlotter locks accidental canvas drag-and-resize (draggable={false}, hiding Konva.Transformer handles), enlarges action buttons and quantity steppers to ≥48 CSS px, and routes bed taps into a single-handed bottom action sheet for Planned → Active → Harvested transitions, drip run logging, and disease-incident flags.

### **Optimistic Concurrency Control and HTTP 409 Conflict Resolution**

To prevent silent overwrites when an offline tablet reconnects after concurrent desktop edits, every farm resource carries a monotonically increasing integer revision returned by Flask in both JSON and an HTTP ETag: "rev-\<n\>" header per RFC 9110  
14  
. All PUT and batch-sync POST endpoints require If-Match: "rev-\<n\>" (returning 428 Precondition Required if omitted) and include an idempotency\_key so retries remain safe  
14  
.  
Inside FarmRepository, the persistence transaction verifies current.revision \== expected\_revision. On mismatch, Flask aborts and returns 409 Conflict containing { "error": "revision\_conflict", "server\_revision": current.revision, "server\_state": ... }  
14  
. The React client then runs a **three-way structural diff** across (base\_snapshot, local\_outbox\_patches, server\_state): edits touching disjoint bed\_ids or non-overlapping PlantingEvent windows rebase automatically onto server\_state and retry with the updated ETag, whereas overlapping edits to the same bed open a side-by-side Conflict Resolution modal.

## **Version 3.0: Cloud Persistence, Multi-User Auth, Permaculture Layers, and Aerial Mapping**

### **Migrating** FarmRepository **from Local JSON to Firestore or MongoDB**

Preserving v1's FarmRepository ABC lets FarmPlotter support cloud storage without rewriting domain solvers, provided the schema avoids monolithic-document limits. Firestore caps individual documents at 1 MiB (1,048,576 bytes), nested maps/arrays at depth 20, indexed field values at 1,500 bytes, and per-document index entries at 40,000, with a 270-second transaction timeout and a 10 MiB API request ceiling  
6  
. Crucially, subcollections under a document do not count toward the parent document's 1 MiB limit  
7  
. MongoDB raises the BSON document limit to 16 MiB, though approaching or exceeding 16 MiB causes MongoDB Search indexing failures and stale indexes  
18  
.

| Decision Factor | Cloud Firestore (FirestoreFarmRepository) | MongoDB (MongoFarmRepository) |
| :---- | :---- | :---- |
| **Scale & Document Ceiling** | 1 MiB/doc 6 ; split into farms/{id}/beds/{bedId} & plantings subcollections 7 | 16 MiB BSON/doc 18 ; normalize beds & plantings collections for multi-year growth |
| **Query & Aggregation** | Restricted (single inequality filter/query; no native full-text search) 51 | Full aggregation pipelines for multi-farm BOM and family rotation audits |
| **Offline & Hosting Model** | Managed GCP serverless; 1 GiB, 50k reads, 20k writes/day free tier 6 | Self-hostable Docker or managed cloud; Flask \+ v2.5 IndexedDB outbox handles offline sync |
| **Lifecycle Caveat** | Deleting a parent doc does **not** delete subcollections; needs recursive delete 49 | Must maintain compound indexes on (farm\_id, bed\_id, season\_year) |

In either backend, v3.0 normalizes each farm across four collections: farms (metadata, revision, member\_roles, underlay), beds (geometry, soil blend, irrigation zone), plantings (temporal crops, botanical family, nursery timing), and audit\_log (append-only revision history). Note that FirestoreFarmRepository.delete\_farm\_recursive() must explicitly walk and batch-delete child subcollections because Firestore parent deletion leaves orphaned subcollection documents intact  
49  
.

### **Multi-User Authentication and Role-Based Access Control**

Multi-user teams authenticate via Firebase Authentication on the client and pass Authorization: Bearer \<id\_token\> to Flask  
52  
. Backend middleware calls firebase\_admin.auth.verify\_id\_token(token, check\_revoked=True) to validate signature, exp, iat, aud, iss, and sub  
52  
. Farm-level roles (owner, editor, field\_worker) live on the farms document and optionally mirror to Firebase custom claims via set\_custom\_user\_claims (bearing in mind that custom claims update only upon token refresh and must never be trusted outside verified JWT payloads)  
55  
. Isolating token verification behind a TokenVerifier ABC with FirebaseTokenVerifier in production and MockTokenVerifier in pytest keeps backend tests fast and credential-free  
16  
.

### **Permaculture Seven-Layer Canopy Architecture**

To model agroforestry and polyculture guilds beyond flat 2D beds, v3.0 assigns every placement a z\_layer (1–7) following Robert Hart's seven-layer forest-garden framework  
17  
:

1. **Layer 1 — Canopy:** Tall fruit and nut trees  
2. 17  
3. .  
4. **Layer 2 — Lower Tree (Understory):** Dwarf fruit and nut trees  
5. 17  
6. .  
7. **Layer 3 — Shrub:** Fruit bushes such as currants and berries  
8. 17  
9. .  
10. **Layer 4 — Herbaceous:** Culinary/medicinal herbs, companion, and pollinator-attracting plants  
11. 17  
12. .  
13. **Layer 5 — Ground Cover:** Edible plants functioning as living mulch  
14. 17  
15. .  
16. **Layer 6 — Rhizosphere:** Root and tuber crops  
17. 17  
18. .  
19. **Layer 7 — Vertical:** Vines and climbers  
20. 17  
21. .

Canopy circle-circle overlap checks in v3.0 run within compatible strata—allowing Layer 5 living mulches and Layer 6 root crops beneath Layer 1–3 trees while still enforcing intra-layer spacing—and Konva renders each Z-layer as a toggleable visual group.

### **Rotated Aerial and Satellite Map Underlays**

To align beds with drone orthomosaics or angled satellite captures, MapUnderlayLayer calibrates an image overlay from two user-clicked ground landmarks P\_1, P\_2 separated by known real-world distance D\_m (meters) along compass bearing β (degrees)  
2  
:  
![][image7]  
Pixel coordinates (p\_x, p\_y) map into world meters (w\_x, w\_y) around image center (W\_img / 2, H\_img / 2\) and anchor (x\_0, y\_0) via center-pivoted affine rotation  
2  
:  
![][image8]  
In a verified calibration test on a 1000 × 800 px aerial image with landmarks at (100, 200\) and (500, 300\) representing 20.0 m at 0° bearing, this formulation computes GSD \= 0.04851 m/px and rotation \= \-14.04°, reconstructing the world vector at exactly 20.0000 m with 0.000000 m vertical error  
2  
.

## **Updated Data Contracts, SDD Specifications, and Coding-Agent Scaffolds**

### **Automated Pydantic v2 to TypeScript Contract Generation**

Pydantic v2 models remain the canonical schema source across releases. A pre-build script exports JSON schemas from backend models and runs pydantic-to-typescript to regenerate frontend/src/types/farm.generated.ts, preventing frontend/backend serialization drift across v1.5–v3.0  
56  
.

### **API Endpoint Specifications (v2.0 to v3.0)**

| Endpoint | Method | Required Headers | Payload / Parameters | Status Codes & Semantics |
| :---- | :---- | :---- | :---- | :---- |
| /api/v2/farms/\<farm\_id\> | GET | Authorization: Bearer \<jwt\> | ?as\_of\_week=YYYY-Www | 200 OK, ETag: "rev-\<n\>", decomposed farm \+ beds \+ filtered plantings 14 |
| /api/v2/farms/\<farm\_id\> | PUT | Bearer \<jwt\>, If-Match: "rev-\<n\>" | Farm delta \+ idempotency\_key | 200 OK (new ETag), 409 Conflict (server\_state), or 428 14 |
| /api/v2/farms/\<farm\_id\>/sync-batch | POST | Bearer \<jwt\>, If-Match: "rev-\<n\>" | Ordered OutboxMutation\[\] | Transactional batch apply; 200 OK or 409 Conflict 14 |
| /api/v2/farms/\<farm\_id\>/rotation-audit | POST | Bearer \<jwt\> | bed\_id, crop\_id, season\_year | Returns family cooldown violations & stake sanitization alerts 10 |
| /api/v2/farms/\<farm\_id\>/bom | GET | Bearer \<jwt\> | ?season\_year=YYYY\&tray\_cells=72 | Aggregated soil/mulch volumes, drip parts, buffered seeds & trays 2 |

### **Coding-Agent Implementation Scaffolds**

#### **1\. Backend Domain Models, Spacing, Nursery BOM, and Aerial Calibration (**backend/app/domain/v2\_models.py**)**

```py
from __future__ import annotations
import math
from enum import IntEnum, StrEnum
from typing import Literal, Optional
from pydantic import BaseModel, Field


class SpacingMode(StrEnum):
    SQUARE = "square"
    HEX_HORIZONTAL = "hex_horizontal"
    HEX_VERTICAL = "hex_vertical"
    HEX_AUTO_BEST = "hex_auto_best"


class MarginMode(StrEnum):
    HALF_GAP = "half_gap"
    CUSTOM = "custom"


class ZLayer(IntEnum):
    CANOPY = 1
    UNDERSTORY = 2
    SHRUB = 3
    HERBACEOUS = 4
    GROUND_COVER = 5
    RHIZOSPHERE = 6
    VERTICAL = 7


class PlantPoint(BaseModel):
    row: int
    col: int
    x_m: float
    y_m: float
    z_layer: ZLayer = ZLayer.HERBACEOUS


class HexLayoutResult(BaseModel):
    chosen_mode: SpacingMode
    plant_count: int
    square_baseline_count: int
    gain_pct: float
    rows: int
    row_pitch_m: float
    points: list[PlantPoint]


class MapUnderlayCalibration(BaseModel):
    image_url: str
    image_width_px: int = Field(gt=0)
    image_height_px: int = Field(gt=0)
    gsd_m_per_px: float = Field(gt=0)
    rotation_deg: float = 0.0
    anchor_world_x_m: float = 0.0
    anchor_world_y_m: float = 0.0
    opacity: float = Field(default=0.75, ge=0.0, le=1.0)


class PlantingEvent(BaseModel):
    id: str
    bed_id: str
    crop_id: str
    botanical_family: str
    z_layer: ZLayer = ZLayer.HERBACEOUS
    season_year: int
    start_week: str
    end_week: str
    status: Literal["planned", "nursery", "active", "harvested"] = "planned"
    disease_incident_logged: bool = False
    pathogen_cooldown_years: int = Field(default=3, ge=1, le=6)


class FarmDocumentV3(BaseModel):
    farm_id: str
    revision: int = Field(default=1, ge=1)
    owner_uid: str
    member_roles: dict[str, Literal["owner", "editor", "field_worker"]] = Field(default_factory=dict)
    underlay: Optional[MapUnderlayCalibration] = None


def _hex_grid(
    width_m: float, height_m: float, spacing_m: float,
    margin_mode: MarginMode, custom_margin_m: float, center_remainder: bool, swap_axes: bool
) -> tuple[list[PlantPoint], int, float]:
    w, h = (height_m, width_m) if swap_axes else (width_m, height_m)
    dy = spacing_m * math.sqrt(3.0) / 2.0
    margin = spacing_m / 2.0 if margin_mode == MarginMode.HALF_GAP else custom_margin_m
    usable_w, usable_h = w - 2.0 * margin, h - 2.0 * margin
    if usable_w < -1e-9 or usable_h < -1e-9:
        return [], 0, dy

    rows = int(math.floor(usable_h / dy + 1e-9)) + 1
    rem_y = max(0.0, usable_h - (rows - 1) * dy)
    start_y = margin + (rem_y / 2.0 if center_remainder else 0.0)

    cols_even = int(math.floor(usable_w / spacing_m + 1e-9)) + 1
    cols_odd = int(math.floor((usable_w - spacing_m / 2.0) / spacing_m + 1e-9)) + 1 if usable_w >= spacing_m / 2.0 - 1e-9 else 0
    max_span = max((cols_even - 1) * spacing_m if cols_even else 0.0, spacing_m / 2.0 + (cols_odd - 1) * spacing_m if cols_odd else 0.0)
    start_x = margin + (max(0.0, usable_w - max_span) / 2.0 if center_remainder else 0.0)

    pts: list[PlantPoint] = []
    for r in range(rows):
        py = start_y + r * dy
        cols = cols_even if r % 2 == 0 else cols_odd
        offset = 0.0 if r % 2 == 0 else spacing_m / 2.0
        for c in range(cols):
            px = start_x + offset + c * spacing_m
            pts.append(PlantPoint(row=r, col=c, x_m=py if swap_axes else px, y_m=px if swap_axes else py))
    return pts, rows, dy


def solve_optimal_spacing(
    width_m: float, height_m: float, spacing_m: float,
    mode: SpacingMode = SpacingMode.HEX_AUTO_BEST,
    margin_mode: MarginMode = MarginMode.HALF_GAP,
    custom_margin_m: float = 0.0,
    center_remainder: bool = True,
) -> HexLayoutResult:
    sq_cols = int(math.floor(width_m / spacing_m + 1e-9))
    sq_rows = int(math.floor(height_m / spacing_m + 1e-9))
    sq_count = max(0, sq_cols * sq_rows)

    pts_h, rows_h, dy = _hex_grid(width_m, height_m, spacing_m, margin_mode, custom_margin_m, center_remainder, False)
    pts_v, rows_v, _ = _hex_grid(width_m, height_m, spacing_m, margin_mode, custom_margin_m, center_remainder, True)

    if mode == SpacingMode.HEX_HORIZONTAL:
        chosen, pts, rows = mode, pts_h, rows_h
    elif mode == SpacingMode.HEX_VERTICAL:
        chosen, pts, rows = mode, pts_v, rows_v
    elif len(pts_h) >= len(pts_v):
        chosen, pts, rows = SpacingMode.HEX_HORIZONTAL, pts_h, rows_h
    else:
        chosen, pts, rows = SpacingMode.HEX_VERTICAL, pts_v, rows_v

    gain = ((len(pts) - sq_count) / sq_count * 100.0) if sq_count > 0 else 0.0
    return HexLayoutResult(
        chosen_mode=chosen, plant_count=len(pts), square_baseline_count=sq_count,
        gain_pct=round(gain, 2), rows=rows, row_pitch_m=round(dy, 5), points=pts,
    )


def compute_nursery_bom(
    target_plants: int, germination_rate: float = 0.85,
    field_mortality_buffer: float = 0.10, tray_cells: int = 72
) -> dict[str, int]:
    transplants = math.ceil(target_plants / (1.0 - field_mortality_buffer))
    seeds = math.ceil(transplants / germination_rate)
    trays = math.ceil(transplants / tray_cells)
    return {"target_plants": target_plants, "transplants_to_grow": transplants, "seeds_to_sow": seeds, "trays_needed": trays}


def calibrate_underlay_two_point(
    p1_px: tuple[float, float], p2_px: tuple[float, float],
    known_dist_m: float, known_bearing_deg: float = 0.0
) -> tuple[float, float]:
    dx, dy = p2_px[0] - p1_px[0], p2_px[1] - p1_px[1]
    gsd = known_dist_m / math.hypot(dx, dy)
    rotation_deg = known_bearing_deg - math.degrees(math.atan2(dy, dx))
    return gsd, rotation_deg
```

#### **2\. Flask OCC Repository, HTTP 409 Handler, and Auth Verification (**backend/app/infra/occ\_auth.py**)**

```py
from __future__ import annotations
from abc import ABC, abstractmethod
from functools import wraps
from typing import Any, Callable
from flask import g, jsonify, request


class RevisionConflictError(Exception):
    def __init__(self, expected_rev: int, server_rev: int, server_state: dict[str, Any]):
        self.expected_rev = expected_rev
        self.server_rev = server_rev
        self.server_state = server_state
        super().__init__(f"Revision conflict: expected {expected_rev}, found {server_rev}")


class FarmRepositoryV3(ABC):
    @abstractmethod
    def get_farm(self, farm_id: str) -> dict[str, Any] | None: ...

    @abstractmethod
    def save_with_occ(self, farm_id: str, expected_revision: int, payload: dict[str, Any]) -> dict[str, Any]: ...

    @abstractmethod
    def delete_farm_recursive(self, farm_id: str) -> None: ...


class TokenVerifier(ABC):
    @abstractmethod
    def verify(self, id_token: str) -> dict[str, Any]: ...


class FirebaseTokenVerifier(TokenVerifier):
    def verify(self, id_token: str) -> dict[str, Any]:
        from firebase_admin import auth
        return auth.verify_id_token(id_token, check_revoked=True)


class MockTokenVerifier(TokenVerifier):
    def __init__(self, uid: str = "test-user", claims: dict[str, Any] | None = None):
        self.uid = uid
        self.claims = claims or {}

    def verify(self, id_token: str) -> dict[str, Any]:
        return {"uid": self.uid, **self.claims}


def require_auth(verifier: TokenVerifier) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @wraps(fn)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            header = request.headers.get("Authorization", "")
            if not header.startswith("Bearer "):
                return jsonify({"error": "missing_bearer_token"}), 401
            try:
                g.jwt_claims = verifier.verify(header.removeprefix("Bearer ").strip())
            except Exception:
                return jsonify({"error": "invalid_or_revoked_token"}), 401
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def handle_farm_put(repo: FarmRepositoryV3, farm_id: str) -> tuple[Any, int, dict[str, str]]:
    if_match = request.headers.get("If-Match", "").strip('"')
    if not if_match.startswith("rev-"):
        return jsonify({"error": "if_match_required"}), 428, {}
    expected_rev = int(if_match.removeprefix("rev-"))
    try:
        updated = repo.save_with_occ(farm_id, expected_rev, request.get_json(force=True))
        return jsonify(updated), 200, {"ETag": f'"rev-{updated["revision"]}"'}
    except RevisionConflictError as err:
        return jsonify({
            "error": "revision_conflict",
            "expected_revision": err.expected_rev,
            "server_revision": err.server_rev,
            "server_state": err.server_state,
        }), 409, {"ETag": f'"rev-{err.server_rev}"'}
```

#### **3\. Frontend Konva Multi-Node Batch Transform and iOS-Aware IndexedDB Outbox (**frontend/src/field/offlineSync.ts**)**

```ts
import Konva from "konva";
import { openDB, type DBSchema } from "idb";

export interface OutboxMutation {
  id: string;
  farmId: string;
  baseRevision: number;
  patch: Record<string, unknown>;
  createdAtIso: string;
}

interface FarmPlotterDB extends DBSchema {
  farm_snapshots: { key: string; value: { farmId: string; revision: number; state: unknown } };
  mutation_outbox: { key: string; value: OutboxMutation; indexes: { "by-farm": string } };
}

export async function requestDurableStorage(): Promise<{ persisted: boolean; isStandalone: boolean }> {
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches
    || Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
  let persisted = false;
  if (navigator.storage?.persisted) {
    persisted = await navigator.storage.persisted();
    if (!persisted && navigator.storage.persist) {
      persisted = await navigator.storage.persist();
    }
  }
  return { persisted, isStandalone };
}

export async function enqueueOfflineMutation(mutation: OutboxMutation): Promise<void> {
  const db = await openDB<FarmPlotterDB>("farmplotter-v25", 1, {
    upgrade(upgradeDb) {
      upgradeDb.createObjectStore("farm_snapshots", { keyPath: "farmId" });
      const outbox = upgradeDb.createObjectStore("mutation_outbox", { keyPath: "id" });
      outbox.createIndex("by-farm", "farmId");
    },
  });
  await db.put("mutation_outbox", mutation);
}

export function applyMultiNodeBatchTransform(
  selectedNodes: Konva.Node[],
  commitToStore: (updates: Array<{ id: string; x: number; y: number; width: number; height: number; rotation: number }>) => void,
  minSizePx = 12
): void {
  const finishBatch = Konva.beginUpdateBatch();
  const committed: Array<{ id: string; x: number; y: number; width: number; height: number; rotation: number }> = [];
  try {
    for (const node of selectedNodes) {
      const nextW = Math.max(minSizePx, node.width() * node.scaleX());
      const nextH = Math.max(minSizePx, node.height() * node.scaleY());
      node.setAttrs({ width: nextW, height: nextH, scaleX: 1, scaleY: 1 });
      committed.push({
        id: node.id(),
        x: node.x(),
        y: node.y(),
        width: nextW,
        height: nextH,
        rotation: node.rotation(),
      });
    }
  } finally {
    finishBatch();
  }
  commitToStore(committed);
}
```

#### **Works cited**

1. [https\://github.com/padhu-babu/FarmPlotter](https://github.com/padhu-babu/FarmPlotter)  
2. unknown\_url  
3. Tracking Prevention in WebKit, [https\://webkit.org/tracking-prevention/](https://webkit.org/tracking-prevention/)  
4. Updates to Storage Policy \| WebKit, [https\://webkit.org/blog/14403/updates-to-storage-policy/](https://webkit.org/blog/14403/updates-to-storage-policy/)  
5. Is IndexedDB on Safari guaranteed to be persistent? \- Stack Overflow, [https\://stackoverflow.com/questions/50795409/is-indexeddb-on-safari-guaranteed-to-be-persistent](https://stackoverflow.com/questions/50795409/is-indexeddb-on-safari-guaranteed-to-be-persistent)  
6. Usage and limits \| Firestore \- Firebase \- Google, [https\://firebase.google.com/docs/firestore/quotas](https://firebase.google.com/docs/firestore/quotas)  
7. Firestore: Does Max Document size 1MB also apply to subcollections?, [https\://stackoverflow.com/questions/71203998/firestore-does-max-document-size-1mb-also-apply-to-subcollections](https://stackoverflow.com/questions/71203998/firestore-does-max-document-size-1mb-also-apply-to-subcollections)  
8. Storage size calculations \| Firestore \- Firebase \- Google, [https\://firebase.google.com/docs/firestore/storage-size](https://firebase.google.com/docs/firestore/storage-size)  
9. HTML5 Canvas Batch Updates of Selected Shapes \- Konva.js, [https\://konvajs.org/docs/select\_and\_transform/Batch\_Updates.html](https://konvajs.org/docs/select_and_transform/Batch_Updates.html)  
10. Tips for Early Disease Control for Home Gardeners, [https\://ipm.missouri.edu/meg/index.cfm?ID=672](https://ipm.missouri.edu/meg/index.cfm?ID=672)  
11. Black Rot of Brassicas \| NC State Extension Publications, [https\://content.ces.ncsu.edu/black-rot-of-brassicas](https://content.ces.ncsu.edu/black-rot-of-brassicas)  
12. Companion Planting: Myth or Truth? \| Mississippi State University, [https\://extension.msstate.edu/blogs/extension-for-real-life/companion-planting-myth-or-truth](https://extension.msstate.edu/blogs/extension-for-real-life/companion-planting-myth-or-truth)  
13. Companion Planting Research: What Science Actually Proves, [https\://growperma.com/blog/companion-planting-research-what-science-actually-proves](https://growperma.com/blog/companion-planting-research-what-science-actually-proves)  
14. HTTP 409 Conflict — Meaning, Causes & Fixes \| DevTools, [https\://www\.devtools.tools/http-status/409](https://www.devtools.tools/http-status/409)  
15. Runtime caching with inject Manifest \#62 \- vite-pwa/docs \- GitHub, [https\://github.com/vite-pwa/docs/issues/62](https://github.com/vite-pwa/docs/issues/62)  
16. Mock a token for flask unit tests \- firebase-admin-python SDK, [https\://stackoverflow.com/questions/57434415/mock-a-token-for-flask-unit-tests-firebase-admin-python-sdk](https://stackoverflow.com/questions/57434415/mock-a-token-for-flask-unit-tests-firebase-admin-python-sdk)  
17. Seven Layers of a Food Forest \| CRC Research, [https\://www\.crcresearch.org/crc-blog/seven-layers-food-forest](https://www.crcresearch.org/crc-blog/seven-layers-food-forest)  
18. MongoDB Search Compatibility and Limitations, [https\://www\.mongodb.com/docs/search/deployment/feature-compatibility/](https://www.mongodb.com/docs/search/deployment/feature-compatibility/)  
19. Raised Bed Soil Calculator – Soil Volume, Mix & Bag ... \- Agri Farming, [https\://www\.agrifarming.in/raised-bed-soil-calculator](https://www.agrifarming.in/raised-bed-soil-calculator)  
20. Raised-Bed Soil, Depth & Quantity Guide \- Specialty Soils, [https\://www\.specialitysoils.com/projects/raised-beds/](https://www.specialitysoils.com/projects/raised-beds/)  
21. Soil Compaction \- Colorado State University Extension, [https\://extension.colostate.edu/resource/soil-compaction/](https://extension.colostate.edu/resource/soil-compaction/)  
22. Soil Compaction \- Gardening at USask \- College of Agriculture and, [https\://gardening.usask.ca/articles-and-lists/articles-healthysoils/soil-compaction.php](https://gardening.usask.ca/articles-and-lists/articles-healthysoils/soil-compaction.php)  
23. Drip Irrigation Emitter Spacing & GPH Calculator by Soil Type, [https\://mybackyardkit.com/irrigation/drip-emitter-spacing-guide/](https://mybackyardkit.com/irrigation/drip-emitter-spacing-guide/)  
24. Drip Irrigation for Commercial Vegetable and Fruit Production, [https\://extension.usu.edu/irrigation/research/drip-irrigation-for-commercial-vegetable-and-fruit-production](https://extension.usu.edu/irrigation/research/drip-irrigation-for-commercial-vegetable-and-fruit-production)  
25. Drip Irrigation Calculator — Emitters, GPH and Zones, [https\://irrigationcalc.com/calculators/drip/drip-irrigation-calculator](https://irrigationcalc.com/calculators/drip/drip-irrigation-calculator)  
26. Simple Calculations for Drip Irrigation \- Extension Publications, [https\://publications.mgcafe.uky.edu/sites/publications.ca.uky.edu/files/HO122.pdf](https://publications.mgcafe.uky.edu/sites/publications.ca.uky.edu/files/HO122.pdf)  
27. Drip Irrigation Systems \- Oklahoma State University Extension, [https\://extension.okstate.edu/fact-sheets/drip-irrigation-systems](https://extension.okstate.edu/fact-sheets/drip-irrigation-systems)  
28. Drip Irrigation Design and Management Considerations for, [https\://extensionpubs.unl.edu/publication/g1739/na/html/view](https://extensionpubs.unl.edu/publication/g1739/na/html/view)  
29. HTML5 Canvas Shape select, resize and rotate \- Konva.js, [https\://konvajs.org/docs/select\_and\_transform/Basic\_demo.html](https://konvajs.org/docs/select_and_transform/Basic_demo.html)  
30. How to attach the Konvajs Transformer to multiple shapes without, [https\://github.com/konvajs/konva/issues/864](https://github.com/konvajs/konva/issues/864)  
31. HTML5 Canvas Transform and Resize events \- Konva.js, [https\://konvajs.org/docs/select\_and\_transform/Transform\_Events.html](https://konvajs.org/docs/select_and_transform/Transform_Events.html)  
32. Konva.Transformer \| Konva \- JavaScript Canvas 2d Library, [https\://konvajs.org/api/Konva.Transformer.html](https://konvajs.org/api/Konva.Transformer.html)  
33. Batch specific updates for undo/redo? · Issue \#74 · charkour/zundo, [https\://github.com/charkour/zundo/issues/74](https://github.com/charkour/zundo/issues/74)  
34. Application of Trap Cropping as Companion Plants for ... \- PMC \- NIH, [https\://pmc.ncbi.nlm.nih.gov/articles/PMC6316212/](https://pmc.ncbi.nlm.nih.gov/articles/PMC6316212/)  
35. Trap Crops to Control Pests \- Gardenia.net, [https\://www\.gardenia.net/guide/trap-cropping-to-control-pests](https://www.gardenia.net/guide/trap-cropping-to-control-pests)  
36. Companion Planting in Gardening \| VCE Publications \- Virginia Tech, [https\://www\.pubs.ext.vt.edu/SPES/spes-620.html](https://www.pubs.ext.vt.edu/SPES/spes-620.html)  
37. The Art of Companion Planting \- UA Cooperative Extension, [https\://extension.arizona.edu/sites/default/files/attachment/CompanionPlantingApr2023.pdf](https://extension.arizona.edu/sites/default/files/attachment/CompanionPlantingApr2023.pdf)  
38. Trap Crops, Intercropping and Companion Planting, [https\://rutherford.tennessee.edu/wp-content/uploads/sites/200/2022/05/W235-F-Trap-Crops-Intercropping-and-Companion-Planting.pdf](https://rutherford.tennessee.edu/wp-content/uploads/sites/200/2022/05/W235-F-Trap-Crops-Intercropping-and-Companion-Planting.pdf)  
39. Achieving Optimal Seeding Rates \- Decisive Farming, [https\://decisivefarming.com/achieving-optimal-seeding-rates/](https://decisivefarming.com/achieving-optimal-seeding-rates/)  
40. Seed Rate Calculation \- Foundation for Arable Research, [https\://www\.far.org.nz/resources/seed-rate-calculation](https://www.far.org.nz/resources/seed-rate-calculation)  
41. Storage quotas and eviction criteria \- Web APIs \- MDN Web Docs, [https\://developer.mozilla.org/en-US/docs/Web/API/Storage\_API/Storage\_quotas\_and\_eviction\_criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)  
42. \[P2\]\[docs\] Browser storage guidance: quotas, persist(), eviction, and, [https\://github.com/libredb/libredb-database/issues/63](https://github.com/libredb/libredb-database/issues/63)  
43. WebKit will delete all local storage (including Indexed DB, etc.) after, [https\://www\.reddit.com/r/javascript/comments/foqxp9/webkit\_will\_delete\_all\_local\_storage\_including/](https://www.reddit.com/r/javascript/comments/foqxp9/webkit_will_delete_all_local_storage_including/)  
44. Working with the Storage API \- Raymond Camden, [https\://www\.raymondcamden.com/2023/08/25/working-with-the-storage-api](https://www.raymondcamden.com/2023/08/25/working-with-the-storage-api)  
45. Touch Targets on Touchscreens \- NN/G, [https\://www\.nngroup.com/articles/touch-target-size/](https://www.nngroup.com/articles/touch-target-size/)  
46. M002 \- Providing adequate touch target size / Ensuring that touch, [https\://w3c.github.io/Mobile-A11y-TF-Note/Techniques/M002](https://w3c.github.io/Mobile-A11y-TF-Note/Techniques/M002)  
47. Quotas and limits \| Firestore in Native mode, [https\://docs.cloud.google.com/firestore/quotas](https://docs.cloud.google.com/firestore/quotas)  
48. Does 1 mb size limit apply to a sub collection in inside a document, [https\://stackoverflow.com/questions/71792147/does-1-mb-size-limit-apply-to-a-sub-collection-in-inside-a-document-in-firestore](https://stackoverflow.com/questions/71792147/does-1-mb-size-limit-apply-to-a-sub-collection-in-inside-a-document-in-firestore)  
49. Cloud Firestore Document Size Limit \- firebase \- Stack Overflow, [https\://stackoverflow.com/questions/77881124/cloud-firestore-document-size-limit](https://stackoverflow.com/questions/77881124/cloud-firestore-document-size-limit)  
50. Document size limit 16 MB \- Working with Data \- MongoDB, [https\://www\.mongodb.com/community/forums/t/document-size-limit-16-mb/7114](https://www.mongodb.com/community/forums/t/document-size-limit-16-mb/7114)  
51. Firestore Query & Record Limitations: How To Work Around It, [https\://estuary.dev/blog/firestore-limitations/](https://estuary.dev/blog/firestore-limitations/)  
52. Verify ID Tokens \| Firebase Authentication \- Google, [https\://firebase.google.com/docs/auth/admin/verify-id-tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens)  
53. Flask method for logging in a user from firebase users \- Reddit, [https\://www\.reddit.com/r/flask/comments/196rotl/flask\_method\_for\_logging\_in\_a\_user\_from\_firebase/](https://www.reddit.com/r/flask/comments/196rotl/flask_method_for_logging_in_a_user_from_firebase/)  
54. flask-firebase-admin \- PyPI, [https\://pypi.org/project/flask-firebase-admin/](https://pypi.org/project/flask-firebase-admin/)  
55. Control Access with Custom Claims and Security Rules \- Firebase, [https\://firebase.google.com/docs/auth/admin/custom-claims](https://firebase.google.com/docs/auth/admin/custom-claims)  
56. GitHub \- phillipdupuis/pydantic-to-typescript: CLI Tool for converting, [https\://github.com/phillipdupuis/pydantic-to-typescript](https://github.com/phillipdupuis/pydantic-to-typescript)

[image1]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADsAAAAWCAYAAAB+F+RbAAADYElEQVR4Xu2XWahNURjHP/M8kyFChEIyJvMDma8HMoS88ODBmDFyI0OG8EDyoks8IIVShpCQDKVIZB6SIZkTGf//8+3dWfu7e+9z7tn3XB786lf3ft/a56y19vrWWkfkP/8cg+AGOA/WDab+LvVgNRtMwFg4E9aHW+BtWMPJN4YVnf9zpgocAEfCpiYXRjN4Bta2iQTsh4e9v6vDn3B8Oi394SFYwYmViPbwKDwFV8CV8A48LjqTYXBizsHuNuFxDT6HL+ATKT55C+FTeA/eh7dgTdgF9vHacBI5WL5tlyVwu4llxVL4Eo4ycS5NDuahaCcsmyTzFw6D7+Fv0Qm0tIWf4GAJf1Oz4E3RiXUpLzpBQ0w8ls3wC+xlEx6cYXa00MQ54xxEOxO3rIPT4TfRN1w5mE6tqGMm5tMBXhAtlTA4EZdsMIoxogNZZhMOnFEuo6smPgdeMbEwzotOzD7R75oUTKcmgsvZ0kT0GW5+fL5jMJ2iEfwFu9qEpY5oPb2T4E5n4a7HwbKdCwex1cQs/Fy+GdJbdLAX0+kUe2APE6sluklxVXEgs+HQQIs0d+ECG7TMF/3ybTZhaC3a7o0TY219hpOdWBjs4Hrnf64OflY3J8Z6tLW6S7Sdayu3gQPf/hEbtHDX5YeMtgnDVNF2fJM+zb1Yps1hLRzu/D9N9DkOhrQRPQGSwHPYlliASvCr6BezNuI4INpusRPr5MXs8rNwgrgkfVj/r0U3xAai9coVloRC0dMiEn/ToXYJuXAD4KSwXtk5H56rHGxnJ2bhUWXrk6wRfXYR3CvBJZ0LfAk8NmN5ILqTVbUJB9YzOzbDxP067mfiLly+G21QtAS+w8eilwiel0lgqXCTimW3aIf72oTHCPgD7rAJ0aWZqd55iY/KHxR93r8SJoH9C1tBAXh1ewtPSvGlzKvZR9ELgc35PINzbdCjBXwEe9qEx0DRwUY9XxLY/0y3uBTszA14WfQs42ZxGp6Q+CVKikQ3L5dy8LroBuS7M9AiDe/NcTWfDSyBD3CiTUTBSwM3iSmiv3RaBtORjBO9/pXKT60c4RX3lRS/N5c6nFVuMBNsogwpgqttMF9wA+KBHlXX+YQnAnfhhjaRT5bDVTaYZ3gpOitZ/ADIB/yxX5YzXCB6NGbkD5XQp2uCB8CHAAAAAElFTkSuQmCC>

[image2]: <data:image/png;base64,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>

[image3]: <data:image/png;base64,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>

[image4]: <data:image/png;base64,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>

[image5]: <data:image/png;base64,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>

[image6]: <data:image/png;base64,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>

[image7]: <data:image/png;base64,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>

[image8]: <data:image/png;base64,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>