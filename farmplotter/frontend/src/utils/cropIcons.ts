import openmojiIcons from "@iconify-json/openmoji/icons.json";
import { getIconData, iconToSVG, replaceIDs } from "@iconify/utils";

export interface CropIconEntry {
  iconId: string;
  label: string;
  category:
    | "vegetable"
    | "fruit"
    | "herb"
    | "grain"
    | "flower"
    | "livestock"
    | "structure";
  keywords: string[];
}

export const CROP_ICON_CATALOG: CropIconEntry[] = [
  // Vegetables & Fungi
  { iconId: "openmoji:tomato", label: "Tomato", category: "vegetable", keywords: ["roma", "cherry", "tomatillo", "solanum"] },
  { iconId: "openmoji:hot-pepper", label: "Chili Pepper", category: "vegetable", keywords: ["chili", "jalapeno", "cayenne", "capsicum"] },
  { iconId: "openmoji:bell-pepper", label: "Bell Pepper", category: "vegetable", keywords: ["capsicum", "sweet pepper", "pimento"] },
  { iconId: "openmoji:eggplant", label: "Eggplant", category: "vegetable", keywords: ["aubergine", "brinjal"] },
  { iconId: "openmoji:potato", label: "Potato", category: "vegetable", keywords: ["tuber", "spud", "russet"] },
  { iconId: "openmoji:roasted-sweet-potato", label: "Sweet Potato", category: "vegetable", keywords: ["yam", "tuber", "taro"] },
  { iconId: "openmoji:carrot", label: "Carrot", category: "vegetable", keywords: ["root", "nantes", "parsnip"] },
  { iconId: "openmoji:root-vegetable", label: "Beet / Turnip / Radish", category: "vegetable", keywords: ["beetroot", "radish", "turnip", "daikon", "root"] },
  { iconId: "openmoji:leafy-green", label: "Leafy Greens", category: "vegetable", keywords: ["lettuce", "kale", "spinach", "cabbage", "chard", "bok choy"] },
  { iconId: "openmoji:broccoli", label: "Broccoli / Brassica", category: "vegetable", keywords: ["brassica", "cauliflower", "romanesco"] },
  { iconId: "openmoji:onion", label: "Onion", category: "vegetable", keywords: ["shallot", "scallion", "leek", "allium"] },
  { iconId: "openmoji:garlic", label: "Garlic", category: "vegetable", keywords: ["bulb", "allium", "chives"] },
  { iconId: "openmoji:cucumber", label: "Cucumber / Squash", category: "vegetable", keywords: ["pickle", "zucchini", "gourd", "squash", "okra"] },
  { iconId: "openmoji:pea-pod", label: "Peas / Pods", category: "vegetable", keywords: ["snap pea", "pod", "green bean", "okra"] },
  { iconId: "openmoji:beans", label: "Beans & Pulses", category: "vegetable", keywords: ["legume", "lentil", "chickpea", "soy"] },
  { iconId: "openmoji:ear-of-corn", label: "Corn / Maize", category: "vegetable", keywords: ["maize", "sweet corn", "popcorn"] },
  { iconId: "openmoji:ginger-root", label: "Ginger / Turmeric", category: "vegetable", keywords: ["rhizome", "turmeric", "galangal", "horseradish"] },
  { iconId: "openmoji:mushroom", label: "Mushroom", category: "vegetable", keywords: ["fungi", "shiitake", "morel"] },
  { iconId: "openmoji:brown-mushroom", label: "Brown Mushroom", category: "vegetable", keywords: ["fungi", "cremini", "portobello", "oyster"] },

  // Fruits, Melons & Nuts
  { iconId: "openmoji:red-apple", label: "Apple", category: "fruit", keywords: ["orchard", "pome", "honeycrisp"] },
  { iconId: "openmoji:green-apple", label: "Green Apple", category: "fruit", keywords: ["granny smith", "orchard", "pome"] },
  { iconId: "openmoji:pear", label: "Pear", category: "fruit", keywords: ["nashi", "quince", "orchard"] },
  { iconId: "openmoji:peach", label: "Peach / Stone Fruit", category: "fruit", keywords: ["nectarine", "apricot", "plum", "persimmon"] },
  { iconId: "openmoji:cherries", label: "Cherry", category: "fruit", keywords: ["orchard", "stone fruit", "berry"] },
  { iconId: "openmoji:lemon", label: "Lemon", category: "fruit", keywords: ["citrus", "yuzu"] },
  { iconId: "openmoji:lime", label: "Lime", category: "fruit", keywords: ["citrus", "makrut", "calamansi"] },
  { iconId: "openmoji:tangerine", label: "Orange / Mandarin", category: "fruit", keywords: ["citrus", "tangerine", "clementine", "grapefruit"] },
  { iconId: "openmoji:half-orange-fruit", label: "Sliced Citrus", category: "fruit", keywords: ["pomelo", "grapefruit", "blood orange"] },
  { iconId: "openmoji:strawberry", label: "Strawberry", category: "fruit", keywords: ["berry"] },
  { iconId: "openmoji:blueberries", label: "Blueberry", category: "fruit", keywords: ["berry", "currant", "elderberry"] },
  { iconId: "openmoji:watermelon", label: "Watermelon", category: "fruit", keywords: ["melon"] },
  { iconId: "openmoji:melon", label: "Melon / Gourd", category: "fruit", keywords: ["cantaloupe", "honeydew", "pumpkin"] },
  { iconId: "openmoji:grapes", label: "Grapes", category: "fruit", keywords: ["vine", "vineyard", "passionfruit"] },
  { iconId: "openmoji:mango", label: "Mango", category: "fruit", keywords: ["tropical", "orchard", "papaya"] },
  { iconId: "openmoji:pineapple", label: "Pineapple", category: "fruit", keywords: ["tropical", "jackfruit"] },
  { iconId: "openmoji:banana", label: "Banana / Plantain", category: "fruit", keywords: ["plantain", "tropical"] },
  { iconId: "openmoji:kiwi-fruit", label: "Kiwi / Fig / Sapota", category: "fruit", keywords: ["kiwi", "fig", "guava", "sapota"] },
  { iconId: "openmoji:avocado", label: "Avocado", category: "fruit", keywords: ["orchard", "tropical"] },
  { iconId: "openmoji:coconut", label: "Coconut", category: "fruit", keywords: ["palm", "tropical nut"] },
  { iconId: "openmoji:olive", label: "Olive", category: "fruit", keywords: ["mediterranean", "orchard"] },
  { iconId: "openmoji:peanuts", label: "Peanut / Groundnut", category: "fruit", keywords: ["nut", "groundnut", "oilseed"] },
  { iconId: "openmoji:chestnut", label: "Tree Nut", category: "fruit", keywords: ["almond", "walnut", "pecan", "chestnut", "hazelnut"] },

  // Herbs, Spices & Grains
  { iconId: "openmoji:herb", label: "Herb / Leaf", category: "herb", keywords: ["basil", "mint", "cilantro", "parsley", "oregano", "tulsi"] },
  { iconId: "openmoji:seedling", label: "Seedling / Cover", category: "herb", keywords: ["nursery", "sprout", "microgreens", "cover crop"] },
  { iconId: "openmoji:potted-plant", label: "Potted / Medicinal", category: "herb", keywords: ["nursery", "aloe", "medicinal"] },
  { iconId: "openmoji:roasted-coffee-bean", label: "Coffee / Cacao", category: "herb", keywords: ["coffee", "cacao", "roast"] },
  { iconId: "openmoji:sheaf-of-rice", label: "Grain / Millet / Grass", category: "grain", keywords: ["wheat", "rice", "barley", "oats", "millet", "sorghum", "rye"] },
  { iconId: "openmoji:four-leaf-clover", label: "Clover / Nitrogen Cover", category: "grain", keywords: ["clover", "alfalfa", "vetch", "cover crop"] },
  { iconId: "openmoji:shamrock", label: "Forage Legume", category: "grain", keywords: ["trefoil", "clover", "legume"] },

  // Flowers & Trees
  { iconId: "openmoji:sunflower", label: "Sunflower", category: "flower", keywords: ["flower", "pollinator", "oilseed"] },
  { iconId: "openmoji:rose", label: "Rose / Cut Flower", category: "flower", keywords: ["rose", "peony", "dahlia"] },
  { iconId: "openmoji:tulip", label: "Tulip / Bulb Flower", category: "flower", keywords: ["tulip", "lily", "gladiolus"] },
  { iconId: "openmoji:hibiscus", label: "Hibiscus / Edible Flower", category: "flower", keywords: ["hibiscus", "roselle", "nasturtium"] },
  { iconId: "openmoji:blossom", label: "Blossom / Pollinator", category: "flower", keywords: ["marigold", "cosmos", "chamomile", "calendula"] },
  { iconId: "openmoji:white-flower", label: "White Flower", category: "flower", keywords: ["jasmine", "alyssum", "yarrow"] },
  { iconId: "openmoji:cherry-blossom", label: "Flowering Shrub", category: "flower", keywords: ["camellia", "azalea", "magnolia"] },
  { iconId: "openmoji:lotus", label: "Lotus / Pond Flora", category: "flower", keywords: ["aquatic", "water lily"] },
  { iconId: "openmoji:hyacinth", label: "Lavender / Spike Flower", category: "flower", keywords: ["lavender", "hyssop", "lupine", "salvia"] },
  { iconId: "openmoji:cactus", label: "Cactus / Xeriscape", category: "flower", keywords: ["prickly pear", "agave", "aloe", "arid"] },
  { iconId: "openmoji:deciduous-tree", label: "Orchard / Shade Tree", category: "flower", keywords: ["shade", "timber", "oak", "neem", "gliricidia"] },
  { iconId: "openmoji:evergreen-tree", label: "Evergreen / Windbreak", category: "flower", keywords: ["windbreak", "pine", "cypress", "cedar"] },
  { iconId: "openmoji:palm-tree", label: "Palm / Coconut Tree", category: "flower", keywords: ["palm", "date", "coconut", "areca"] },
  { iconId: "openmoji:leafless-tree", label: "Coppice / Dormant Tree", category: "flower", keywords: ["coppice", "willow", "poplar"] },

  // Livestock, Bees & Aquaculture
  { iconId: "openmoji:honeybee", label: "Beehive / Apiary", category: "livestock", keywords: ["bee", "apiary", "pollinator"] },
  { iconId: "openmoji:honey-pot", label: "Honey Shed / Apiary", category: "livestock", keywords: ["honey", "extraction"] },
  { iconId: "openmoji:lady-beetle", label: "Beneficial Insectary", category: "livestock", keywords: ["ladybug", "hoverfly", "predator"] },
  { iconId: "openmoji:monarch-butterfly", label: "Butterfly Habitat", category: "livestock", keywords: ["pollinator", "milkweed"] },
  { iconId: "openmoji:chicken", label: "Chicken / Poultry", category: "livestock", keywords: ["hen", "coop", "broiler"] },
  { iconId: "openmoji:rooster", label: "Rooster / Breeding Flock", category: "livestock", keywords: ["poultry", "flock"] },
  { iconId: "openmoji:duck", label: "Ducks", category: "livestock", keywords: ["waterfowl", "slug control"] },
  { iconId: "openmoji:goose", label: "Geese", category: "livestock", keywords: ["guard geese", "weeder"] },
  { iconId: "openmoji:turkey", label: "Turkeys", category: "livestock", keywords: ["poultry", "pasture"] },
  { iconId: "openmoji:rabbit", label: "Rabbits", category: "livestock", keywords: ["hutch", "manure"] },
  { iconId: "openmoji:goat", label: "Goats", category: "livestock", keywords: ["dairy", "browse"] },
  { iconId: "openmoji:ewe", label: "Sheep / Pasture", category: "livestock", keywords: ["wool", "silvopasture"] },
  { iconId: "openmoji:cow", label: "Cattle", category: "livestock", keywords: ["dairy", "beef", "rotational grazing"] },
  { iconId: "openmoji:pig", label: "Pigs", category: "livestock", keywords: ["pastured", "silvopasture"] },
  { iconId: "openmoji:horse", label: "Horse / Draft", category: "livestock", keywords: ["equine", "paddock"] },
  { iconId: "openmoji:worm", label: "Vermicompost / Worms", category: "livestock", keywords: ["vermicompost", "soil"] },
  { iconId: "openmoji:fish", label: "Aquaculture / Fish", category: "livestock", keywords: ["tilapia", "pond", "aquaponics"] },

  // Structures, Tools & Water
  { iconId: "openmoji:house-with-garden", label: "Greenhouse", category: "structure", keywords: ["shed", "hoophouse", "nursery"] },
  { iconId: "openmoji:tent", label: "High Tunnel / Hoophouse", category: "structure", keywords: ["polytunnel", "shade house", "cold frame"] },
  { iconId: "openmoji:houses", label: "Farmstead / Barn", category: "structure", keywords: ["barn", "packhouse", "cooler"] },
  { iconId: "openmoji:hut", label: "Tool Shed / Coop", category: "structure", keywords: ["shed", "coop", "silo"] },
  { iconId: "openmoji:tractor", label: "Tractor / Equipment Bay", category: "structure", keywords: ["machinery", "implement"] },
  { iconId: "openmoji:pickup-truck", label: "Loading / Farm Stand", category: "structure", keywords: ["delivery", "market", "pack"] },
  { iconId: "openmoji:wood", label: "Raised Bed / Path / Mulch", category: "structure", keywords: ["walkway", "mulch", "timber", "compost"] },
  { iconId: "openmoji:brick", label: "Masonry / Hardscape", category: "structure", keywords: ["terrace", "wall", "pad"] },
  { iconId: "openmoji:rock", label: "Gravel Track / Rock Wall", category: "structure", keywords: ["road", "swale", "stone"] },
  { iconId: "openmoji:ladder", label: "Trellis / Pergola / Fence", category: "structure", keywords: ["trellis", "fence", "arbor"] },
  { iconId: "openmoji:droplet", label: "Drip / Water Tank", category: "structure", keywords: ["water", "tank", "drip", "cistern"] },
  { iconId: "openmoji:water-wave", label: "Pond / Swale / Creek", category: "structure", keywords: ["pond", "irrigation", "swale"] },
  { iconId: "openmoji:fountain", label: "Pump / Well / Fountain", category: "structure", keywords: ["well", "borehole", "pump"] },
  { iconId: "openmoji:bucket", label: "Compost / Harvest Bucket", category: "structure", keywords: ["compost tea", "fertilizer"] },
  { iconId: "openmoji:basket", label: "Harvest Staging", category: "structure", keywords: ["wash", "pack", "crates"] },
  { iconId: "openmoji:wastebasket", label: "Compost Bin / Waste", category: "structure", keywords: ["compost", "leaf mold", "manure"] },
  { iconId: "openmoji:thermometer", label: "Cold Room / Microclimate", category: "structure", keywords: ["cooler", "root cellar", "dryer"] },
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
