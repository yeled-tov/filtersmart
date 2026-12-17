import { describe, expect, it } from "vitest";
import landings from "@/data/landings.json";
import { landingSchema } from "./landingSchema.js";

const base = "https://www.filterphone.com";

describe("filtering page search entities", () => {
  it("keeps each filtering page on its own public address", () => {
    for (const page of landings.pages) {
      const schema = landingSchema(page, `${base}/`);
      expect(schema.url).toBe(`${base}/${page.slug}`);
      expect(schema["@id"]).toBe(`${base}/${page.slug}#webpage`);
      expect(schema.isPartOf).toEqual({ "@id": `${base}/#website` });
      expect(schema.publisher).toEqual({ "@id": `${base}/#business` });
    }
  });

  it("links the selection guide to the actual existing solution pages", () => {
    const page = landings.pages.find((item) => item.slug === "phone-filtering");
    if (!page) throw new Error("Missing phone selection guide");
    const schema = landingSchema(page, base);
    expect(schema["@type"]).toBe("CollectionPage");
    expect(schema.mainEntity).toEqual({
      "@type": "ItemList",
      itemListElement: page.related.map((link, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: link.text,
        url: `${base}${link.href}`,
      })),
    });
    expect(page.related.map((link) => link.href)).toContain("/samsung-filtering");
    expect(page.related.map((link) => link.href)).toContain("/internet-filtering");
  });

  it("preserves the four existing search pages as independent pages", () => {
    for (const slug of ["internet-filtering", "samsung-filtering", "xiaomi-filtering", "kosher-phone"]) {
      const page = landings.pages.find((item) => item.slug === slug);
      if (!page) throw new Error(`Missing existing page: ${slug}`);
      const schema = landingSchema(page, base);
      expect(schema["@type"]).toBe("WebPage");
      expect(schema.mainEntity).toBeUndefined();
      expect(page.related.map((link) => link.href)).toContain("/phone-filtering");
    }
  });

  it("does not claim unverified worldwide service coverage", () => {
    for (const page of landings.pages) {
      const schema = landingSchema(page, base);
      expect(schema.areaServed).toBeUndefined();
      expect(schema.serviceArea).toBeUndefined();
      expect(schema.inLanguage).toBe("he");
    }
  });
});