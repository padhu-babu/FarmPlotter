export type CropCategoryId =
  | "vegetables"
  | "fruits"
  | "herbs_spices"
  | "grains_pulses"
  | "nuts_trees"
  | "flowers"
  | "cover_crops"
  | "livestock_bees"
  | "structures";

export interface CropCatalogItem {
  id: string;
  name: string;
  categoryId: CropCategoryId;
  categoryLabel: string;
  subcategoryId: string;
  subcategoryLabel: string;
  iconId: string;
  familyTag: string;
  keywords: string[];
  defaultFill: string;
  defaultBorder: string;
}

export interface CropSubcategoryNode {
  id: string;
  label: string;
  count: number;
}

export interface CropCategoryNode {
  id: CropCategoryId;
  label: string;
  count: number;
  subcategories: CropSubcategoryNode[];
}

interface RawSubgroupSpec {
  categoryId: CropCategoryId;
  categoryLabel: string;
  subcategoryId: string;
  subcategoryLabel: string;
  familyTag: string;
  defaultIcon: string;
  defaultFill: string;
  defaultBorder: string;
  iconRules?: Array<[RegExp, string]>;
  items: string[];
}

const SLUG_RE = /[^a-z0-9]+/g;

function slugify(s: string): string {
  return s.toLowerCase().replace(SLUG_RE, "-").replace(/^-|-$/g, "");
}

function resolveIcon(
  name: string,
  defaultIcon: string,
  rules?: Array<[RegExp, string]>
): string {
  if (rules) {
    for (const [re, iconId] of rules) {
      if (re.test(name)) return iconId;
    }
  }
  return defaultIcon;
}

