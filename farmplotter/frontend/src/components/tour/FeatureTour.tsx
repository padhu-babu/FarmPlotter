import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";

interface TourStep {
  title: string;
  description: string;
  selector?: string;
  fallbackSelector?: string;
  openBedPainter?: boolean;
}

const HOME_TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to FarmPlotter Projects",
    description:
      "Manage multiple farmlands, garden plots, or seasonal layouts as separate projects. Cached farmlands open instantly while cloud sync connects in the background.",
    selector: '[data-tour="home-farms-grid"]',
  },
  {
    title: "Create a New Farmland",
    description:
      "Click New Farmland to name a plot, choose your preferred measurement unit (ft, m, in, cm), and start either with a blank canvas or 3 sample beds.",
    selector: '[data-tour="home-create-btn"]',
  },
  {
    title: "Open the Tour Anytime",
    description:
      "Need a refresher? Click the Tour icon here on the Farmlands list or in the top bar of any farmland editor to walk through all features.",
    selector: '[data-tour="home-tour-trigger"]',
  },
];

const EDITOR_TOUR_STEPS: TourStep[] = [
  {
    title: "Top Bar, Calculators & Field Mode",
    description:
      "Return to Farmlands, rename your plot, click the Saved pill to force a save anytime, filter All/Active/Planned beds, Undo/Redo, open Soil & Drip Calculators, or toggle Field Mode.",
    selector: '[data-tour="top-bar"]',
  },
  {
    title: "Plot Settings & New Bed",
    description:
      "Click the Settings gear icon to configure your global Plot Summary Unit and Default Bed Dimensions/Visibility. Both + New Bed, canvas + handles, and Neighbors use these defaults.",
    selector: '[data-tour="tile-defaults"]',
  },
  {
    title: "Interactive Farm Canvas",
    description:
      "Drag beds to position them, pull corner/edge handles to resize, and click the green + buttons around a selected bed to snap neighboring beds with exact walkways. Scroll to zoom and toggle Snap.",
    selector: '[data-tour="farm-canvas"]',
  },
  {
    title: "Crop Catalog, Color Presets & Labels",
    description:
      "Browse 1,036+ crops, herbs, trees, bees & farm structures or pick Recent Icons. Apply 2×5 Botanical Color Presets (or expand Custom Color) and customize Bed Labels & icon visibility.",
    selector: '[data-tour="crop-studio"]',
  },
  {
    title: "3-Tab Bed Layout Inspector",
    description:
      "Switch Active/Planned status and edit Size (W × H) at the top, then switch between Spacing (Row × Col or Square/Hex-H/Hex-V/Auto Best + Soil & Drip Calc), Schedule (Dates & Bed Notes), and Neighbors (N/S/E/W & X/Y coordinates).",
    selector: '[data-tour="tile-inspector"]',
  },
  {
    title: "Bed Grid Painter (Rows, Freehand & L-Shapes)",
    description:
      "Open anytime via Double-click, E, or Edit Bed Grid & Mix. Click R/C headers to swap full rows or columns, drag freehand across square/hex cells, use 1-click companion starters, or carve Path / Void cutouts (X or Alt+Click).",
    selector: '[data-tour="bed-grid-modal-grid"]',
    fallbackSelector: '[data-tour="bed-grid-painter"]',
    openBedPainter: true,
  },
  {
    title: "Export & Print Blueprints",
    description:
      "Preview and download print-ready multi-page Vector PDFs (with scale bar, North arrow, cell icons/hexagons, optional hidden labels, and colored legend schedule), Vector SVG, High-Res PNG, or Browser Print.",
    selector: '[data-tour="export-btn"]',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function FeatureTour() {
  const tourOpen = useFarmStore((s) => s.tourOpen);
  const setTourOpen = useFarmStore((s) => s.setTourOpen);
  const activeView = useFarmStore((s) => s.activeView);
  const tiles = useFarmStore((s) => s.farm.tiles);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);
  const selectTile = useFarmStore((s) => s.selectTile);
  const bedPainterModalOpen = useFarmStore((s) => s.bedPainterModalOpen);
  const setBedPainterModalOpen = useFarmStore((s) => s.setBedPainterModalOpen);

  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const openedPainterForTourRef = useRef(false);
  const prevSelectionForTourRef = useRef<string | null | undefined>(undefined);
  const selectedTileIdRef = useRef(selectedTileId);
  selectedTileIdRef.current = selectedTileId;

  const steps = activeView === "home" ? HOME_TOUR_STEPS : EDITOR_TOUR_STEPS;
  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];

  useEffect(() => {
    setStepIndex(0);
  }, [activeView, tourOpen]);

  // Open Bed Grid Painter modal live when its tour step is active, and restore cleanly on exit
  useEffect(() => {
    const wantsModal =
      tourOpen &&
      activeView === "editor" &&
      Boolean(currentStep?.openBedPainter) &&
      tiles.length > 0;

    if (wantsModal) {
      if (!selectedTileIdRef.current) {
        prevSelectionForTourRef.current = null;
        selectTile(tiles[0].id);
      } else {
        prevSelectionForTourRef.current = undefined;
      }
      setBedPainterModalOpen(true);
      openedPainterForTourRef.current = true;
      return;
    }

    if (openedPainterForTourRef.current) {
      setBedPainterModalOpen(false);
      openedPainterForTourRef.current = false;
      if (prevSelectionForTourRef.current !== undefined) {
        selectTile(prevSelectionForTourRef.current);
        prevSelectionForTourRef.current = undefined;
      }
    }
  }, [tourOpen, activeView, currentStep, tiles, selectTile, setBedPainterModalOpen]);

  useEffect(() => {
    if (!tourOpen || !currentStep?.selector) {
      setRect(null);
      return;
    }

    const updateRect = () => {
      const findVisible = (sel?: string) => {
        if (!sel) return undefined;
        return Array.from(document.querySelectorAll(sel)).find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
      };
      const visibleEl =
        findVisible(currentStep.selector) ??
        findVisible(currentStep.fallbackSelector);
      if (!visibleEl) {
        setRect(null);
        return;
      }
      const r = visibleEl.getBoundingClientRect();
      setRect({
        top: Math.max(4, r.top - 4),
        left: Math.max(4, r.left - 4),
        width: r.width + 8,
        height: r.height + 8,
      });
    };

    updateRect();
    const rafId = requestAnimationFrame(updateRect);
    window.addEventListener("resize", updateRect);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateRect);
    };
  }, [tourOpen, currentStep, tiles.length, bedPainterModalOpen]);

  useEffect(() => {
    return () => {
      if (openedPainterForTourRef.current) {
        setBedPainterModalOpen(false);
      }
    };
  }, [setBedPainterModalOpen]);

  useEffect(() => {
    if (!tourOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTourOpen(false);
      } else if (e.key === "ArrowRight") {
        setStepIndex((i) => (i + 1 < steps.length ? i + 1 : i));
      } else if (e.key === "ArrowLeft") {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tourOpen, steps.length, setTourOpen]);

  if (!tourOpen || !currentStep) return null;

  const isLast = stepIndex >= steps.length - 1;

  // Compute safe popover card position near spotlighted element
  const cardStyle: React.CSSProperties = (() => {
    if (!rect || typeof window === "undefined") {
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "min(360px, calc(100vw - 32px))",
      };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(360, vw - 24);
    const cardH = 220;

    let top = rect.top + rect.height + 12;
    let left = rect.left;
    if (top + cardH > vh - 16) {
      const aboveTop = rect.top - cardH - 12;
      if (aboveTop >= 12) {
        top = aboveTop;
      } else if (rect.left + rect.width + cardW + 24 <= vw) {
        // Place neatly beside tall left targets (such as Bed Grid Painter zoomed canvas)
        left = rect.left + rect.width + 16;
        top = Math.max(16, Math.min(vh - cardH - 16, rect.top + 16));
      } else if (rect.left - cardW - 24 >= 12) {
        // Place neatly beside tall right targets (such as Right Inspector)
        left = rect.left - cardW - 16;
        top = Math.max(16, Math.min(vh - cardH - 16, rect.top + 16));
      } else {
        top = Math.max(12, (vh - cardH) / 2);
      }
    }

    if (left + cardW > vw - 12) {
      left = Math.max(12, vw - cardW - 12);
    }
    left = Math.max(12, left);

    return { top, left, width: cardW };
  })();

  return (
    <div
      className="print:hidden fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label="FarmPlotter Feature Tour"
    >
      {/* Dimmed backdrop (click outside to close) */}
      {!rect && (
        <div
          className="fixed inset-0 bg-[#14261C]/45 backdrop-blur-[1px]"
          onClick={() => setTourOpen(false)}
        />
      )}

      {/* Spotlight highlight box */}
      {rect && (
        <>
          <div
            className="fixed inset-0"
            onClick={() => setTourOpen(false)}
          />
          <div
            className="fixed rounded-xl border-2 border-[#2E9E63] pointer-events-none transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow: "0 0 0 9999px rgba(20, 38, 28, 0.48)",
            }}
          />
        </>
      )}

      {/* Tour Step Card */}
      <div
        className="fixed bg-white border border-[#D1E7D8] rounded-2xl shadow-2xl p-5 flex flex-col gap-3.5 transition-all duration-200"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#ECF7F0] border border-[#D1E7D8] flex items-center justify-center text-[#1F7A4C] shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#1F7A4C]">
                Step {stepIndex + 1} of {steps.length}
              </div>
              <h3 className="text-sm font-bold text-[#14261C]">
                {currentStep.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close tour"
            onClick={() => setTourOpen(false)}
            className="p-1 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#4A6355] leading-relaxed">
          {currentStep.description}
        </p>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => setStepIndex(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIndex
                  ? "w-5 bg-[#1F7A4C]"
                  : "w-1.5 bg-[#D1E7D8] hover:bg-[#4CAF7D]"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-[#D1E7D8]">
          <button
            type="button"
            onClick={() => setTourOpen(false)}
            className="text-xs font-medium text-[#4A6355] hover:text-[#14261C] cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#14261C] bg-[#F7FAF8] hover:bg-[#ECF7F0] border border-[#D1E7D8] rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) setTourOpen(false);
                else setStepIndex((i) => i + 1);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-lg cursor-pointer"
            >
              <span>{isLast ? "Finish" : "Next"}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
