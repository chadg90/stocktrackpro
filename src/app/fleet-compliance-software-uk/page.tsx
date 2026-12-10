import type { Metadata } from 'next';
import CommercialFeaturePage from '@/components/CommercialFeaturePage';
import { getCommercialFeatureFaqs } from '@/content/commercialFeatureFaqs';
import { absolutePageUrl, canonicalPath } from '@/lib/site';

export const dynamic = 'force-static';
export const revalidate = 3600;

const path = '/fleet-compliance-software-uk';
const title = 'Fleet Compliance Software for UK Vehicle Operators';
const description =
  'Bring vehicle checks, defect close-out, required photos, MOT and tax visibility into one UK fleet compliance platform. Start a 14-day free trial.';
const documentTitle = 'Fleet Compliance Software UK';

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

export default function FleetComplianceSoftwareUkPage() {
  return (
    <CommercialFeaturePage
      path={path}
      eyebrow="Checks, defects and renewals"
      title={title}
      description={description}
      intro="Fleet Track PRO helps UK operators replace disconnected paper sheets, messages and spreadsheets with a practical record of daily checks, reported defects, repair activity, mileage, MOT and tax status."
      benefits={[
        {
          title: 'Evidence from the first check',
          description:
            'Structured inspections record the vehicle, named user, timestamp, mileage and required photos in one searchable history.',
        },
        {
          title: 'Defects through to close-out',
          description:
            'Outstanding problems remain visible while managers and fitters record progress through scheduled, waiting and completed states.',
        },
        {
          title: 'Vehicle status in one view',
          description:
            'Managers can review inspection history, open defects, mileage and DVLA-backed MOT and tax information without maintaining separate trackers.',
        },
      ]}
      workflowTitle="Build a clearer fleet compliance record"
      workflow={[
        'Add the fleet, invite the team and assign the vehicles each person uses.',
        'Drivers complete structured daily checks with mileage and required photos.',
        'Managers act on reported defects and record the repair workflow through to resolution.',
        'Use the dashboard and reports to retrieve inspection, defect and vehicle evidence when it is needed.',
      ]}
      evidenceTitle="Designed around an audit trail"
      evidence="The system keeps completed inspections, photos, mileage, defect status changes and recorded close-out activity tied to the relevant vehicle. It supports the operator’s process but does not replace the operator’s legal responsibilities or professional advice."
      related={[
        { href: '/features/', label: 'All fleet management features' },
        { href: '/vehicle-walkaround-check-app/', label: 'Walkaround checks' },
        { href: '/vehicle-defect-reporting-software/', label: 'Defect close-out' },
        { href: '/fleet-mot-tax-reminders/', label: 'MOT and tax monitoring' },
      ]}
      faqs={getCommercialFeatureFaqs()}
    />
  );
}
