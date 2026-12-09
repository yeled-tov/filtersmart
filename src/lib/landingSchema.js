/** Shared by the browser and prerenderer: no geographic coverage claims. */
export function landingSchema(page, siteUrl) {
  const base = siteUrl.replace(/\/$/, "");
  const url = `${base}/${page.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": page.slug === "phone-filtering" ? "CollectionPage" : "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: "he",
    isPartOf: { "@id": `${base}/#website` },
    publisher: { "@id": `${base}/#business` },
    about: { "@type": "Thing", name: page.crumb },
    // Companies a page compares, by name only: no URLs we have not verified.
    ...(page.mentions ? { mentions: page.mentions.map((name) => ({ "@type": "Organization", name })) } : {}),
    ...(page.slug === "phone-filtering" ? {
      mainEntity: {
        "@type": "ItemList",
        itemListElement: page.related.map((link, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: link.text,
          url: new URL(link.href, `${base}/`).href,
        })),
      },
    } : {}),
  };
}