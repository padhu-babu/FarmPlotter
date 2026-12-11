import openmojiIcons from "@iconify-json/openmoji/icons.json";
import { getIconData, iconToSVG, replaceIDs } from "@iconify/utils";

export interface CropIconEntry {
  iconId: string;
  label: string;
  category: "vegetable" | "fruit" | "herb" | "structure";
  keywords: string[];
}

export const CROP_ICON_CATALOG: CropIconEntry[] = [
  { iconId: "openmoji:tomato", label: "Tomato", category: "vegetable", keywords: ["roma", "cherry", "solanum"] },
  { iconId: "openmoji:carrot", label: "Carrot", category: "vegetable", keywords: ["root", "nantes"] },
  { iconId: "openmoji:leafy-green", label: "Lettuce", category: "vegetable", keywords: ["greens", "kale", "spinach", "cabbage"] },
  { iconId: "openmoji:ear-of-corn", label: "Corn", category: "vegetable", keywords: ["maize", "sweet corn"] },
  { iconId: "openmoji:eggplant", label: "Eggplant", category: "vegetable", keywords: ["aubergine", "brinjal"] },
  { iconId: "openmoji:bell-pepper", label: "Bell Pepper", category: "vegetable", keywords: ["capsicum", "sweet pepper"] },
  { iconId: "openmoji:hot-pepper", label: "Chili Pepper", category: "vegetable", keywords: ["chili", "jalapeno", "cayenne"] },
  { iconId: "openmoji:cucumber", label: "Cucumber", category: "vegetable", keywords: ["pickle", "zucchini", "squash"] },
  { iconId: "openmoji:broccoli", label: "Broccoli", category: "vegetable", keywords: ["brassica", "cauliflower"] },
  { iconId: "openmoji:onion", label: "Onion", category: "vegetable", keywords: ["shallot", "scallion"] },
  { iconId: "openmoji:garlic", label: "Garlic", category: "vegetable", keywords: ["bulb", "allium"] },
  { iconId: "openmoji:potato", label: "Potato", category: "vegetable", keywords: ["tuber", "spud"] },
  { iconId: "openmoji:roasted-sweet-potato", label: "Sweet Potato", category: "vegetable", keywords: ["yam", "tuber"] },
  { iconId: "openmoji:mushroom", label: "Mushroom", category: "vegetable", keywords: ["fungi", "shiitake"] },
  { iconId: "openmoji:beans", label: "Beans", category: "vegetable", keywords: ["legume", "pea", "soy"] },
  { iconId: "openmoji:pea-pod", label: "Peas", category: "vegetable", keywords: ["snap pea", "pod"] },
  { iconId: "openmoji:strawberry", label: "Strawberry", category: "fruit", keywords: ["berry"] },
  { iconId: "openmoji:watermelon", label: "Watermelon", category: "fruit", keywords: ["melon"] },
  { iconId: "openmoji:melon", label: "Melon", category: "fruit", keywords: ["cantaloupe", "honeydew"] },
  { iconId: "openmoji:mango", label: "Mango", category: "fruit", keywords: ["tropical", "orchard"] },
  { iconId: "openmoji:pineapple", label: "Pineapple", category: "fruit", keywords: ["tropical"] },
  { iconId: "openmoji:banana", label: "Banana", category: "fruit", keywords: ["plantain"] },
  { iconId: "openmoji:red-apple", label: "Apple", category: "fruit", keywords: ["orchard"] },
  { iconId: "openmoji:grapes", label: "Grapes", category: "fruit", keywords: ["vine", "vineyard"] },
  { iconId: "openmoji:lemon", label: "Lemon", category: "fruit", keywords: ["citrus", "lime"] },
  { iconId: "openmoji:tangerine", label: "Orange", category: "fruit", keywords: ["citrus", "mandarin"] },
  { iconId: "openmoji:peach", label: "Peach", category: "fruit", keywords: ["stone fruit"] },
  { iconId: "openmoji:cherries", label: "Cherry", category: "fruit", keywords: ["orchard"] },
  { iconId: "openmoji:blueberries", label: "Blueberry", category: "fruit", keywords: ["berry"] },
  { iconId: "openmoji:avocado", label: "Avocado", category: "fruit", keywords: ["orchard"] },
  { iconId: "openmoji:herb", label: "Herb", category: "herb", keywords: ["basil", "mint", "cilantro", "parsley", "oregano"] },
  { iconId: "openmoji:seedling", label: "Seedling", category: "herb", keywords: ["nursery", "sprout", "microgreens"] },
  { iconId: "openmoji:sunflower", label: "Sunflower", category: "herb", keywords: ["flower", "pollinator"] },
  { iconId: "openmoji:evergreen-tree", label: "Evergreen", category: "structure", keywords: ["windbreak", "tree", "pine"] },
  { iconId: "openmoji:deciduous-tree", label: "Orchard Tree", category: "structure", keywords: ["shade", "tree"] },
  { iconId: "openmoji:wood", label: "Path / Timber", category: "structure", keywords: ["walkway", "mulch", "raised bed"] },
  { iconId: "openmoji:house-with-garden", label: "Greenhouse", category: "structure", keywords: ["shed", "barn", "hoophouse"] },
  { iconId: "openmoji:droplet", label: "Irrigation", category: "structure", keywords: ["water", "pond", "tank", "drip"] },
];

