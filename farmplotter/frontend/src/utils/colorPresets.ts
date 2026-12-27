export interface BotanicalSwatch {
  name: string;
  border: string;
  fill: string;
}

export const BOTANICAL_SWATCHES: BotanicalSwatch[] = [
  { name: "Leaf Green", border: "#1F7A4C", fill: "#ECF7F0" },
  { name: "Fresh Mint", border: "#2E9E63", fill: "#EBF9F1" },
  { name: "Tomato Red", border: "#E5534B", fill: "#FEECEB" },
  { name: "Carrot Orange", border: "#ED8936", fill: "#FFF3E8" },
  { name: "Corn Gold", border: "#D69E2E", fill: "#FEF8E6" },
  { name: "Eggplant", border: "#805AD5", fill: "#F3EEFC" },
  { name: "Blueberry", border: "#3B82F6", fill: "#EFF6FF" },
  { name: "Soil Umber", border: "#8D6E63", fill: "#F5F0EE" },
  { name: "Rose Berry", border: "#E11D48", fill: "#FFF1F2" },
  { name: "Sage Slate", border: "#4A6355", fill: "#F1F5F3" },
];

export function tintHexWithWhite(hex: string, whiteRatio = 0.86): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ECF7F0";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) =>
    Math.round(c * (1 - whiteRatio) + 255 * whiteRatio)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r)}${mix(g)}${mix(b)}`.toUpperCase();
}
