import type { Metadata } from 'next';
import CommercialFeaturePage from '@/components/CommercialFeaturePage';
import { getCommercialFeatureFaqs } from '@/content/commercialFeatureFaqs';
import { absolutePageUrl, canonicalPath } from '@/lib/site';
import { PLATFORM_AVAILABILITY } from '@/lib/brand';

export const dynamic = 'force-static';
export const revalidate = 3600;

const path = '/daily-van-check-app-uk';
const title = 'Daily Van Check App for UK Fleets';
const description =
  'Run daily van checks with a structured checklist, six required photos, named drivers, timestamps and immediate defect reporting. Start a free trial.';
const documentTitle = 'Daily Van Check App UK';

export const metadata: Metadata = {
  title: { absolute: `${documentTitle} | Fleet Track PRO` },
  description,
  alternates: { canonical: canonicalPath(path) },
  openGraph: {
    title: `${documentTitle} | Fleet Track PRO`,
    description,
    url: absolutePageUrl(path),
    type: 'website',
    locale: 'en_GB',
    siteName: 'Fleet Track PRO',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${documentTitle} | Fleet Track PRO`,
    description,
    images: ['/og-image.jpg'],
  },
};

export default function DailyVanCheckAppUkPage() {
  return (
    <CommercialFeaturePage
      path={path}
      eyebrow="Replace paper van check sheets"
      title={title}
      description={description}
      intro={`Drivers use Fleet Track PRO on ${PLATFORM_AVAILABILITY} to complete the same structured check before using a van, supply the required photos and report defects directly to managers.`}
      benefits={[
        {
          title: 'Six required photos',
          description:
            'Each check captures the front, rear, both sides, interior and odometer so the submission contains consistent visual evidence.',
        },
        {
          title: 'Named and timestamped',
          description:
            'The completed check records the user, vehicle and submission time, making the history easier for managers to retrieve.',
        },
        {
          title: 'Defects in the same workflow',
          description:
            'Drivers describe a problem during the check and managers can follow the resulting defect through repair and recorded close-out.',
        },
      ]}
      workflowTitle="A repeatable daily van check"
      workflow={[
        'The driver opens the assigned van in the mobile app before use.',
        'They follow the checklist and supply the six required vehicle and odometer photos.',
        'Any concern is recorded as a defect with its description and severity.',
        'The manager reviews the check, receives defect information and follows outstanding work from the dashboard.',
      ]}
      evidenceTitle="Keep checks and defect records together"
      evidence="Completed checks remain linked to the van alongside their photos, mileage, named user and any resulting defect activity. This creates a clearer record than collecting separate paper sheets from multiple drivers."
      related={[
        {
          href: '/compliance-centre/are-daily-van-checks-mandatory-uk-2026/',
          label: 'Are daily van checks mandatory?',
        },
        { href: '/vehicle-walkaround-check-app/', label: 'Vehicle walkaround check app' },
        { href: '/vehicle-defect-reporting-software/', label: 'Defect reporting and close-out' },
        { href: '/pricing/', label: 'Fleet Track PRO pricing' },
      ]}
      faqs={getCommercialFeatureFaqs()}
    />
  );
}
