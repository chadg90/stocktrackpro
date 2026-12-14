'use client';

import React, { useState, type ReactNode } from 'react';
import Navbar from '@/app/components/Navbar';
import Link from 'next/link';
import { DELIVERY_PRICE_GBP_MONTHLY } from '@/lib/deliveryModule';

const PRICE_PER_VEHICLE_MONTHLY = 8;
const PRICE_PER_VEHICLE_YEARLY = 84; // = £7/vehicle/month effective, save ~12.5%
const RMO_PRICE_PER_VEHICLE_MONTHLY = DELIVERY_PRICE_GBP_MONTHLY;
const MIN_VEHICLES = 2;
const MAX_VEHICLES = 100;

type BillingCycle = 'monthly' | 'yearly';

const INCLUDED = [
  'Unlimited vehicle inspections',
  'Full defect close-out',
  'MOT and tax alerts, 7 days ahead',
  'Manager web dashboard',
  'iPhone app, Android by invite',
  'Unlimited users',
  'UK support and onboarding',
  'No setup fee',
];

const EXAMPLE_FLEETS = [2, 5, 10, 25];

const RMO_STEPS = [
  {
    title: 'Manager creates the order',
    body: 'Set up the movement for your driver.',
  },
  {
    title: 'Driver collects',
    body: 'Records the collection, with map links to get there.',
  },
  {
    title: 'Driver hands over',
    body: 'Completes the handover with photos and times.',
  },
];

function gbp(amount: number) {
  return `£${amount.toLocaleString('en-GB')}`;
}

