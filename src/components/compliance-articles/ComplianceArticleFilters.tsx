'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import {
  COMPLIANCE_TOPICS,
  complianceTopicForArticle,
  type ComplianceTopicSlug,
} from '@/lib/complianceTopics';

export type HubArticle = {
  slug: string;
  title: string;
  metaDescription: string;
  datePublished: string;
};

export default function ComplianceArticleFilters({
  articles,
  activeTopicSlug,
}: {
  articles: HubArticle[];
  activeTopicSlug?: ComplianceTopicSlug;
}) {
  const visible = activeTopicSlug
    ? articles.filter(
        (article) => complianceTopicForArticle(article.slug, article.title).slug === activeTopicSlug
      )
    : articles;
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 border-b border-[var(--mkt-border)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter compliance articles by topic">
          <Link
            href="/compliance-centre/"
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              !activeTopicSlug
                ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                : 'border-[var(--mkt-border)] bg-white text-[var(--mkt-ink)] hover:border-blue-300 hover:bg-blue-50'
            }`}
          >
            All
          </Link>
          {COMPLIANCE_TOPICS.map((topic) => (
            <Link
              key={topic.slug}
              href={`/compliance-centre/topics/${topic.slug}/`}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTopicSlug === topic.slug
                  ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                  : 'border-[var(--mkt-border)] bg-white text-[var(--mkt-ink)] hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              {topic.label}
            </Link>
          ))}
        </div>
        <p className="shrink-0 text-sm text-[var(--mkt-muted)]">
          {visible.length} {visible.length === 1 ? 'guide' : 'guides'}
        </p>
      </div>
      <ul className="grid gap-5 md:grid-cols-2">
        {visible.length === 0 ? (
          <li className="text-[var(--mkt-muted)] text-sm md:col-span-2">No articles in this topic yet.</li>
        ) : (
          visible.map((article) => {
            const articleTopic = complianceTopicForArticle(article.slug, article.title);
            const publishedDate = new Date(article.datePublished);
            const formattedDate = Number.isNaN(publishedDate.getTime())
              ? null
              : dateFormatter.format(publishedDate);

            return (
              <li key={article.slug} className="h-full">
                <Link
                  href={`/compliance-centre/${article.slug}/`}
                  className="compliance-card-link group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--mkt-border)] bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg sm:p-6"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {articleTopic.label}
                    </span>
                    {formattedDate && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--mkt-muted)]">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {formattedDate}
                      </span>
                    )}
                  </div>
                  <h2 className="mb-3 text-lg font-semibold leading-snug text-[var(--mkt-ink)] transition-colors group-hover:text-[var(--brand-blue)] sm:text-xl">
                    {article.title}
                  </h2>
                  <p className="mb-5 line-clamp-2 text-sm leading-relaxed text-[var(--mkt-muted)]">
                    {article.metaDescription}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-blue)]">
                    Read guide
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </>
  );
}