function extractParentheticalAliases(name: string): string[] {
  const m = name.match(/\(([^)]+)\)/);
  if (!m) return [];
  return m[1]
    .split(/[/,]/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

const SUBGROUPS: RawSubgroupSpec[] = [
  // ================= 1. VEGETABLES (284) =================
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-nightshades",
    subcategoryLabel: "Nightshades",
    familyTag: "Solanaceae",
    defaultIcon: "openmoji:tomato",
    defaultFill: "#FEECEB",
    defaultBorder: "#E5534B",
    iconRules: [
      [/bell pepper/i, "openmoji:bell-pepper"],
      [/pepper|jalapeño|cayenne|habanero|bonnet|chili|padrón|poblano|serrano|shishito|anaheim|pimento/i, "openmoji:hot-pepper"],
      [/eggplant|brinjal/i, "openmoji:eggplant"],
      [/potato/i, "openmoji:potato"],
      [/ground cherry|cape gooseberry/i, "openmoji:seedling"],
    ],
    items: [
      "Roma Tomato", "Cherry Tomato", "Beefsteak Tomato", "Grape Tomato", "San Marzano Tomato",
      "Heirloom Tomato", "Sun Gold Tomato", "Green Zebra Tomato", "Tomatillo", "Purple Tomatillo",
      "Ground Cherry", "Cape Gooseberry", "Bell Pepper", "Sweet Banana Pepper", "Pimento Pepper",
      "Poblano Pepper", "Jalapeño", "Serrano Pepper", "Cayenne Pepper", "Habanero",
      "Scotch Bonnet", "Bird's Eye Chili", "Kashmiri Chili", "Anaheim Pepper", "Shishito Pepper",
      "Padrón Pepper", "Eggplant (Brinjal)", "Thai Eggplant", "Japanese Eggplant", "White Eggplant",
      "Russet Potato", "Yukon Gold Potato",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-potatoes",
    subcategoryLabel: "Potatoes & Tubers",
    familyTag: "Solanaceae / Convolvulaceae",
    defaultIcon: "openmoji:potato",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [[/sweet potato/i, "openmoji:roasted-sweet-potato"]],
    items: [
      "Red Pontiac Potato", "Fingerling Potato", "Purple Peruvian Potato", "Kennebec Potato",
      "Desiree Potato", "Maris Piper Potato", "Kufri Jyoti Potato", "Sweet Potato (Beauregard)",
      "Purple Sweet Potato (Okinawan)", "White Sweet Potato (Hannah)",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-brassicas",
    subcategoryLabel: "Brassicas / Cole Crops",
    familyTag: "Brassicaceae",
    defaultIcon: "openmoji:leafy-green",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [
      [/broccoli|romanesco|rapini|gai lan/i, "openmoji:broccoli"],
      [/rutabaga|kohlrabi/i, "openmoji:root-vegetable"],
    ],
    items: [
      "Broccoli (Calabrese)", "Broccolini", "Purple Sprouting Broccoli", "Romanesco Broccoli",
      "Rapini (Broccoli Rabe)", "White Cauliflower", "Purple Cauliflower", "Cheddar Cauliflower",
      "Green Cabbage", "Red Cabbage", "Savoy Cabbage", "Napa Cabbage", "Pointed Cabbage",
      "Brussels Sprouts", "Lacinato (Dinosaur) Kale", "Curly Kale", "Red Russian Kale",
      "Siberian Kale", "Collard Greens", "Kohlrabi (Green)", "Kohlrabi (Purple)",
      "Bok Choy", "Baby Bok Choy", "Tatsoi", "Mizuna", "Gai Lan (Chinese Broccoli)",
      "Choy Sum", "Rutabaga (Swede)",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-leafy-greens",
    subcategoryLabel: "Leafy Greens & Salads",
    familyTag: "Leafy Greens",
    defaultIcon: "openmoji:leafy-green",
    defaultFill: "#EBF9F1",
    defaultBorder: "#2E9E63",
    iconRules: [
      [/fenugreek|methi|dandelion|watercress|cress|sorrel|amaranth/i, "openmoji:herb"],
      [/pea shoots|mâche|purslane|claytonia/i, "openmoji:seedling"],
    ],
    items: [
      "Romaine Lettuce", "Butterhead Lettuce", "Iceberg Lettuce", "Loose-Leaf Lettuce",
      "Oakleaf Lettuce", "Little Gem Lettuce", "Savoy Spinach", "Flat-Leaf Spinach",
      "New Zealand Spinach", "Malabar Spinach (Red)", "Malabar Spinach (Green)",
      "Swiss Chard (Bright Lights)", "Fordhook Giant Chard", "Arugula (Rocket)", "Wild Rocket",
      "Mustard Greens (Giant Red)", "Southern Giant Curled Mustard", "Endive", "Escarole",
      "Frisée", "Radicchio", "Puntarelle", "Sorrel", "Watercress", "Upland Cress",
      "Garden Cress", "Mâche (Corn Salad)", "Purslane", "Claytonia (Miner's Lettuce)",
      "Green Amaranth (Chaulai)", "Red Amaranth", "Fenugreek Greens (Methi)",
      "Lamb's Quarters", "Orach (Mountain Spinach)", "Dandelion Greens", "Beet Greens",
      "Turnip Greens", "Pea Shoots",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-roots",
    subcategoryLabel: "Root & Storage Crops",
    familyTag: "Root Crops",
    defaultIcon: "openmoji:root-vegetable",
    defaultFill: "#FFF3E8",
    defaultBorder: "#ED8936",
    iconRules: [
      [/carrot|parsnip/i, "openmoji:carrot"],
      [/horseradish|wasabi/i, "openmoji:ginger-root"],
      [/yam|cassava|taro|jicama|sunchoke|arrowroot/i, "openmoji:roasted-sweet-potato"],
    ],
    items: [
      "Nantes Carrot", "Imperator Carrot", "Chantenay Carrot", "Danvers Carrot",
      "Purple Haze Carrot", "Baby Carrot", "Red Cherry Belle Radish", "French Breakfast Radish",
      "Watermelon Radish", "Black Spanish Radish", "Daikon Radish", "Red Beetroot",
      "Golden Beetroot", "Chioggia Beetroot", "Cylindra Beetroot", "Purple Top Turnip",
      "Hakurei Salad Turnip", "Parsnip", "Celeriac (Celery Root)", "Salsify",
      "Black Salsify (Scorzonera)", "Cassava (Yuca)", "Taro (Arvi / Colocasia)",
      "Greater Yam (Ratalu)", "Elephant Foot Yam (Suran)", "Jicama (Yam Bean)",
      "Sunchoke (Jerusalem Artichoke)", "Burdock Root (Gobo)", "Horseradish",
      "Maca", "Arrowroot", "Kudzu Root", "Lotus Root", "Water Chestnut",
      "Wasabi Rhizome", "Tiger Nut",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-alliums",
    subcategoryLabel: "Alliums",
    familyTag: "Amaryllidaceae",
    defaultIcon: "openmoji:onion",
    defaultFill: "#F3EEFC",
    defaultBorder: "#805AD5",
    iconRules: [
      [/garlic(?! chives)/i, "openmoji:garlic"],
      [/chives|scallion|welsh onion|leek/i, "openmoji:herb"],
    ],
    items: [
      "Yellow Storage Onion", "Red Onion", "Sweet Vidalia Onion", "Walla Walla Onion",
      "Pearl Onion", "Cipollini Onion", "Multiplier (Potato) Onion", "Walking (Egyptian) Onion",
      "Scallion (Bunching Onion)", "Welsh Onion", "Softneck Garlic", "Hardneck Garlic",
      "Elephant Garlic", "Black Garlic Cultivar", "French Grey Shallot", "Banana Shallot",
      "Leek (King Richard)", "Giant Musselburgh Leek", "Garlic Chives", "Common Chives",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-cucurbits",
    subcategoryLabel: "Cucurbits & Gourds",
    familyTag: "Cucurbitaceae",
    defaultIcon: "openmoji:cucumber",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [[/pumpkin|butternut|acorn|kabocha|hubbard|honeynut|delicata|ash gourd|wax gourd|tinda/i, "openmoji:melon"]],
    items: [
      "Slicing Cucumber", "English Cucumber", "Persian Cucumber", "Pickling Cucumber",
      "Lemon Cucumber", "Armenian Cucumber", "Green Zucchini", "Yellow Zucchini (Costata)",
      "Pattypan Squash", "Yellow Crookneck Squash", "Straightneck Squash", "Round Zucchini",
      "Tromboncino Squash", "Butternut Squash", "Acorn Squash", "Spaghetti Squash",
      "Delicata Squash", "Kabocha Squash", "Hubbard Squash", "Honeynut Squash",
      "Sugar Pie Pumpkin", "Cinderella Pumpkin", "Carving Pumpkin", "Jack Be Little Pumpkin",
      "Bottle Gourd (Lauki)", "Bitter Gourd (Karela)", "Ridge Gourd (Turai)", "Sponge Gourd (Luffa)",
      "Snake Gourd (Chichinda)", "Ash Gourd (Winter Melon)", "Ivy Gourd (Tindora)",
      "Pointed Gourd (Parwal)", "Chayote Squash", "Tinda (Indian Squash)",
      "Spine Gourd (Kantola)", "Cucamelon", "Calabash Gourd", "Wax Gourd",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-legumes",
    subcategoryLabel: "Legumes & Pod Crops",
    familyTag: "Fabaceae / Malvaceae",
    defaultIcon: "openmoji:pea-pod",
    defaultFill: "#EBF9F1",
    defaultBorder: "#2E9E63",
    iconRules: [[/lima|fava|edamame|velvet|jack bean|moth bean/i, "openmoji:beans"]],
    items: [
      "Bush Green Bean", "Pole Green Bean", "French Haricot Vert", "Wax (Yellow) Bean",
      "Purple Podded Bean", "Romano Bean", "Scarlet Runner Bean", "Fava (Broad) Bean",
      "Lima (Butter) Bean", "Yardlong (Asparagus) Bean", "Hyacinth (Sem) Bean",
      "Winged Bean", "Sword Bean", "Cluster Bean (Gavar)", "Edamame (Vegetable Soybean)",
      "English Shelling Pea", "Snow Pea", "Sugar Snap Pea", "Marrowfat Pea", "Petit Pois",
      "Okra (Clemson Spineless)", "Red Burgundy Okra", "Asian Lady Finger (Bhindi)",
      "Drumstick (Moringa Pod)", "Tamarind Pod", "Jack Bean", "Velvet Bean",
      "Moth Bean Pod", "Runner Bean", "Tepary Green Bean", "Dragon Tongue Bean",
      "Rattlesnake Pole Bean",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-stalks",
    subcategoryLabel: "Stalks, Shoots & Specialty",
    familyTag: "Specialty Veg",
    defaultIcon: "openmoji:leafy-green",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [
      [/corn/i, "openmoji:ear-of-corn"],
      [/plantain/i, "openmoji:banana"],
      [/curry|agathi|chaya|fennel|asparagus|bamboo/i, "openmoji:herb"],
    ],
    items: [
      "Pascal Celery", "Cutting (Leaf) Celery", "Chinese Celery", "Florence Fennel (Bulbing)",
      "Asparagus (Mary Washington)", "Purple Passion Asparagus", "Rhubarb (Victoria)",
      "Globe Artichoke", "Cardoon", "Kohlrabi Shoots", "Bamboo Shoots",
      "Banana Blossom (Plantain Flower)", "Heart of Palm", "Sea Kale",
      "Samphire (Sea Asparagus)", "Sweet Corn (Golden Bantam)", "Silver Queen Corn",
      "Bi-Color Sweet Corn", "Baby Corn", "Glass Gem Corn", "Plantain Veg (Raw)",
      "Curry Leaf Veg", "Agathi Greens", "Kangkong (Water Spinach)",
      "Bitterleaf (Vernonia)", "Chaya (Tree Spinach)",
    ],
  },
  {
    categoryId: "vegetables",
    categoryLabel: "Vegetables",
    subcategoryId: "veg-mushrooms",
    subcategoryLabel: "Edible Mushrooms",
    familyTag: "Fungi",
    defaultIcon: "openmoji:brown-mushroom",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [[/oyster|enoki|lion|milk|morel|wine cap/i, "openmoji:mushroom"]],
    items: [
      "Shiitake", "Pearl Oyster Mushroom", "Blue Oyster", "Pink Oyster", "Golden Oyster",
      "King Trumpet (King Oyster)", "Lion's Mane", "White Button Mushroom", "Cremini",
      "Portobello", "Enoki", "Maitake (Hen of the Woods)", "Reishi",
      "Wine Cap (King Stropharia)", "Morel", "Chanterelle", "Chestnut Mushroom",
      "Pioppino", "Nameko", "Turkey Tail", "Cordyceps", "Wood Ear (Black Fungus)",
      "Paddy Straw Mushroom", "Milky Mushroom",
    ],
  },

  // ================= 2. FRUITS & BERRIES (192) =================
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-pome",
    subcategoryLabel: "Pome Fruits",
    familyTag: "Rosaceae (Pome)",
    defaultIcon: "openmoji:red-apple",
    defaultFill: "#FEECEB",
    defaultBorder: "#E5534B",
    iconRules: [
      [/granny smith|golden delicious/i, "openmoji:green-apple"],
      [/pear|quince|loquat|medlar/i, "openmoji:pear"],
    ],
    items: [
      "Honeycrisp Apple", "Fuji Apple", "Gala Apple", "Granny Smith", "Red Delicious",
      "Golden Delicious", "Pink Lady (Cripps Pink)", "Braeburn", "McIntosh", "Cortland",
      "Empire", "Jonagold", "Cosmic Crisp", "Arkansas Black", "Liberty Apple", "Crabapple",
      "Bartlett (Williams) Pear", "Anjou Pear", "Bosc Pear", "Comice Pear", "Seckel Pear",
      "Conference Pear", "Asian Pear (Nashi)", "Quince", "Loquat", "Medlar",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-stone",
    subcategoryLabel: "Stone Fruits",
    familyTag: "Prunus / Rosaceae",
    defaultIcon: "openmoji:peach",
    defaultFill: "#FFF3E8",
    defaultBorder: "#ED8936",
    iconRules: [[/cherry/i, "openmoji:cherries"]],
    items: [
      "Elberta Peach", "Redhaven Peach", "White Peach", "Donut (Saturn) Peach",
      "Clingstone Peach", "Yellow Nectarine", "White Nectarine", "Santa Rosa Plum",
      "Methley Plum", "Stanley Prune Plum", "Damson Plum", "Mirabelle Plum", "Greengage Plum",
      "Moorpark Apricot", "Blenheim Apricot", "Aprium", "Pluot", "Bing Sweet Cherry",
      "Rainier Cherry", "Stella Cherry", "Montmorency Sour Cherry", "Morello Cherry",
      "Nanking Cherry", "American Persimmon", "Fuyu Persimmon", "Hachiya Persimmon",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-citrus",
    subcategoryLabel: "Citrus Fruits",
    familyTag: "Rutaceae",
    defaultIcon: "openmoji:tangerine",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [
      [/lemon|yuzu/i, "openmoji:lemon"],
      [/lime|calamansi/i, "openmoji:lime"],
      [/grapefruit|pomelo|blood orange/i, "openmoji:half-orange-fruit"],
    ],
    items: [
      "Eureka Lemon", "Lisbon Lemon", "Meyer Lemon", "Ponderosa Lemon", "Key Lime",
      "Persian (Tahiti) Lime", "Kaffir (Makrut) Lime", "Finger Lime", "Calamansi",
      "Navel Orange", "Valencia Orange", "Blood Orange", "Cara Cara Orange",
      "Seville Bitter Orange", "Clementine", "Tangerine", "Satsuma Mandarin",
      "Tangelo (Minneola)", "Pomelo", "Pink Grapefruit", "Ruby Red Grapefruit",
      "Yuzu", "Kumquat (Nagami)", "Bergamot Orange",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-tropical",
    subcategoryLabel: "Tropical & Subtropical",
    familyTag: "Orchard / Tropical",
    defaultIcon: "openmoji:mango",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [
      [/banana|plantain/i, "openmoji:banana"],
      [/pineapple|jackfruit|durian|breadfruit/i, "openmoji:pineapple"],
      [/avocado/i, "openmoji:avocado"],
      [/date palm/i, "openmoji:palm-tree"],
      [/guava|sapota|fig|feijoa|dragonfruit/i, "openmoji:kiwi-fruit"],
      [/pomegranate|lychee|rambutan|passionfruit|tamarillo/i, "openmoji:peach"],
    ],
    items: [
      "Alphonso Mango", "Kent Mango", "Tommy Atkins Mango", "Ataulfo Mango", "Kesar Mango",
      "Cavendish Banana", "Gros Michel Banana", "Red Dacca Banana", "Lady Finger Banana",
      "Cooking Plantain", "Red Lady Papaya", "Solo Papaya", "Red Flesh Guava",
      "White Guava", "Strawberry Guava", "Pineapple (Smooth Cayenne)", "Queen Pineapple",
      "Hass Avocado", "Fuerte Avocado", "Reed Avocado", "Lychee", "Longan", "Rambutan",
      "Mangosteen", "White Dragonfruit (Pitaya)", "Red Dragonfruit", "Yellow Dragonfruit",
      "Purple Passionfruit", "Yellow Passionfruit", "Custard Apple (Sitaphal)",
      "Soursop (Graviola)", "Cherimoya", "Sapota (Chikoo)", "Jackfruit", "Breadfruit",
      "Starfruit (Carambola)", "Durian", "Brown Turkey Fig", "Black Mission Fig",
      "Kadota Fig", "Wonderful Pomegranate", "Bhagwa Pomegranate", "Medjool Date Palm",
      "Feijoa (Pineapple Guava)", "Tamarillo (Tree Tomato)", "Bael Fruit",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-dryland",
    subcategoryLabel: "Olives & Dryland Orchard",
    familyTag: "Orchard / Xeriscape",
    defaultIcon: "openmoji:olive",
    defaultFill: "#ECF7F0",
    defaultBorder: "#4A6355",
    iconRules: [
      [/cactus|prickly pear/i, "openmoji:cactus"],
      [/jujube|rose apple|wax apple|jabuticaba|amla|jamun/i, "openmoji:cherries"],
      [/sapote/i, "openmoji:kiwi-fruit"],
    ],
    items: [
      "Arbequina Olive", "Kalamata Olive", "Mission Olive", "Manzanillo Olive",
      "Koroneiki Olive", "Amla (Indian Gooseberry)", "Jamun (Java Plum)",
      "Ber (Indian Jujube)", "Chinese Jujube", "Carob", "Phalsa", "Kokum",
      "Rose Apple", "Wax Apple", "Miracle Fruit", "Jabuticaba",
      "White Sapote", "Black Sapote", "Pepino Fruit", "Cactus Pear (Prickly Pear)",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-berries",
    subcategoryLabel: "Berries (Cane & Bush)",
    familyTag: "Berries",
    defaultIcon: "openmoji:blueberries",
    defaultFill: "#EFF6FF",
    defaultBorder: "#3B82F6",
    iconRules: [
      [/strawberry/i, "openmoji:strawberry"],
      [/cranberry|goji|currant|raspberry|gooseberry|cherry|mulberry/i, "openmoji:cherries"],
    ],
    items: [
      "June-Bearing Strawberry", "Everbearing Strawberry", "Day-Neutral Strawberry",
      "Alpine Strawberry", "Highbush Blueberry", "Lowbush Blueberry", "Rabbiteye Blueberry",
      "Red Raspberry", "Golden Raspberry", "Black Raspberry", "Heritage Raspberry",
      "Thornless Blackberry", "Marionberry", "Boysenberry", "Loganberry", "Tayberry",
      "Red Currant", "Black Currant", "White Currant", "Gooseberry",
      "Elderberry (American)", "Black Elderberry", "Black Mulberry", "White Mulberry",
      "Pakistan Mulberry", "Cranberry", "Lingonberry", "Goji Berry",
      "Honeyberry (Haskap)", "Aronia (Chokeberry)",
    ],
  },
  {
    categoryId: "fruits",
    categoryLabel: "Fruits & Berries",
    subcategoryId: "fruit-melons-vines",
    subcategoryLabel: "Melons, Grapes & Kiwis",
    familyTag: "Vines & Melons",
    defaultIcon: "openmoji:melon",
    defaultFill: "#FEECEB",
    defaultBorder: "#E5534B",
    iconRules: [
      [/watermelon/i, "openmoji:watermelon"],
      [/grape|muscadine|cabernet|chardonnay/i, "openmoji:grapes"],
      [/kiwi|akebia/i, "openmoji:kiwi-fruit"],
    ],
    items: [
      "Crimson Sweet Watermelon", "Sugar Baby Watermelon", "Seedless Watermelon",
      "Yellow Doll Watermelon", "Cantaloupe (Muskmelon)", "Charentais Melon",
      "Honeydew Melon", "Galia Melon", "Canary Melon", "Crenshaw Melon",
      "Concord Grape", "Thompson Seedless Grape", "Flame Seedless Grape",
      "Cabernet Sauvignon Vine", "Chardonnay Vine", "Muscadine Grape",
      "Fuzzy Kiwi (Hayward)", "Golden Kiwi", "Hardy Kiwi", "Akebia Vine",
    ],
  },

  // ================= 3. HERBS & SPICES (150) =================
  {
    categoryId: "herbs_spices",
    categoryLabel: "Herbs & Spices",
    subcategoryId: "herb-culinary",
    subcategoryLabel: "Culinary Leaf Herbs",
    familyTag: "Lamiaceae / Apiaceae",
    defaultIcon: "openmoji:herb",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [[/shiso/i, "openmoji:leafy-green"]],
    items: [
      "Genovese Sweet Basil", "Thai Basil", "Purple Opal Basil", "Lemon Basil",
      "Cinnamon Basil", "Cilantro (Coriander Leaf)", "Flat-Leaf Italian Parsley",
      "Curly Parsley", "Spearmint", "Peppermint", "Chocolate Mint", "Apple Mint",
      "Greek Oregano", "Mexican Oregano", "English Thyme", "Lemon Thyme",
      "Creeping Thyme", "Upright Rosemary", "Prostrate Rosemary", "Garden Sage",
      "Purple Sage", "Pineapple Sage", "Dill", "French Tarragon", "Russian Tarragon",
      "Sweet Marjoram", "Summer Savory", "Winter Savory", "Chervil", "Bay Laurel",
      "Curry Leaf Tree", "Green Shiso (Perilla)", "Red Shiso", "Culantro",
      "Lovage", "Stevia",
    ],
  },
  {
    categoryId: "herbs_spices",
    categoryLabel: "Herbs & Spices",
    subcategoryId: "herb-seed-spices",
    subcategoryLabel: "Seed Spices & Umbels",
    familyTag: "Seed Spices",
    defaultIcon: "openmoji:herb",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [[/sesame|poppy|mustard|nigella/i, "openmoji:beans"]],
    items: [
      "Cumin (Jeera)", "Fennel Seed", "Sweet Anise", "Fenugreek Seed (Methi)",
      "Yellow Mustard", "Brown Mustard", "Black Mustard", "Ajwain (Carom)",
      "Caraway", "Coriander Seed", "Black Cumin (Nigella / Kalonji)", "Celery Seed",
      "Dill Seed", "White Sesame", "Black Sesame", "Poppy Seed",
      "Annatto (Achiote)", "Sumac", "Juniper Berry", "Pink Peppercorn",
      "Fenugreek Sprout", "Star Anise", "Mustard Cress", "Herb Angelica",
    ],
  },
  {
    categoryId: "herbs_spices",
    categoryLabel: "Herbs & Spices",
    subcategoryId: "herb-rhizome-bark",
    subcategoryLabel: "Rhizome, Bark & Pod Spices",
    familyTag: "Spices",
    defaultIcon: "openmoji:ginger-root",
    defaultFill: "#FFF3E8",
    defaultBorder: "#ED8936",
    iconRules: [
      [/chili|paprika|mirch/i, "openmoji:hot-pepper"],
      [/saffron|vanilla|clove/i, "openmoji:blossom"],
      [/tamarind/i, "openmoji:pea-pod"],
      [/curry plant|lemongrass|kaffir/i, "openmoji:herb"],
    ],
    items: [
      "Turmeric (Alleppey)", "Kasturi Turmeric", "Mango Ginger", "Culinary Ginger",
      "Blue Ginger", "Greater Galangal", "Lesser Galangal", "Green Cardamom",
      "Black Cardamom", "Black Pepper Vine", "White Pepper", "Long Pepper (Pippali)",
      "Ceylon Cinnamon", "Cassia Bark", "Clove", "Nutmeg", "Mace", "Allspice",
      "Vanilla Bean Orchid", "Saffron Crocus", "Asafoetida (Hing)", "Tamarind Spice",
      "Dried Chili (Paprika)", "Kashmiri Mirch", "Kokum Rind", "Curry Plant (Helichrysum)",
      "Lemongrass (East Indian)", "Kaffir Leaf Spice",
    ],
  },
  {
    categoryId: "herbs_spices",
    categoryLabel: "Herbs & Spices",
    subcategoryId: "herb-medicinal",
    subcategoryLabel: "Tea & Medicinal Herbs",
    familyTag: "Botanical / Medicinal",
    defaultIcon: "openmoji:herb",
    defaultFill: "#F3EEFC",
    defaultBorder: "#805AD5",
    iconRules: [
      [/lavender/i, "openmoji:hyacinth"],
      [/hibiscus/i, "openmoji:hibiscus"],
      [/chamomile|yarrow|feverfew/i, "openmoji:white-flower"],
      [/calendula|echinacea/i, "openmoji:blossom"],
      [/aloe/i, "openmoji:potted-plant"],
    ],
    items: [
      "German Chamomile", "Roman Chamomile", "English Lavender", "French Lavender",
      "Lemon Balm", "Holy Basil (Krishna Tulsi)", "Rama Tulsi", "Vana Tulsi",
      "Ashwagandha", "Echinacea Purpurea", "Valerian", "Calendula (Pot Marigold)",
      "St. John's Wort", "Brahmi (Bacopa)", "Gotu Kola", "Moringa Oleifera",
      "Aloe Vera", "Comfrey (Bocking 14)", "Stinging Nettle", "Yarrow", "Feverfew",
      "Marshmallow Herb", "Mullein", "Plantain Herb (Broadleaf)", "Mugwort",
      "Wormwood", "Rue", "Lemon Verbena", "Bee Balm (Bergamot)", "Catnip",
      "Passionflower Vine", "Hibiscus Tea", "Dandelion Root", "Milk Thistle",
      "Burdock Herb", "Cleavers", "Chicory Herb", "Shatavari", "Giloy (Guduchi)",
      "Kalmegh", "Vetiver Root", "Citronella Grass", "Palmarosa", "Patchouli",
    ],
  },
  {
    categoryId: "herbs_spices",
    categoryLabel: "Herbs & Spices",
    subcategoryId: "herb-beverage",
    subcategoryLabel: "Beverage & Ferment Crops",
    familyTag: "Beverage Crops",
    defaultIcon: "openmoji:roasted-coffee-bean",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [
      [/tea|hops|mate|rooibos|sugarcane/i, "openmoji:herb"],
      [/roselle/i, "openmoji:hibiscus"],
      [/agave/i, "openmoji:cactus"],
    ],
    items: [
      "Arabica Coffee", "Robusta Coffee", "Liberica Coffee",
      "Green/Black Tea (Camellia sinensis)", "Assam Tea", "Darjeeling Tea",
      "Cacao (Criollo)", "Cacao (Forastero)", "Cascade Hops", "Saaz Hops",
      "Citra Hops", "Yerba Mate", "Rooibos", "Roselle (Gongura/Sorrel)",
      "Chicory Coffee Root", "Barley Malt Cultivar", "Agave (Tequilana)", "Sugarcane",
    ],
  },

  // ================= 4. GRAINS & PULSES (110) =================
  {
    categoryId: "grains_pulses",
    categoryLabel: "Grains & Pulses",
    subcategoryId: "grain-cereals",
    subcategoryLabel: "Cereal Grains & Pseudocereals",
    familyTag: "Poaceae / Amaranthaceae",
    defaultIcon: "openmoji:sheaf-of-rice",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [[/corn|popcorn/i, "openmoji:ear-of-corn"]],
    items: [
      "Hard Red Winter Wheat", "Soft White Wheat", "Durum Wheat", "Spelt", "Einkorn",
      "Emmer (Farro)", "Khorasan (Kamut)", "Basmati Rice", "Jasmine Rice", "Arborio Rice",
      "Brown Paddy Rice", "Upland Dryland Rice", "Wild Rice", "Dent Field Corn",
      "Flint Corn", "Popcorn", "Flour Corn", "Six-Row Barley", "Two-Row Barley",
      "Hulless Barley", "Rolled/Hull Oats", "Naked Oats", "Cereal Rye", "Triticale",
      "White Quinoa", "Red Quinoa", "Black Quinoa", "Grain Amaranth",
      "Buckwheat", "Tartary Buckwheat", "Chia", "Job's Tears",
    ],
  },
  {
    categoryId: "grains_pulses",
    categoryLabel: "Grains & Pulses",
    subcategoryId: "grain-millets",
    subcategoryLabel: "Millets & Sorghum",
    familyTag: "Dryland Cereals",
    defaultIcon: "openmoji:sheaf-of-rice",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    items: [
      "Grain Sorghum (Jowar)", "Sweet Sorghum", "Pearl Millet (Bajra)",
      "Finger Millet (Ragi)", "Foxtail Millet (Kangni)", "Proso Millet",
      "Little Millet (Kutki)", "Kodo Millet", "Barnyard Millet (Sanwa)",
      "Browntop Millet", "White Teff", "Brown Teff", "Fonio",
      "Japanese Millet", "Guinea Corn", "Broomcorn",
    ],
  },
  {
    categoryId: "grains_pulses",
    categoryLabel: "Grains & Pulses",
    subcategoryId: "grain-pulses",
    subcategoryLabel: "Dry Pulses & Field Beans",
    familyTag: "Fabaceae (Pulses)",
    defaultIcon: "openmoji:beans",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [[/pea(?!nut)/i, "openmoji:pea-pod"]],
    items: [
      "Desi Chickpea", "Kabuli Chickpea", "Red Lentil (Masoor)", "Green Lentil",
      "Black Beluga Lentil", "French Puy Lentil", "Pigeon Pea (Tur / Arhar)",
      "Mung Bean (Moong)", "Black Gram (Urad)", "Cowpea (Black-Eyed Pea)", "Crowder Pea",
      "Field Soybean", "Black Soybean", "Red Kidney Bean", "White Cannellini Bean",
      "Pinto Bean", "Black Turtle Bean", "Navy Bean", "Great Northern Bean",
      "Cranberry Bean", "Adzuki Bean", "Tepary Bean", "Moth Bean", "Horse Gram (Kulthi)",
      "Bambara Groundnut", "Grass Pea", "Dry Fava Bean", "Dry Marrowfat Pea",
      "Split Yellow Pea", "Split Green Pea", "Sweet White Lupin",
      "Andean Lupin (Tarwi)", "Winged Seed Bean", "Rice Bean", "Jack Bean Grain",
      "Guar (Cluster Seed)",
    ],
  },
  {
    categoryId: "grains_pulses",
    categoryLabel: "Grains & Pulses",
    subcategoryId: "grain-oilseeds",
    subcategoryLabel: "Oilseeds & Fiber Crops",
    familyTag: "Oilseed / Fiber",
    defaultIcon: "openmoji:seedling",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [
      [/sunflower/i, "openmoji:sunflower"],
      [/peanut/i, "openmoji:peanuts"],
      [/palm/i, "openmoji:palm-tree"],
      [/coconut/i, "openmoji:coconut"],
    ],
    items: [
      "Black Oil Sunflower", "Confectionery Sunflower", "Virginia Peanut", "Runner Peanut",
      "Spanish Peanut", "Valencia Peanut", "Canola / Rapeseed", "Camelina", "Golden Flax",
      "Brown Flax", "Linseed", "Safflower", "Castor Bean", "Perilla Oilseed",
      "Niger Seed (Ramtil)", "Oil Palm", "Upland Cotton", "Pima Cotton",
      "Industrial Hemp (Fiber)", "CBD Hemp", "White Jute", "Tossa Jute", "Kenaf",
      "Sisal Agave", "Ramie", "Coir Coconut Fiber",
    ],
  },

  // ================= 5. NUTS & AGROFORESTRY TREES (58) =================
  {
    categoryId: "nuts_trees",
    categoryLabel: "Nuts & Trees",
    subcategoryId: "tree-temperate-nuts",
    subcategoryLabel: "Temperate Tree Nuts",
    familyTag: "Tree Nuts",
    defaultIcon: "openmoji:chestnut",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [[/pine nut/i, "openmoji:evergreen-tree"]],
    items: [
      "Nonpareil Almond", "Carmel Almond", "English Walnut", "Black Walnut", "Heartnut",
      "Butternut", "Papershell Pecan", "Northern Pecan", "European Hazelnut (Filbert)",
      "American Hazelnut", "American Chestnut", "Chinese Chestnut", "Sweet Chestnut",
      "Kerman Pistachio", "Shagbark Hickory", "Korean Stone Pine (Pine Nut)",
    ],
  },
  {
    categoryId: "nuts_trees",
    categoryLabel: "Nuts & Trees",
    subcategoryId: "tree-tropical-nuts",
    subcategoryLabel: "Tropical & Palm Nuts",
    familyTag: "Tropical Nuts",
    defaultIcon: "openmoji:coconut",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [[/cashew|macadamia|brazil|pili|ginkgo|kukui/i, "openmoji:chestnut"]],
    items: [
      "Cashew Nut", "Tall Coconut Palm", "Dwarf Green Coconut", "King Coconut",
      "Macadamia Integrifolia", "Brazil Nut", "Pili Nut", "Kukui (Candlenut)",
      "Areca Nut", "Ginkgo Nut", "Baobab Seed Nut", "Shea Nut Tree",
      "Breadnut", "Tropical Almond (Terminalia)",
    ],
  },
  {
    categoryId: "nuts_trees",
    categoryLabel: "Nuts & Trees",
    subcategoryId: "tree-agroforestry",
    subcategoryLabel: "Timber & Agroforestry Trees",
    familyTag: "Agroforestry",
    defaultIcon: "openmoji:deciduous-tree",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [
      [/pine|fir|cedar|cypress/i, "openmoji:evergreen-tree"],
      [/willow|poplar|locust/i, "openmoji:leafless-tree"],
    ],
    items: [
      "Gliricidia Sepium", "Leucaena (Subabul)", "Neem Tree", "Pongamia (Karanj)",
      "Teak", "Mahogany", "Sandalwood", "Moso Bamboo", "Clumping Bambusa",
      "Hybrid Poplar", "Basket Willow", "Black Locust", "Honey Locust", "Red Alder",
      "Nitrogen-Fixing Acacia", "Silver Oak (Grevillea)", "Eucalyptus", "Paulownia",
      "White Oak", "Red Oak", "Sugar Maple", "Silver Birch", "Scots Pine",
      "Douglas Fir", "Cedar Windbreak", "Cypress", "Casuarina", "Jackfruit Timber",
    ],
  },

  // ================= 6. FLOWERS & ORNAMENTALS (102) =================
  {
    categoryId: "flowers",
    categoryLabel: "Flowers & Ornamentals",
    subcategoryId: "flower-cut",
    subcategoryLabel: "Cut Flowers",
    familyTag: "Floriculture",
    defaultIcon: "openmoji:blossom",
    defaultFill: "#FFF1F2",
    defaultBorder: "#E11D48",
    iconRules: [
      [/rose/i, "openmoji:rose"],
      [/sunflower/i, "openmoji:sunflower"],
      [/tulip|lily|gladiolus/i, "openmoji:tulip"],
      [/hibiscus|celosia/i, "openmoji:hibiscus"],
    ],
    items: [
      "Hybrid Tea Rose", "Shrub Rose", "Mammoth Sunflower", "Autumn Beauty Sunflower",
      "Dinnerplate Dahlia", "Pompon Dahlia", "Benary's Giant Zinnia", "Cactus Zinnia",
      "Sensation Cosmos", "Chocolate Cosmos", "African Marigold", "French Marigold",
      "Triumph Tulip", "Parrot Tulip", "Asiatic Lily", "Oriental Lily", "Gladiolus",
      "Chrysanthemum", "Peony", "Ranunculus", "Anemone", "Snapdragon", "Lisianthus",
      "Sweet Pea", "Gerbera Daisy", "Carnation", "Delphinium", "Larkspur", "Foxglove",
      "Celosia (Cockscomb)", "Gomphrena (Globe Amaranth)", "Statice", "Strawflower",
      "Scabiosa", "Stock (Matthiola)", "Bells of Ireland",
    ],
  },
  {
    categoryId: "flowers",
    categoryLabel: "Flowers & Ornamentals",
    subcategoryId: "flower-pollinator",
    subcategoryLabel: "Pollinator & Insectary",
    familyTag: "Beneficial Insectary",
    defaultIcon: "openmoji:blossom",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [
      [/lavender|sage|salvia|lupine|hyssop/i, "openmoji:hyacinth"],
      [/daisy|alyssum|yarrow/i, "openmoji:white-flower"],
      [/susan|tithonia|coreopsis|goldenrod/i, "openmoji:sunflower"],
    ],
    items: [
      "Lacy Phacelia", "Borage", "Sweet Alyssum", "Purple Coneflower", "Common Milkweed",
      "Butterfly Weed", "Swamp Milkweed", "Goldenrod", "Anise Hyssop", "Agastache",
      "New England Aster", "Blanket Flower (Gaillardia)", "Black-Eyed Susan",
      "Shasta Daisy", "Coreopsis", "Lavender Spike", "Russian Sage", "Salvia Nemorosa",
      "Lupine", "California Poppy", "Cornflower (Bachelor's Button)",
      "Verbena Bonariensis", "Joe Pye Weed", "Mountain Mint", "Yarrow Gold",
      "Tithonia (Mexican Sunflower)",
    ],
  },
  {
    categoryId: "flowers",
    categoryLabel: "Flowers & Ornamentals",
    subcategoryId: "flower-edible",
    subcategoryLabel: "Edible Flowers",
    familyTag: "Culinary Blooms",
    defaultIcon: "openmoji:hibiscus",
    defaultFill: "#FFF1F2",
    defaultBorder: "#E11D48",
    iconRules: [
      [/rose/i, "openmoji:rose"],
      [/chamomile|jasmine|elderflower|tuberose/i, "openmoji:white-flower"],
    ],
    items: [
      "Nasturtium", "Calendula Petal", "Johnny Jump-Up", "Pansy", "Viola",
      "Squash Blossom", "Rose Petal", "Daylily Bud", "Chive Blossom", "Elderflower",
      "Borage Star Flower", "Scarlet Runner Blossom", "Chamomile Flower",
      "Jasmine (Mogra)", "Tuberose", "Garland Chrysanthemum",
    ],
  },
  {
    categoryId: "flowers",
    categoryLabel: "Flowers & Ornamentals",
    subcategoryId: "flower-shrubs",
    subcategoryLabel: "Shrubs, Foliage & Screens",
    familyTag: "Ornamentals",
    defaultIcon: "openmoji:cherry-blossom",
    defaultFill: "#F3EEFC",
    defaultBorder: "#805AD5",
    iconRules: [
      [/cactus/i, "openmoji:cactus"],
      [/lotus|water lily/i, "openmoji:lotus"],
      [/boxwood|privet|fern|hosta|grass/i, "openmoji:potted-plant"],
      [/hibiscus/i, "openmoji:hibiscus"],
    ],
    items: [
      "Boxwood Hedge", "Privet Hedge", "Bigleaf Hydrangea", "Panicle Hydrangea",
      "Camellia Japonica", "Azalea", "Rhododendron", "Tropical Hibiscus",
      "Bougainvillea", "Jasmine Vine", "Honeysuckle", "Clematis", "Wisteria",
      "Ornamental Grass (Miscanthus)", "Feather Reed Grass", "Fern Frond", "Hosta",
      "Prickly Pear Cactus", "Golden Barrel Cactus", "Sacred Lotus", "Water Lily",
      "Cherry Blossom Tree", "Magnolia", "Lilac",
    ],
  },

  // ================= 7. COVER CROPS & FORAGE (58) =================
  {
    categoryId: "cover_crops",
    categoryLabel: "Cover Crops",
    subcategoryId: "cover-legumes",
    subcategoryLabel: "Nitrogen-Fixing Legumes",
    familyTag: "Nitrogen Fixer",
    defaultIcon: "openmoji:four-leaf-clover",
    defaultFill: "#EBF9F1",
    defaultBorder: "#1F7A4C",
    iconRules: [[/trefoil|sainfoin/i, "openmoji:shamrock"], [/pea|cowpea|vetch|lablab/i, "openmoji:seedling"]],
    items: [
      "Crimson Clover", "Red Clover", "White Dutch Clover", "Ladino Clover",
      "Berseem Clover", "Subterranean Clover", "Alfalfa (Lucerne)", "Hairy Vetch",
      "Common Vetch", "Chickling Vetch", "Austrian Winter Pea", "Spring Field Pea",
      "Iron & Clay Cowpea", "Sunn Hemp", "Sesbania (Dhaincha)", "Lablab", "Desmodium",
      "Stylo", "Birdsfoot Trefoil", "Sweet Clover (Yellow)", "Sainfoin", "Partridge Pea",
    ],
  },
  {
    categoryId: "cover_crops",
    categoryLabel: "Cover Crops",
    subcategoryId: "cover-grasses",
    subcategoryLabel: "Grasses & Biomass",
    familyTag: "Biomass Builder",
    defaultIcon: "openmoji:sheaf-of-rice",
    defaultFill: "#ECF7F0",
    defaultBorder: "#2E9E63",
    items: [
      "Winter Cereal Rye", "Annual Ryegrass", "Perennial Ryegrass", "Spring Oat Cover",
      "Sorghum-Sudangrass Hybrid", "Forage Pearl Millet", "Japanese Millet Cover",
      "Teff Grass Pasture", "Orchardgrass", "Tall Fescue", "Timothy Grass",
      "Kentucky Bluegrass", "Bermuda Grass", "Bahia Grass", "Napier (Elephant) Grass",
      "Guinea Grass", "Vetiver Erosion Strip", "Lemon Grass Erosion Strip",
      "Miscanthus Biomass", "Switchgrass",
    ],
  },
  {
    categoryId: "cover_crops",
    categoryLabel: "Cover Crops",
    subcategoryId: "cover-biodrillers",
    subcategoryLabel: "Bio-Drillers & Living Mulches",
    familyTag: "Soil Conditioner",
    defaultIcon: "openmoji:seedling",
    defaultFill: "#ECF7F0",
    defaultBorder: "#1F7A4C",
    iconRules: [
      [/radish|turnip/i, "openmoji:root-vegetable"],
      [/mustard|rapeseed|kale/i, "openmoji:leafy-green"],
      [/sunflower/i, "openmoji:sunflower"],
      [/clover/i, "openmoji:four-leaf-clover"],
    ],
    items: [
      "Daikon Tillage Radish", "Forage Turnip", "Purple Top Forage Turnip",
      "Yellow Mustard Biofumigant", "Oriental Mustard Cover", "Dwarf Essex Rapeseed",
      "Forage Kale", "Buckwheat Summer Cover", "Phacelia Cover", "Oilseed Radish",
      "Flax Cover", "Sunflower Biomass Cover", "Azolla Aquatic Fern",
      "Duckweed Bio-Feed", "Living White Clover Path", "Creeping Thyme Living Mulch",
    ],
  },

  // ================= 8. LIVESTOCK, BEES & AQUACULTURE (34) =================
  {
    categoryId: "livestock_bees",
    categoryLabel: "Livestock & Bees",
    subcategoryId: "animal-apiary",
    subcategoryLabel: "Apiary & Beneficial Insects",
    familyTag: "Pollinators",
    defaultIcon: "openmoji:honeybee",
    defaultFill: "#FEF8E6",
    defaultBorder: "#D69E2E",
    iconRules: [
      [/butterfly/i, "openmoji:monarch-butterfly"],
      [/ladybug|hoverfly|lacewing/i, "openmoji:lady-beetle"],
    ],
    items: [
      "Langstroth Beehive", "Top-Bar Hive", "Flow Hive", "Stingless Bee Box",
      "Mason Bee Hotel", "Bumblebee Nest Box", "Butterfly Pollinator Garden",
      "Ladybug Habitat", "Hoverfly Insectary", "Lacewing Refuge",
    ],
  },
  {
    categoryId: "livestock_bees",
    categoryLabel: "Livestock & Bees",
    subcategoryId: "animal-pasture",
    subcategoryLabel: "Poultry & Pastured Livestock",
    familyTag: "Rotational Grazing",
    defaultIcon: "openmoji:chicken",
    defaultFill: "#FFF3E8",
    defaultBorder: "#8D6E63",
    iconRules: [
      [/duck/i, "openmoji:duck"],
      [/geese|goose/i, "openmoji:goose"],
      [/turkey/i, "openmoji:turkey"],
      [/rabbit/i, "openmoji:rabbit"],
      [/goat/i, "openmoji:goat"],
      [/sheep|ram/i, "openmoji:ewe"],
      [/cattle/i, "openmoji:cow"],
      [/pig/i, "openmoji:pig"],
      [/horse|donkey/i, "openmoji:horse"],
    ],
    items: [
      "Laying Hen Coop", "Broiler Chicken Tractor", "Khaki Campbell Ducks",
      "Muscovy Ducks", "Guard Geese", "Heritage Turkeys", "Meat/Fiber Rabbits",
      "Dairy Goats", "Meat Goats", "Wool/Hair Sheep", "Ram Paddock",
      "Dairy Cattle Pasture", "Beef Cattle Rotational Paddock", "Pastured Pigs",
      "Working Draft Horse", "Donkey Guardian",
    ],
  },
  {
    categoryId: "livestock_bees",
    categoryLabel: "Livestock & Bees",
    subcategoryId: "animal-aquaculture",
    subcategoryLabel: "Aquaculture & Vermiculture",
    familyTag: "Aqua / Worms",
    defaultIcon: "openmoji:fish",
    defaultFill: "#EFF6FF",
    defaultBorder: "#3B82F6",
    iconRules: [
      [/worm|soldier fly/i, "openmoji:worm"],
      [/aquaponics|duckweed/i, "openmoji:water-wave"],
    ],
    items: [
      "Tilapia Fish Pond", "Catfish Pond", "Trout Raceway", "Freshwater Shrimp Tank",
      "Aquaponics Grow Bed", "Duckweed Bio-Pond", "Vermicompost Worm Bed",
      "Black Soldier Fly Larvae Bin",
    ],
  },

  // ================= 9. FARM STRUCTURES & WATER (48) =================
  {
    categoryId: "structures",
    categoryLabel: "Structures & Water",
    subcategoryId: "struct-protected",
    subcategoryLabel: "Greenhouses & Tunnels",
    familyTag: "Protected Culture",
    defaultIcon: "openmoji:house-with-garden",
    defaultFill: "#F1F5F3",
    defaultBorder: "#4A6355",
    iconRules: [
      [/tunnel|hoophouse|shade|frame/i, "openmoji:tent"],
      [/mushroom/i, "openmoji:mushroom"],
    ],
    items: [
      "Glass Greenhouse", "Polycarbonate Greenhouse", "High Tunnel",
      "Caterpillar Hoophouse", "Low Tunnel", "Cold Frame", "Shade Net House",
      "Seedling Propagation Nursery", "Mist Bench House", "Mushroom Fruiting Shed",
    ],
  },
  {
    categoryId: "structures",
    categoryLabel: "Structures & Water",
    subcategoryId: "struct-buildings",
    subcategoryLabel: "Barns, Storage & Processing",
    familyTag: "Farmstead",
    defaultIcon: "openmoji:hut",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [
      [/barn|processing/i, "openmoji:houses"],
      [/tractor/i, "openmoji:tractor"],
      [/stand|market/i, "openmoji:pickup-truck"],
      [/cool|cellar|dryer/i, "openmoji:thermometer"],
      [/wash|crate/i, "openmoji:basket"],
      [/honey/i, "openmoji:honey-pot"],
    ],
    items: [
      "Main Barn", "Tool & Implement Shed", "Wash & Pack Station",
      "Walk-In Cold Room", "Underground Root Cellar", "Grain Silo",
      "Solar Produce Dryer", "Tractor & Mower Bay", "Farm Stand / Market Stall",
      "Honey Extraction Shed", "Milk Parlor", "Poultry Processing Room",
      "Potting Bench Shed", "Harvest Crate Staging",
    ],
  },
  {
    categoryId: "structures",
    categoryLabel: "Structures & Water",
    subcategoryId: "struct-compost",
    subcategoryLabel: "Compost & Fertility Bays",
    familyTag: "Soil Building",
    defaultIcon: "openmoji:wastebasket",
    defaultFill: "#F5F0EE",
    defaultBorder: "#8D6E63",
    iconRules: [
      [/worm/i, "openmoji:worm"],
      [/tea/i, "openmoji:bucket"],
      [/woodchip|mixing|topsoil/i, "openmoji:wood"],
    ],
    items: [
      "3-Bay Compost System", "Static Aerated Compost Pile", "Leaf Mold Wire Bin",
      "Worm Compost Bay", "Biochar Kiln / Pit", "Compost Tea Brewer",
      "Soil Mixing Pad", "Aged Manure Bay", "Woodchip Mulch Pile", "Topsoil Stockpile",
    ],
  },
  {
    categoryId: "structures",
    categoryLabel: "Structures & Water",
    subcategoryId: "struct-water-access",
    subcategoryLabel: "Water, Fencing & Paths",
    familyTag: "Site Infrastructure",
    defaultIcon: "openmoji:droplet",
    defaultFill: "#EFF6FF",
    defaultBorder: "#3B82F6",
    iconRules: [
      [/pond|swale|dam/i, "openmoji:water-wave"],
      [/well|pump/i, "openmoji:fountain"],
      [/gravel|rock/i, "openmoji:rock"],
      [/fence|trellis/i, "openmoji:ladder"],
      [/bed frame|walkway/i, "openmoji:wood"],
    ],
    items: [
      "Farm Irrigation Pond", "Rainwater Catchment Cistern", "Borehole / Well House",
      "Solar Pump Station", "Drip Manifold & Filter Shed", "Contour Swale & Berm",
      "Check Dam", "Raised Timber Bed Frame", "Mulched Walkway",
      "Gravel Farm Track", "Deer Perimeter Fence", "Electric Paddock Fence",
      "Overhead Trellis / Pergola", "Rock Wall / Terrace",
    ],
  },
];

const seenIds = new Set<string>();

export const CROP_CATALOG: CropCatalogItem[] = SUBGROUPS.flatMap((group) =>
  group.items.map((name) => {
    const baseId = slugify(name);
    const id = seenIds.has(baseId)
      ? `${group.subcategoryId}-${baseId}`
      : baseId;
    seenIds.add(id);

    const aliases = extractParentheticalAliases(name);
    const keywords = Array.from(
      new Set([
        name.toLowerCase(),
        group.categoryLabel.toLowerCase(),
        group.subcategoryLabel.toLowerCase(),
        group.familyTag.toLowerCase(),
        ...aliases,
      ])
    );

    return {
      id,
      name,
      categoryId: group.categoryId,
      categoryLabel: group.categoryLabel,
      subcategoryId: group.subcategoryId,
      subcategoryLabel: group.subcategoryLabel,
      iconId: resolveIcon(name, group.defaultIcon, group.iconRules),
      familyTag: group.familyTag,
      keywords,
      defaultFill: group.defaultFill,
      defaultBorder: group.defaultBorder,
    };
  })
);

export const CROP_CATEGORY_TREE: CropCategoryNode[] = (() => {
  const map = new Map<CropCategoryId, CropCategoryNode>();
  for (const g of SUBGROUPS) {
    let node = map.get(g.categoryId);
    if (!node) {
      node = {
        id: g.categoryId,
        label: g.categoryLabel,
        count: 0,
        subcategories: [],
      };
      map.set(g.categoryId, node);
    }
    node.count += g.items.length;
    node.subcategories.push({
      id: g.subcategoryId,
      label: g.subcategoryLabel,
      count: g.items.length,
    });
  }
  return Array.from(map.values());
})();

export function findCatalogLabelForTile(
  iconId?: string,
  tileLabel?: string
): string {
  const cleanLabel = tileLabel?.trim().toLowerCase();
  if (cleanLabel) {
    const exact = CROP_CATALOG.find(
      (c) => c.name.toLowerCase() === cleanLabel
    );
    if (exact) return exact.name;
  }
  if (iconId) {
    const byIcon = CROP_CATALOG.find((c) => c.iconId === iconId);
    if (byIcon) return byIcon.name;
  }
  return "Select Crop or Icon";
}
