import { describe, expect, it } from "vitest";
import openmojiIcons from "@iconify-json/openmoji/icons.json";
import { getIconData } from "@iconify/utils";
import {
  CROP_CATALOG,
  CROP_CATEGORY_TREE,
  findCatalogLabelForTile,
} from "./cropCatalog";
import { CROP_ICON_CATALOG } from "../utils/cropIcons";

describe("cropCatalog & bundled OpenMoji icons", () => {
  it("contains at least 1,000 unique crop & structure entries across 9 categories", () => {
    expect(CROP_CATALOG.length).toBeGreaterThanOrEqual(1000);
    expect(CROP_CATEGORY_TREE).toHaveLength(9);

    const uniqueIds = new Set(CROP_CATALOG.map((c) => c.id));
    expect(uniqueIds.size).toBe(CROP_CATALOG.length);

    const treeSum = CROP_CATEGORY_TREE.reduce((acc, c) => acc + c.count, 0);
    expect(treeSum).toBe(CROP_CATALOG.length);
  });

  it("maps every catalog crop and core icon to a valid bundled OpenMoji SVG", () => {
    const missing: string[] = [];
    const allIconIds = new Set([
      ...CROP_ICON_CATALOG.map((c) => c.iconId),
      ...CROP_CATALOG.map((c) => c.iconId),
    ]);

    for (const iconId of allIconIds) {
      const name = iconId.includes(":") ? iconId.split(":")[1] : iconId;
      if (!getIconData(openmojiIcons, name)) {
        missing.push(iconId);
      }
    }
    expect(missing).toEqual([]);
  });

  it("supports searching regional aliases and resolving tile labels", () => {
    const bhindi = CROP_CATALOG.filter((c) =>
      c.keywords.some((k) => k.includes("bhindi"))
    );
    expect(bhindi.some((c) => c.name.includes("Okra") || c.name.includes("Bhindi"))).toBe(
      true
    );

    const ragi = CROP_CATALOG.filter((c) =>
      c.keywords.some((k) => k.includes("ragi"))
    );
    expect(ragi[0]?.iconId).toBe("openmoji:sheaf-of-rice");

    expect(findCatalogLabelForTile("openmoji:tomato", "Roma Tomato")).toBe(
      "Roma Tomato"
    );
  });
});