export default function PricingPageClient({ trialCta }: { trialCta: ReactNode }) {
  const [vehicleCount, setVehicleCount] = useState(MIN_VEHICLES);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [includeRmo, setIncludeRmo] = useState(false);

  const fleetMonthly = vehicleCount * PRICE_PER_VEHICLE_MONTHLY;
  const fleetYearly = vehicleCount * PRICE_PER_VEHICLE_YEARLY;
  const rmoMonthly = vehicleCount * RMO_PRICE_PER_VEHICLE_MONTHLY;
  const fleetTotal = billingCycle === 'yearly' ? fleetYearly : fleetMonthly;
  const cycleLabel = billingCycle === 'yearly' ? '/year' : '/month';
  const shownTotal = billingCycle === 'monthly' && includeRmo ? fleetMonthly + rmoMonthly : fleetTotal;
  const sliderPct = ((vehicleCount - MIN_VEHICLES) / (MAX_VEHICLES - MIN_VEHICLES)) * 100;

  const trialButtonClass =
    'block w-full py-4 px-6 rounded-xl bg-[var(--mkt-ink)] hover:bg-slate-800 text-white font-semibold text-base text-center transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2';

  return (
    <div className="marketing-shell bg-slate-100">
      <Navbar />

      <header className="bg-[var(--mkt-ink)] text-white pt-28 sm:pt-32 pb-24 sm:pb-28">
        <div className="mkt-container px-4">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
            {gbp(PRICE_PER_VEHICLE_MONTHLY)} per vehicle, per month
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-300">
            Walkaround checks, defects and MOT reminders. Unlimited users, {MIN_VEHICLES} vehicle minimum.
          </p>
        </div>
      </header>

      <div className="mkt-container px-4 -mt-16 sm:-mt-20 pb-16">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_rgba(10,22,40,0.08)]">
          <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]">
            <div className="p-6 sm:p-8">
              <div
                role="tablist"
                aria-label="Billing cycle"
                className="inline-flex items-center rounded-full bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'monthly'}
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-full ${
                    billingCycle === 'monthly' ? 'bg-[var(--mkt-ink)] text-white' : 'text-slate-600'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'yearly'}
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-full inline-flex items-center gap-2 ${
                    billingCycle === 'yearly' ? 'bg-[var(--mkt-ink)] text-white' : 'text-slate-600'
                  }`}
                >
                  Annual
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      billingCycle === 'yearly' ? 'bg-white text-slate-900' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    save 12.5%
                  </span>
                </button>
              </div>
              <p className="mt-3 max-w-md text-sm text-slate-500">
                The 12.5% saving is for the fleet plan only. Road Movement Orders stays {gbp(RMO_PRICE_PER_VEHICLE_MONTHLY)} per vehicle a month.
              </p>

              <div className="mt-8">
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-900">How many vehicles? {vehicleCount}</span>
                </div>
                <input
                  type="range"
                  min={MIN_VEHICLES}
                  max={MAX_VEHICLES}
                  step={1}
                  value={vehicleCount}
                  onChange={(e) => setVehicleCount(Number(e.target.value))}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer accent-[var(--mkt-ink)]"
                  style={{
                    background: `linear-gradient(to right, var(--mkt-ink) 0%, var(--mkt-ink) ${sliderPct}%, #e2e8f0 ${sliderPct}%, #e2e8f0 100%)`,
                  }}
                  aria-label="Number of vehicles"
                  aria-valuemin={MIN_VEHICLES}
                  aria-valuemax={MAX_VEHICLES}
                  aria-valuenow={vehicleCount}
                />
                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>{MIN_VEHICLES} minimum</span>
                  <span>{MAX_VEHICLES}</span>
                </div>
                {vehicleCount >= MAX_VEHICLES && (
                  <p className="mt-2 text-sm text-slate-600">
                    Need more than {MAX_VEHICLES} vehicles?{' '}
                    <Link href="/contact/" className="underline">
                      Contact us
                    </Link>{' '}
                    for a quote.
                  </p>
                )}
              </div>

              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={includeRmo}
                  onChange={(e) => setIncludeRmo(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300"
                />
                <span>
                  <span className="block font-medium text-slate-900">
                    Add Road Movement Orders, {gbp(RMO_PRICE_PER_VEHICLE_MONTHLY)} per vehicle a month
                  </span>
                  <span className="mt-1 block text-sm text-slate-500">
                    Optional.{' '}
                    <a href="#road-movement-orders" className="underline underline-offset-2">
                      What&apos;s this?
                    </a>
                  </span>
                </span>
              </label>
            </div>

            <div className="border-t border-slate-200 bg-slate-50 p-6 sm:p-8 lg:border-l lg:border-t-0">
              <p className="text-sm font-medium text-slate-500">Your price</p>
              <p className="mt-2 flex items-end gap-1 text-slate-900">
                <span className="text-5xl font-bold tracking-tight">{gbp(shownTotal)}</span>
                <span className="mb-1 text-lg text-slate-500">{cycleLabel}</span>
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {vehicleCount} vehicles &times; {gbp(billingCycle === 'yearly' ? PRICE_PER_VEHICLE_YEARLY : PRICE_PER_VEHICLE_MONTHLY)}
                {billingCycle === 'yearly' ? ' per year' : ''}
              </p>
              {includeRmo && billingCycle === 'monthly' && (
                <p className="mt-1 text-sm text-slate-600">
                  {gbp(fleetMonthly)} fleet + {gbp(rmoMonthly)} Road Movement Orders
                </p>
              )}
              {includeRmo && billingCycle === 'yearly' && (
                <p className="mt-1 text-sm text-slate-600">
                  Plus {gbp(rmoMonthly)}/month for Road Movement Orders. That add-on stays monthly.
                </p>
              )}

              <div className="mt-6">
                {React.isValidElement(trialCta)
                  ? React.cloneElement(trialCta as React.ReactElement<{ className?: string }>, {
                      className: trialButtonClass,
                    })
                  : trialCta}
              </div>
              <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
                No card needed. Cancel any time on monthly.
              </p>
              {includeRmo && (
                <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
                  The trial is still free. Add Road Movement Orders from Subscription and it is free until the fleet trial ends.
                </p>
              )}
              <p className="mt-3 text-center text-xs text-slate-600">
                <Link href="/dashboard/subscription/" className="underline underline-offset-2">
                  Log in to subscribe
                </Link>{' '}
                ({gbp(fleetTotal)}
                {cycleLabel} for {vehicleCount} vehicles). Road Movement Orders is added after you subscribe, from Subscription.
              </p>
            </div>
          </div>
        </div>

        <section className="mt-14">
          <h2 className="text-2xl font-bold text-slate-900">Everything&apos;s included</h2>
          <ul className="mt-6 grid gap-x-8 gap-y-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {INCLUDED.map((item) => (
              <li key={item} className="text-sm text-slate-700">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-300 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Bespoke templates, same price</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Need checks built around your own vehicles? We can create templates for you. Still just{' '}
            {gbp(PRICE_PER_VEHICLE_MONTHLY)} per vehicle a month.{' '}
            <Link href="/contact/" className="underline underline-offset-2">
              Contact us
            </Link>
            .
          </p>
        </section>

        <section id="road-movement-orders" className="mt-8 scroll-mt-28 rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Optional add-on</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">Road Movement Orders</h2>
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {gbp(RMO_PRICE_PER_VEHICLE_MONTHLY)} per vehicle / month
            </p>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600">
            Send a driver a vehicle movement job and see it through from collection to handover, with photos and timestamps as proof.
          </p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {RMO_STEPS.map((step, index) => (
              <li key={step.title}>
                <p className="font-semibold text-slate-900">
                  {index + 1}. {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm leading-relaxed text-slate-600">
            Add or cancel it without changing your fleet plan. Free during your fleet trial.{' '}
            <Link href="/features/delivery/" className="underline underline-offset-2">
              How it works
            </Link>
            {' · '}
            <Link href="/subscription-terms/" className="underline underline-offset-2">
              Add-on terms
            </Link>
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold text-slate-900">What it costs for your fleet</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Annual is the fleet plan paid upfront. The 12.5% saving does not apply to Road Movement Orders.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Fleet size</th>
                  <th className="px-4 py-3 font-medium">Monthly</th>
                  <th className="px-4 py-3 font-medium">Annual (paid upfront)</th>
                  <th className="px-4 py-3 font-medium">Road Movement Orders, per month</th>
                  <th className="px-4 py-3 font-medium">Monthly total with add-on</th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLE_FLEETS.map((count) => {
                  const fleetMonth = count * PRICE_PER_VEHICLE_MONTHLY;
                  const rmoMonth = count * RMO_PRICE_PER_VEHICLE_MONTHLY;
                  return (
                    <tr key={count} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 font-medium text-slate-900">{count} vehicles</td>
                      <td className="px-4 py-3 text-slate-700">{gbp(fleetMonth)}</td>
                      <td className="px-4 py-3 text-slate-700">{gbp(count * PRICE_PER_VEHICLE_YEARLY)}</td>
                      <td className="px-4 py-3 text-slate-700">+{gbp(rmoMonth)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{gbp(fleetMonth + rmoMonth)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold text-slate-900">Billing questions</h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="font-semibold text-slate-900">Do I need a card for the trial?</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                No. 14 days free, and you only pay if you subscribe.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Can I cancel?</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Monthly plans cancel any time. Annual is paid upfront; you can switch off renewal, but unused months are not refunded.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Can I change vehicle numbers?</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Yes, from the billing portal or support. It applies from the next billing cycle. If Road Movement Orders is on, both lines stay matched.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Is there a per-user fee?</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">No. You pay per vehicle only.</p>
            </div>
          </div>
          <p className="mt-6 text-sm">
            <Link href="/subscription-terms/" className="underline underline-offset-2">
              Read the full subscription terms
            </Link>
          </p>
        </section>
      </div>

      <section className="bg-[var(--mkt-ink)] text-white">
        <div className="mkt-container flex flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center">
          <p className="text-lg font-semibold">Try it on your own vehicles for 14 days</p>
          <div className="w-full sm:w-auto sm:min-w-56">
            {React.isValidElement(trialCta)
              ? React.cloneElement(trialCta as React.ReactElement<{ className?: string }>, {
                  className:
                    'block w-full rounded-xl bg-white px-6 py-3 text-center font-semibold text-slate-900 hover:bg-slate-100',
                })
              : trialCta}
          </div>
        </div>
      </section>
    </div>
  );
}
