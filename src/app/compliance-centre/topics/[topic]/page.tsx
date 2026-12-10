import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Navbar from '@/app/components/Navbar';
import ComplianceArticleFilters from '@/components/compliance-articles/ComplianceArticleFilters';
import MarketingWebPageJsonLd from '@/components/seo/MarketingWebPageJsonLd';
import { getAllPublishedComplianceArticles } from '@/lib/compliance-articles/server';
import {
  COMPLIANCE_TOPICS,
  complianceTopicForArticle,
  getComplianceTopic,
} from '@/lib/complianceTopics';
import { absolutePageUrl, canonicalPath } from '@/lib/site';

type Props = { params: Promise<{ topic: string }> };

export const dynamic = 'force-static';
export const revalidate = 3600;

export function generateStaticParams() {
  return COMPLIANCE_TOPICS.map((topic) => ({ topic: topic.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic: topicSlug } = await params;
  const topic = getComplianceTopic(topicSlug);
  if (!topic) return {};
  const path = `/compliance-centre/topics/${topic.slug}`;
  const documentTitle = `${topic.label} UK Fleet Guides`;

  return {
    title: { absolute: `${documentTitle} | Fleet Track PRO` },
    description: topic.description,
    alternates: { canonical: canonicalPath(path) },
    openGraph: {
      title: `${documentTitle} | Fleet Track PRO`,
      description: topic.description,
      url: absolutePageUrl(path),
      type: 'website',
      locale: 'en_GB',
      siteName: 'Fleet Track PRO',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: topic.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${documentTitle} | Fleet Track PRO`,
      description: topic.description,
      images: ['/og-image.jpg'],
    },
  };
}

export default async function ComplianceTopicPage({ params }: Props) {
  const { topic: topicSlug } = await params;
  const topic = getComplianceTopic(topicSlug);
  if (!topic) notFound();

  const path = `/compliance-centre/topics/${topic.slug}`;
  const articles = (await getAllPublishedComplianceArticles()).filter(
    (article) => complianceTopicForArticle(article.slug, article.title).slug === topic.slug
  );
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absolutePageUrl('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Compliance Centre',
        item: absolutePageUrl('/compliance-centre'),
      },
      { '@type': 'ListItem', position: 3, name: topic.label, item: absolutePageUrl(path) },
    ],
  };
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: articles.map((article, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: article.title,
      url: absolutePageUrl(`/compliance-centre/${article.slug}`),
    })),
  };

  return (
    <div className="marketing-shell">
      <MarketingWebPageJsonLd path={path} title={topic.title} description={topic.description} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <Navbar />
      <main>
        <section className="relative overflow-hidden pt-28 sm:pt-36 pb-12 sm:pb-16 mkt-atmosphere">
          <div className="mkt-container max-w-4xl">
            <p className="mkt-eyebrow mb-4">Compliance Centre · {topic.label}</p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--mkt-ink)] mb-5 leading-tight">
              {topic.title}
            </h1>
            <p className="text-[var(--mkt-muted)] text-lg leading-relaxed">{topic.description}</p>
          </div>
        </section>

        <section className="mkt-section bg-white border-t border-[var(--mkt-border)]">
          <div className="mkt-container max-w-6xl">
            <ComplianceArticleFilters articles={articles} activeTopicSlug={topic.slug} />
          </div>
        </section>
      </main>
    </div>
  );
}
