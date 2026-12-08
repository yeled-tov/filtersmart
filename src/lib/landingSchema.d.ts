interface SearchPage {
  slug: string;
  title: string;
  description: string;
  crumb: string;
  related: { href: string; text: string }[];
}
export function landingSchema(page: SearchPage, siteUrl: string): Record<string, unknown>;