import type { MetadataRoute } from 'next';
import { siteUrl, isProduction } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: isProduction ? '/' : undefined, disallow: isProduction ? ['/api/'] : '/' },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
