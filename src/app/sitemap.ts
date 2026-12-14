import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { slugsProjets } from '@/parcours/projets-liste';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, changeFrequency: 'monthly', priority: 1 },
    ...slugsProjets.map(slug => ({ url: `${siteUrl}/projets/${slug}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${siteUrl}/prestations/outils-metier-crm`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
