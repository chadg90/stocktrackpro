import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import { absolutePageUrl, canonicalPath } from '@/lib/site';
import { LEGAL_OG_IMAGES, LEGAL_TWITTER_IMAGES } from '@/lib/seo/legalOgImage';

export const dynamic = 'force-static';
export const revalidate = 3600;

/** Update only when the terms text changes. */
const LAST_UPDATED = '14 December 2026';

export const metadata: Metadata = {
  title: 'Subscription Terms',
  description:
    'Subscription terms for Fleet Track PRO UK fleet software — 14-day trial, monthly and annual billing, cancellation, and renewal.',
  alternates: { canonical: canonicalPath('/subscription-terms') },
  openGraph: {
    title: 'Subscription Terms | Fleet Track PRO',
    description: 'Billing, trials, and cancellation terms for Fleet Track PRO subscriptions.',
    url: absolutePageUrl('/subscription-terms'),
    siteName: 'Fleet Track PRO',
    locale: 'en_GB',
    type: 'website',
    images: [...LEGAL_OG_IMAGES],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Subscription Terms | Fleet Track PRO',
    images: [...LEGAL_TWITTER_IMAGES],
  },
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-6">
      <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 mb-4">{title}</h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-3 text-slate-600">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SubscriptionTermsPage() {
  return (
    <div className="marketing-shell">
      <Navbar />

      <div className="container mx-auto px-4 pt-32 pb-20">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Subscription <span className="text-[var(--brand-blue)]">Terms</span>
          </h1>
          <p className="text-slate-500 mb-8">Last updated: {LAST_UPDATED}</p>

          <Section title="Introduction">
            <p className="text-slate-600 leading-relaxed mb-4">
              These Subscription Terms apply to all Fleet Track PRO subscriptions purchased through our website
              checkout. The Fleet Track PRO mobile app is a companion app used by your team to log inspections,
              update defects, and complete fleet workflows. Subscriptions are not sold or renewed through the app
              itself.
            </p>
            <p className="text-slate-600 leading-relaxed mb-4">
              These Subscription Terms should be read alongside our{' '}
              <Link href="/terms/" className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-2">
                Terms and Conditions
              </Link>{' '}
              and{' '}
              <Link href="/privacy/" className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-2">
                Privacy Policy
              </Link>
              . If there is a conflict on billing, renewal, trial, or cancellation, these Subscription Terms
              take priority for those topics.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Fleet Track PRO is a software service sold for <strong className="text-slate-800">business use</strong>.
              It is not intended for consumers. The Consumer Contracts (Information, Cancellation and Additional
              Charges) Regulations 2013 and other consumer-only cooling-off rights do not apply to business
              subscriptions. By purchasing, you confirm you are buying as a business (or on behalf of a business)
              and have authority to bind that organisation.
            </p>
          </Section>

          <Section title="1. Plan model">
            <BulletList
              items={[
                'Pricing is per subscribed vehicle. Core fleet features are included on every fleet plan.',
                <>
                  Monthly billing: <strong className="text-slate-800">£8 per vehicle per month</strong>.
                </>,
                <>
                  Annual billing:{' '}
                  <strong className="text-slate-800">£84 per vehicle per year</strong> (12.5% less
                  than monthly, paid in advance). This saving applies to the fleet plan only.
                </>,
                'Minimum subscription quantity is 2 vehicles.',
                'Displayed pricing is in GBP as shown on the Pricing page. Fleet Track PRO is not VAT registered, so VAT is not charged on subscriptions.',
                'Your subscribed vehicle count controls how many non-retired vehicles your company can manage at any one time. Retired vehicles are kept for history and do not count toward your limit.',
                'Published website prices may change for new customers. Existing customers are handled as set out in Sections 8 and 9.',
              ]}
            />
          </Section>

          <Section title="2. Free trial">
            <BulletList
              items={[
                <>
                  New companies receive a <strong className="text-slate-800">14-day free trial</strong> of available
                  fleet product features. No payment card is required to start the trial.
                </>,
                'The trial ends automatically after 14 days. To continue, a manager must set up a paid subscription from the website or dashboard.',
                'If no subscription is set up by the end of the trial, we may contact you, restrict access to paid features, or suspend access.',
                'The trial is for evaluation only. We may refuse, shorten, or end a trial if we reasonably believe it is being misused, used for production beyond evaluation, or the company has already trialled the service.',
                'One trial per company, unless we agree otherwise in writing.',
              ]}
            />
          </Section>

          <Section title="3. Billing cycle and renewal">
            <BulletList
              items={[
                'Subscriptions renew automatically at the end of each billing period (monthly or yearly) unless cancelled before renewal.',
                'Subscriptions are billed by Stripe using the payment method you provide at checkout. You are responsible for keeping payment details current and accurate.',
                'By starting a paid subscription, you authorise recurring charges for the selected plan and quantity until cancelled in accordance with these terms.',
                'Managers can open the Stripe billing portal from the dashboard. Changes to billing cycle or subscribed quantity may need to be completed in the portal or via support, and usually take effect from the next billing cycle.',
                'Invoices and receipts are provided through Stripe. You are responsible for your own accounting and tax reporting.',
              ]}
            />
          </Section>

          <Section title="4. Quantity changes">
            <BulletList
              items={[
                'You can request an increase or decrease to subscribed vehicle quantity through the billing portal or by contacting support.',
                'Quantity changes take effect at your next billing cycle. Your current paid period is not re-prorated, and no partial-period credit is given for mid-cycle reductions.',
                'Feature limits (vehicles you can manage) are tied to the active subscribed quantity. If you reduce quantity below what you have registered, you may need to remove or deactivate excess items before the new limit applies.',
                'We may refuse or delay a quantity reduction that would leave unpaid or disputed balances outstanding.',
                'If the optional Road Movement Orders add-on is active on your account, changing subscribed vehicle quantity also changes the Road Movement Orders line quantity so both match (see Section 4A).',
              ]}
            />
          </Section>

          <Section title="4A. Optional Road Movement Orders add-on">
            <BulletList
              items={[
                <>
                  Road Movement Orders is an <strong className="text-slate-800">optional add-on</strong>, billed
                  separately from the core fleet (vehicle check) plan. It is not included in the £8 per vehicle fleet
                  price.
                </>,
                <>
                  Road Movement Orders is charged at{' '}
                  <strong className="text-slate-800">£15 per vehicle per month</strong> while the add-on is active. The
                  quantity equals your subscribed vehicle slots (the same N as fleet). The 12.5% annual fleet
                  saving does not reduce this charge. If the fleet plan is paid yearly, Road Movement Orders is still
                  billed monthly.
                </>,
                <>
                  Example: 3 fleet slots = £24/month for checks. Adding Road Movement Orders adds £45 (3 × £15), for a
                  combined <strong className="text-slate-800">£69/month</strong>. Cancelling Road Movement Orders
                  returns you to fleet-only pricing (£8 × slots).
                </>,
                'Managers add or remove Road Movement Orders from the Subscription page. Adding attaches the £15 line to the existing fleet subscription (same vehicle quantity, charged from the next invoice). Removing turns the add-on off and leaves the fleet subscription in place.',
                'While Road Movement Orders is active, adding or removing a subscribed vehicle slot updates both the fleet line and the Road Movement Orders line.',
                'During the 14-day fleet trial, a manager can turn Road Movement Orders on from the Subscription page. That trial ends on the same date as the fleet trial and is not charged. After the fleet plan is paid, adding Road Movement Orders adds the £15 line. Fleet Track PRO may also grant or end an add-on trial.',
                'Cancelling or ending Road Movement Orders does not cancel your fleet subscription. Order history for your company may remain readable while retained; creating new orders requires an active or trial Road Movement Orders module.',
                'Road Movement Order records (including photos and event/location stamps) are retained for 24 months from creation, then permanently deleted from our systems (subject to legal holds). Longer retention is not provided by default.',
                'Fleet Track PRO provides software tools only. You remain responsible for operational and regulatory processes for your transport work. We do not provide professional advice or certification.',
              ]}
            />
          </Section>

          <Section title="5. Cancellation and refunds">
            <BulletList
              items={[
                <>
                  <strong className="text-slate-800">Monthly plans:</strong> cancel at any time from the billing
                  portal. Cancellation takes effect at the end of the current paid month. You keep access until
                  that date. There is no long-term contract for monthly plans.
                </>,
                <>
                  <strong className="text-slate-800">Annual plans:</strong> these are a 12-month term paid upfront
                  at a discount. You may cancel renewal at any time so you are not charged again, but unused months
                  within the paid year are not refunded.
                </>,
                'Fees already paid are non-refundable except where required by law or where we have materially failed to provide the contracted service and have not remedied that failure within a reasonable time after written notice.',
                'Chargebacks or payment disputes raised without first contacting us may result in suspension of access while we investigate. We will work with Stripe and you to resolve genuine billing errors.',
              ]}
            />
          </Section>

          <Section title="6. Failed payments and suspension">
            <BulletList
              items={[
                <>
                  If a renewal payment fails, we will retry for a reasonable period through Stripe. During this time
                  the subscription may show as <em>past due</em>.
                </>,
                'If payment is not resolved, we may suspend access to the service. Suspended companies will not lose their data during a suspension period, but may be unable to add new inspections, defects, or team members.',
                'We will notify the account email on file before a subscription is suspended or terminated for non-payment.',
                'We may terminate a subscription for repeated non-payment, fraud, abuse, or material breach of these Subscription Terms or our Terms and Conditions.',
              ]}
            />
          </Section>

          <Section title="7. Data retention after cancellation">
            <BulletList
              items={[
                'Road Movement Order records and photos are retained for 24 months from order creation, then deleted automatically, whether or not the Road Movement Orders add-on is still active (see Section 4A).',
                'After cancellation, your company data (vehicles, inspections, defects, and team profiles) remains in our systems for a reasonable period so you can reactivate and recover data if needed.',
                <>
                  If your subscription has ended and has not been reactivated, you can request permanent deletion by
                  emailing{' '}
                  <a
                    href="mailto:help@fleettrackpro.co.uk"
                    className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-2"
                  >
                    help@fleettrackpro.co.uk
                  </a>
                  .
                </>,
                <>
                  Backups and log files are retained on a rolling schedule in line with our{' '}
                  <Link
                    href="/privacy/"
                    className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-2"
                  >
                    Privacy Policy
                  </Link>
                  .
                </>,
                'Export of your data before cancellation is your responsibility. We are not obliged to provide custom data extracts after deletion has been completed.',
              ]}
            />
          </Section>

          <Section title="8. Nature of the service">
            <BulletList
              items={[
                'Fleet Track PRO is a software tool to help you record inspections, defects, renewals, and related fleet workflows. It does not replace professional advice, and it does not guarantee DVSA, MOT, or any other regulatory outcome.',
                'You remain solely responsible for the roadworthiness of your vehicles, compliance with applicable law, and the accuracy of information your users submit.',
                'We do not warrant uninterrupted availability. Planned maintenance, third-party outages (including Stripe, hosting, or push notification providers), or force majeure events may affect access. Such events do not automatically entitle you to a refund for the affected period.',
              ]}
            />
          </Section>

          <Section title="9. Existing and grandfathered customers">
            <p className="text-slate-600 leading-relaxed">
              Some early customers have agreed pricing or contract terms that differ from the rates published on
              our website. Those agreed terms continue to apply until varied in writing. If pricing changes are
              introduced, we may honour existing pricing for current customers at our discretion.
            </p>
          </Section>

          <Section title="10. Changes to pricing or terms">
            <p className="text-slate-600 leading-relaxed mb-4">
              We may update pricing or these Subscription Terms from time to time. Material changes will be
              communicated in advance by email or a notice in the dashboard. Continued use of a paid subscription
              after the effective date of a change constitutes acceptance of the updated terms, except where
              applicable law requires a different process.
            </p>
            <p className="text-slate-600 leading-relaxed">
              If you do not agree to a material change, you may cancel your subscription before the change takes
              effect, subject to the cancellation and refund rules in Section 5.
            </p>
          </Section>

          <Section title="11. Governing law">
            <p className="text-slate-600 leading-relaxed">
              These Subscription Terms are governed by the laws of England and Wales. The courts of England and
              Wales have exclusive jurisdiction over disputes arising from them, without prejudice to any
              mandatory rights you may have under applicable law.
            </p>
          </Section>

          <Section title="12. Contact">
            <p className="text-slate-600 leading-relaxed">
              Questions about billing or these Subscription Terms can be sent to{' '}
              <a
                href="mailto:help@fleettrackpro.co.uk"
                className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-2"
              >
                help@fleettrackpro.co.uk
              </a>
              .
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
