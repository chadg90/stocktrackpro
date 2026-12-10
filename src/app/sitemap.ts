import { MetadataRoute } from 'next';
import { getAllPublishedComplianceArticles } from '@/lib/compliance-articles/server';
import { COMPLIANCE_TOPICS } from '@/lib/complianceTopics';
import { absolutePageUrl } from '@/lib/site';

/** Always render the current URL list. CDN cache is s-maxage=300 with no long SWR. */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publishedArticles = await getAllPublishedComplianceArticles();

  const articleLastModified = Object.fromEntries(
    publishedArticles.map((article) => [
      `/compliance-centre/${article.slug}`,
      new Date(article.dateModified ?? article.datePublished),
    ])
  ) as Record<string, Date>;
  const pageLastModified: Record<string, Date> = {
    '/features': new Date('2026-09-03'),
    '/features/delivery': new Date('2026-11-24'),
    '/about': new Date('2026-09-03'),
    '/pricing': new Date('2026-11-24'),
    '/faq': new Date('2026-11-24'),
    '/subscription-terms': new Date('2026-11-24'),
    '/terms': new Date('2026-11-24'),
    '/privacy': new Date('2026-11-24'),
    '/contact': new Date('2026-09-03'),
    '/vehicle-walkaround-check-app': new Date('2026-09-03'),
    '/vehicle-defect-reporting-software': new Date('2026-09-03'),
    '/fleet-mot-tax-reminders': new Date('2026-09-03'),
    '/small-fleet-management-software-uk': new Date('2026-12-10'),
    '/daily-van-check-app-uk': new Date('2026-12-10'),
    '/fleet-compliance-software-uk': new Date('2026-12-10'),
    '/customers/newstreet': new Date('2026-09-03'),
    '/customers/neemt': new Date('2026-09-03'),
  };

  const routes = [
    '/',
    '/features',
    '/features/delivery',
    '/vehicle-walkaround-check-app',
    '/vehicle-defect-reporting-software',
    '/fleet-mot-tax-reminders',
    '/small-fleet-management-software-uk',
    '/daily-van-check-app-uk',
    '/fleet-compliance-software-uk',
    '/about',
    '/pricing',
    '/faq',
    '/contact',
    '/getting-started',
    '/compliance-centre',
    ...COMPLIANCE_TOPICS.map((topic) => `/compliance-centre/topics/${topic.slug}`),
    ...publishedArticles.map((article) => `/compliance-centre/${article.slug}`),
    '/customers',
    '/customers/newstreet',
    '/customers/neemt',
    '/terms',
    '/subscription-terms',
    '/privacy',
    '/cookies',
  ];

  return routes.map((route) => {
    const isTopic = route.startsWith('/compliance-centre/topics/');
    const isArticle =
      route.startsWith('/compliance-centre/') && route !== '/compliance-centre' && !isTopic;
    const isHome = route === '/';
    const isCommercialFeature = [
      '/vehicle-walkaround-check-app',
      '/vehicle-defect-reporting-software',
      '/fleet-mot-tax-reminders',
      '/small-fleet-management-software-uk',
      '/daily-van-check-app-uk',
      '/fleet-compliance-software-uk',
      '/features/delivery',
    ].includes(route);
    return {
      // Match next.config trailingSlash: true — Google should see final URLs, not 308 hops.
      url: absolutePageUrl(route),
      lastModified:
        articleLastModified[route] ??
        pageLastModified[route] ??
        new Date('2026-07-06'),
      changeFrequency: isHome ? 'weekly' : isArticle ? 'monthly' : 'monthly',
      priority:
        isHome
          ? 1
          : isArticle
            ? 0.85
            : isTopic
              ? 0.8
            : route === '/pricing' || route === '/features' || isCommercialFeature
              ? 0.9
              : 0.7,
    };
  });
}
