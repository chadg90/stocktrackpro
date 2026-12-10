import type { Metadata } from 'next';
import CommercialFeaturePage from '@/components/CommercialFeaturePage';
import { getCommercialFeatureFaqs } from '@/content/commercialFeatureFaqs';
import { absolutePageUrl, canonicalPath } from '@/lib/site';

export const dynamic = 'force-static';
export const revalidate = 3600;

const path = '/small-fleet-management-software-uk';
const title = 'Small Fleet Management Software for UK Businesses';
const description =
  'Manage daily vehicle checks, defects, MOT and tax for a small UK fleet. From £8 per vehicle monthly, with unlimited users and a 14-day free trial.';
const documentTitle = 'Small Fleet Management Software UK';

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

export default function SmallFleetManagementSoftwareUkPage() {
  return (
    <CommercialFeaturePage
      path={path}
      eyebrow="For sole traders and growing teams"
      title={title}
      description={description}
      intro="Fleet Track PRO gives small operators one practical place for daily checks, defect follow-up, vehicle records, MOT and tax visibility—without enterprise complexity or a per-user charge."
      benefits={[
        {
          title: 'Start with two vehicles',
          description:
            'The service is designed to work for genuinely small fleets, with a two-vehicle minimum and a clear per-vehicle price.',
        },
        {
          title: 'Unlimited team members',
          description:
            'Invite the drivers, managers and fitters who need access without paying another licence fee for every person.',
        },
        {
          title: 'One compliance trail',
          description:
            'Keep checks, required photos, defects, repair activity and vehicle renewal information together instead of across paper and group chats.',
        },
      ]}
      workflowTitle="How to move a small fleet off paper"
      workflow={[
        'Create the company account and add each vehicle by registration.',
        'Invite drivers and managers, then assign the vehicles they use.',
        'Drivers complete the structured check and required photos before use.',
        'Managers review defects, follow repair work and monitor MOT and tax from the web dashboard.',
      ]}
      evidenceTitle="Simple pricing for a small fleet"
      evidence="Fleet Track PRO costs £8 per vehicle per month or £84 per vehicle annually, with a minimum of two vehicles, unlimited team members and a 14-day free trial with no card required."
      related={[
        { href: '/pricing/', label: 'Fleet management software pricing' },
        { href: '/vehicle-walkaround-check-app/', label: 'Vehicle walkaround check app' },
        { href: '/vehicle-defect-reporting-software/', label: 'Vehicle defect reporting' },
        { href: '/customers/newstreet/', label: '35-vehicle customer story' },
      ]}
      faqs={getCommercialFeatureFaqs()}
    />
  );
}
