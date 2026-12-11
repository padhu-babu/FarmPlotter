import { useMemo, useState } from "react";
import type Konva from "konva";
import { Download, FileCode2, FileText, Image as ImageIcon, Printer, X } from "lucide-react";
import { useFarmStore } from "../../store/useFarmStore";
import { farmLayoutToSVG } from "../../utils/svgExporter";
import { exportFarmPDF } from "../../utils/pdfExporter";

interface ExportModalProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

type ExportFormat = "pdf" | "svg" | "png" | "print";

export function ExportModal({ stageRef }: ExportModalProps) {
  const open = useFarmStore((s) => s.exportModalOpen);
  const setOpen = useFarmStore((s) => s.setExportModalOpen);
  const farm = useFarmStore((s) => s.farm);
  const selectTile = useFarmStore((s) => s.selectTile);
  const selectedTileId = useFarmStore((s) => s.selectedTileId);

  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [paperSize, setPaperSize] = useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [showCells, setShowCells] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showPlanned, setShowPlanned] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const previewSvg = useMemo(
    () =>
      farmLayoutToSVG(farm, {
        paperSize,
        orientation,
        showCells,
        showDimensions,
        showPlanned,
        // PDF Page 1 reserves full space for the plot; Page 2 renders the crop legend table.
        showLegend: format === "pdf" ? false : showLegend,
        showLabels,
      }),
    [
      farm,
      format,
      paperSize,
      orientation,
      showCells,
      showDimensions,
      showPlanned,
      showLegend,
      showLabels,
    ]
  );

  if (!open) return null;

  const slug = farm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "farm";

  const withoutSelection = (fn: () => void) => {
    const prevSelected = selectedTileId;
    if (prevSelected) selectTile(null);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          fn();
        } finally {
          if (prevSelected) selectTile(prevSelected);
        }
      });
    });
  };

  const handleAction = () => {
    if (format === "svg") {
      const blob = new Blob([previewSvg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-blueprint.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (format === "pdf") {
      void exportFarmPDF(farm, {
        paperSize,
        orientation,
        showCells,
        showDimensions,
        showPlanned,
        showTable: showLegend,
        showLabels,
      });
      return;
    }

    if (format === "png") {
      withoutSelection(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const maxRatio = Math.min(
          2,
          4096 / Math.max(1, stage.width()),
          4096 / Math.max(1, stage.height())
        );
        const url = stage.toDataURL({
          pixelRatio: Math.max(1, maxRatio),
          mimeType: "image/png",
        });
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}-layout.png`;
        a.click();
      });
      return;
    }

    window.print();
  };

  const formatCards: {
    id: ExportFormat;
    title: string;
    subtitle: string;
    icon: typeof FileText;
  }[] = [
    { id: "pdf", title: "Print-Ready PDF", subtitle: ".pdf", icon: FileText },
    { id: "svg", title: "Vector SVG", subtitle: ".svg", icon: FileCode2 },
    { id: "png", title: "High-Res Image", subtitle: ".png", icon: ImageIcon },
    { id: "print", title: "Browser Print View", subtitle: "Ctrl+P", icon: Printer },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export and Print Blueprint"
      className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/35 backdrop-blur-xs p-2.5 sm:p-4"
    >
      <div className="w-full max-w-[860px] max-h-[92dvh] min-w-0 bg-white border border-[#D1E7D8] rounded-2xl shadow-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#D1E7D8] shrink-0">
          <h2 className="text-sm sm:text-base font-semibold text-[#14261C]">
            Export &amp; Print Blueprint
          </h2>
          <button
            type="button"
            aria-label="Close export modal"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-[#4A6355] hover:bg-[#F7FAF8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-w-0 overflow-y-auto overflow-x-hidden">
          {/* Left 60%: Sheet Preview */}
          <div className="md:col-span-7 min-w-0 bg-[#F7FAF8] p-3.5 sm:p-5 flex items-center justify-center border-b md:border-b-0 md:border-r border-[#D1E7D8]">
            <div className="bg-white border border-[#D1E7D8] rounded-lg shadow-sm p-2 w-full min-w-0 flex items-center justify-center overflow-hidden">
              <img
                src={`data:image/svg+xml;utf8,${encodeURIComponent(previewSvg)}`}
                alt="Blueprint preview"
                className="w-full max-w-full max-h-[220px] sm:max-h-[300px] md:max-h-[400px] h-auto object-contain"
              />
            </div>
          </div>

          {/* Right 40%: Controls */}
          <div className="md:col-span-5 min-w-0 p-4 sm:p-5 flex flex-col gap-4 justify-between">
            <div className="flex flex-col gap-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-2">
                  Export Format
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {formatCards.map((c) => {
                    const Icon = c.icon;
                    const active = format === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFormat(c.id)}
                        className={`p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                          active
                            ? "bg-white border-2 border-[#1F7A4C] text-[#14261C] shadow-xs"
                            : "bg-white border border-[#E2ECE6] text-[#4A6355] hover:border-[#2E9E63]"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1 ${
                            active ? "text-[#1F7A4C]" : "text-[#4A6355]"
                          }`}
                        />
                        <div className="text-xs font-semibold text-[#14261C]">
                          {c.title}
                        </div>
                        <div className="text-[11px] text-[#4A6355]">
                          {c.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-1">
                    Paper Size
                  </div>
                  <div className="grid grid-cols-2 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5">
                    {(["a4", "letter"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPaperSize(sz)}
                        className={`py-1 text-xs uppercase rounded-md cursor-pointer transition-all ${
                          paperSize === sz
                            ? "bg-white text-[#14261C] font-semibold shadow-xs"
                            : "text-[#4A6355] font-medium hover:text-[#14261C]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355] mb-1">
                    Orientation
                  </div>
                  <div className="grid grid-cols-2 gap-0.5 bg-[#EFF4F1] border border-[#E2ECE6] rounded-lg p-0.5">
                    {(["landscape", "portrait"] as const).map((ori) => (
                      <button
                        key={ori}
                        type="button"
                        onClick={() => setOrientation(ori)}
                        className={`py-1 text-[11px] capitalize rounded-md cursor-pointer transition-all ${
                          orientation === ori
                            ? "bg-white text-[#14261C] font-semibold shadow-xs"
                            : "text-[#4A6355] font-medium hover:text-[#14261C]"
                        }`}
                      >
                        {ori === "landscape" ? "Land" : "Port"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6355]">
                  Blueprint Layers
                </div>
                {[
                  { label: "Cell Dots & Subdivisions", value: showCells, set: setShowCells },
                  { label: "Dimension Callouts", value: showDimensions, set: setShowDimensions },
                  { label: "Include Planned Beds", value: showPlanned, set: setShowPlanned },
                  { label: "Crop Legend & Schedule Table", value: showLegend, set: setShowLegend },
                  {
                    label: "Bed Labels & Varieties",
                    value: showLabels,
                    set: setShowLabels,
                  },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-center gap-2 text-xs text-[#14261C] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={opt.value}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="accent-[#1F7A4C] w-4 h-4"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
                {format === "pdf" && showLegend && (
                  <p className="text-[11px] text-[#4A6355] pl-6 leading-snug">
                    Exported on Page 2 so Page 1 uses full space for the plot.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleAction}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#1F7A4C] hover:bg-[#17603B] rounded-xl cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              {format === "pdf"
                ? "Download PDF"
                : format === "svg"
                  ? "Download Vector SVG"
                  : format === "png"
                    ? "Download High-Res PNG"
                    : "Print Blueprint"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
