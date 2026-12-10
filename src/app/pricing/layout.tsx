import type { Metadata } from 'next';
import MarketingWebPageJsonLd from '@/components/seo/MarketingWebPageJsonLd';
import { absolutePageUrl, canonicalPath } from '@/lib/site';

export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'UK Fleet Management Software Pricing',
  description:
    'Fleet software from £8 per vehicle monthly or £84 annually. Optional Road Movement Orders at £15 per vehicle monthly. Minimum 2 vehicles, unlimited users, 14-day free trial.',
  alternates: { canonical: canonicalPath('/pricing') },
  openGraph: {
    title: 'UK Fleet Management Software Pricing | Fleet Track PRO',
    description:
      'Fleet from £8 per vehicle monthly. Optional Road Movement Orders add-on at £15 per vehicle monthly.',
    url: absolutePageUrl('/pricing'),
    siteName: 'Fleet Track PRO',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Fleet Track PRO pricing' }],
    locale: 'en_GB',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UK Fleet Management Software Pricing | Fleet Track PRO',
    description:
      '£8 per vehicle monthly for fleet, optional Road Movement Orders at £15, and a 14-day free trial.',
    images: ['/og-image.jpg'],
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <MarketingWebPageJsonLd
        path="/pricing"
        title="UK Fleet Management Software Pricing"
        description="Fleet software from £8 per vehicle monthly, optional Road Movement Orders at £15, unlimited users and a 14-day free trial."
      />
      {children}
    </>
  );
}
