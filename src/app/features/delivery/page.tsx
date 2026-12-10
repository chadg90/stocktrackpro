import Link from 'next/link';
import type { Metadata } from 'next';
import { absolutePageUrl, canonicalPath } from '@/lib/site';
import { DELIVERY_PRICE_GBP_MONTHLY } from '@/lib/deliveryModule';

export const metadata: Metadata = {
  title: 'Road Movement Orders',
  description:
    'Optional Fleet Track PRO Road Movement Orders add-on: manager-created orders, staged driver collection and handover, £15 per vehicle per month on top of fleet checks.',
  alternates: { canonical: canonicalPath('/features/delivery') },
  openGraph: {
    title: 'Road Movement Orders | Fleet Track PRO',
    description:
      'Separate from daily vehicle checks. £15 per vehicle per month; quantity matches your fleet slots.',
    url: absolutePageUrl('/features/delivery'),
  },
};

export default function DeliveryFeaturePage() {
  return (
    <main className="min-h-screen bg-[var(--mkt-bg)] text-[var(--mkt-ink)]">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:py-24">
        <p className="text-sm font-semibold text-[var(--brand-blue)] mb-3">Optional add-on</p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
          Road Movement Orders
        </h1>
        <p className="text-lg text-[var(--mkt-muted)] leading-relaxed mb-8">
          Create road movement orders in the office, assign a response driver, and run a clear staged
          flow on the phone — collection, photos, confirmation checks, then handover. Built as a
          separate product from daily vehicle checks so other customers are unaffected until you turn
          Road Movement Orders on.
        </p>

        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold">How billing works</h2>
          <p className="text-[var(--mkt-muted)] leading-relaxed">
            Road Movement Orders are{' '}
            <strong>£{DELIVERY_PRICE_GBP_MONTHLY} per vehicle per month</strong>, on top of your £8
            fleet check price. The quantity always matches your subscribed vehicle slots.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-[var(--mkt-muted)]">
            <li>
              Example: 3 vehicles for checks = £24/month. Add Road Movement Orders = +£45 →{' '}
              <strong>£69/month</strong>.
            </li>
            <li>
              Add another vehicle while Road Movement Orders is on → both lines increase (£8 + £15).
            </li>
            <li>Cancel Road Movement Orders → you stay on £8 × vehicles only.</li>
          </ul>
          <p className="text-[var(--mkt-muted)] leading-relaxed">
            Trials for Road Movement Orders are granted by Fleet Track PRO (separate from the 14-day
            fleet signup trial). See our{' '}
            <Link href="/subscription-terms/" className="text-[var(--brand-blue)] underline">
              Subscription Terms
            </Link>
            .
          </p>
        </section>

        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold">What managers and drivers do</h2>
          <ul className="list-disc pl-5 space-y-2 text-[var(--mkt-muted)]">
            <li>
              <strong>Managers</strong> raise orders on the website or app: job number, driver,
              collection and delivery locations, and required arrival time.
            </li>
            <li>
              <strong>Drivers</strong> accept the staged flow: navigate to collection (Waze / Google /
              Apple Maps), arrive, complete collection with photo evidence, confirm required checks,
              then unlock navigate to delivery and complete handover.
            </li>
            <li>
              Optional <strong>Job stood down</strong> if the team is waiting and the order is cancelled
              mid-flow.
            </li>
          </ul>
        </section>

        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold">Built for specialist transport teams</h2>
          <p className="text-[var(--mkt-muted)] leading-relaxed">
            Road Movement Orders keeps the operational record with the order — timestamps, photos,
            navigation steps and confirmation checks — without exposing sensitive cargo details on
            public marketing pages. The same engine can support company-specific workflows later
            without changing vehicle checks.
          </p>
        </section>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/pricing/"
            className="inline-flex items-center rounded-lg bg-[var(--brand-blue)] px-5 py-3 text-white font-semibold"
          >
            View pricing
          </Link>
          <Link
            href="/subscription-terms/"
            className="inline-flex items-center rounded-lg border border-[var(--mkt-border)] px-5 py-3 font-semibold"
          >
            Subscription Terms
          </Link>
        </div>
      </div>
    </main>
  );
}