const FALLBACK_BODY =
  '<circle cx="36" cy="36" r="24" fill="#ECF7F0" stroke="#1F7A4C" stroke-width="4"/><path d="M36 50V26M36 32c-8 0-12-6-12-12 8 0 12 4 12 12Zm0 4c8 0 12-6 12-12-8 0-12 4-12 12Z" fill="#2E9E63"/>';

export interface CropIconSymbolContent {
  viewBox: string;
  body: string;
}

const symbolCache = new Map<string, CropIconSymbolContent>();
const svgCache = new Map<string, string>();
const dataUriCache = new Map<string, string>();
const imageCache = new Map<string, HTMLImageElement>();

export function getCropIconSymbolContent(iconId?: string): CropIconSymbolContent {
  const key = iconId || "openmoji:seedling";
  const cached = symbolCache.get(key);
  if (cached) return cached;

  const iconName = key.includes(":") ? key.split(":")[1] : key;
  const iconData = getIconData(openmojiIcons, iconName);
  if (!iconData) {
    const fallback = { viewBox: "0 0 72 72", body: FALLBACK_BODY };
    symbolCache.set(key, fallback);
    return fallback;
  }

  const renderData = iconToSVG(iconData, { width: "100%", height: "100%" });
  const content = {
    viewBox: renderData.attributes.viewBox || "0 0 72 72",
    body: replaceIDs(renderData.body),
  };
  symbolCache.set(key, content);
  return content;
}

export function getCropIconSvg(iconId?: string): string {
  const key = iconId || "openmoji:seedling";
  const cached = svgCache.get(key);
  if (cached) return cached;

  const { viewBox, body } = getCropIconSymbolContent(key);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`;
  svgCache.set(key, svg);
  return svg;
}

export function getCropIconDataUri(iconId?: string): string {
  const key = iconId || "openmoji:seedling";
  const cached = dataUriCache.get(key);
  if (cached) return cached;

  const svg = getCropIconSvg(key);
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  dataUriCache.set(key, uri);
  return uri;
}

export function loadCropIconImage(
  iconId: string | undefined,
  onLoad?: () => void
): HTMLImageElement | undefined {
  if (typeof Image === "undefined") return undefined;
  const key = iconId || "openmoji:seedling";
  const existing = imageCache.get(key);
  if (existing) {
    return existing.complete ? existing : undefined;
  }

  const img = new Image();
  img.onload = () => onLoad?.();
  img.src = getCropIconDataUri(key);
  imageCache.set(key, img);
  return img.complete ? img : undefined;
}
