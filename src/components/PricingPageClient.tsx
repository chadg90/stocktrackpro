'use client';

import React, { useState, type ReactNode } from 'react';
import Navbar from '@/app/components/Navbar';
import { Check, ShieldCheck, Truck, Clock, Route } from 'lucide-react';
import Link from 'next/link';
import TestimonialQuote from '@/components/TestimonialQuote';
import { PRICING_ROI_PARAGRAPH } from '@/content/pricingCopy';
import { getFeaturedTestimonial } from '@/content/testimonials';
import { PLATFORM_ACCESS_PRICING } from '@/lib/brand';
import { DELIVERY_PRICE_GBP_MONTHLY } from '@/lib/deliveryModule';
import AppStoreBadge from '@/components/AppStoreBadge';
import BillingReassuranceStrip from '@/components/BillingReassuranceStrip';

const PRICE_PER_VEHICLE_MONTHLY = 8;
const PRICE_PER_VEHICLE_YEARLY = 84; // = £7/vehicle/month effective, save ~12.5%
const RMO_PRICE_PER_VEHICLE_MONTHLY = DELIVERY_PRICE_GBP_MONTHLY;
const MIN_VEHICLES = 2;
const MAX_VEHICLES = 100;

type BillingCycle = 'monthly' | 'yearly';
const PLAN_FEATURES = [
  'Unlimited Vehicle Inspections',
  'Full Defect Close-out Workflow',
  '7-Day MOT & Tax Smart Alerts',
  'Manager Web Analytics Dashboard',
  PLATFORM_ACCESS_PRICING,
  'No Setup Fees & UK Support',
  'Full Onboarding Support',
];

const RMO_FEATURES = [
  'Manager-created road movement orders',
  'Staged driver collection and handover',
  'Photos, timestamps and map deep links',
  'Quantity matches your fleet vehicle slots',
];

export default function PricingPageClient({ trialCta }: { trialCta: ReactNode }) {
  // No Firebase on marketing pricing — subscribe after login via dashboard.
  const [vehicleCount, setVehicleCount] = useState(MIN_VEHICLES);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [includeRmo, setIncludeRmo] = useState(false);

  const unitPrice = billingCycle === 'yearly' ? PRICE_PER_VEHICLE_YEARLY : PRICE_PER_VEHICLE_MONTHLY;
  const cycleLabel = billingCycle === 'yearly' ? '/year' : '/month';
  const fleetTotal = vehicleCount * unitPrice;
  const rmoMonthly = vehicleCount * RMO_PRICE_PER_VEHICLE_MONTHLY;
  const displayedTotal = includeRmo && billingCycle === 'monthly' ? fleetTotal + rmoMonthly : fleetTotal;
  const monthlyEquivalent =
    billingCycle === 'yearly' ? (vehicleCount * PRICE_PER_VEHICLE_YEARLY) / 12 : fleetTotal;
  const monthlyAtMonthlyRate = vehicleCount * PRICE_PER_VEHICLE_MONTHLY;
  const yearlySavings = Math.max(0, monthlyAtMonthlyRate * 12 - vehicleCount * PRICE_PER_VEHICLE_YEARLY);

  const features = PLAN_FEATURES;
  const featuredTestimonial = getFeaturedTestimonial();

  return (
    <div className="marketing-shell">
      <Navbar />

      <div className="mkt-container pt-20 sm:pt-32 pb-12 sm:pb-20">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 px-2">
          <p className="mkt-eyebrow mb-4">Pricing</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[var(--mkt-ink)] mb-5 leading-tight">
            Simple fleet software pricing
          </h1>
          <p className="text-lg sm:text-xl text-[var(--mkt-muted)] leading-relaxed">
            £8 per vehicle per month for fleet checks. Optional Road Movement Orders add-on at £
            {RMO_PRICE_PER_VEHICLE_MONTHLY} per vehicle per month. Minimum 2 vehicles. Annual fleet
            billing is £84 per vehicle per year, paid upfront.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[var(--mkt-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden />
              Monthly: no long-term contract
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden />
              Fleet-focused workflow
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden />
              14-day free trial
            </span>
          </div>

          <p className="text-sm text-[var(--mkt-muted)] mt-3">
            Already subscribed? Managers can open the billing portal from the dashboard subscription page.
          </p>
        </div>

        <div className="max-w-6xl mx-auto">
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed text-center max-w-2xl mx-auto mb-10 px-2">
            {PRICING_ROI_PARAGRAPH}
          </p>

          {featuredTestimonial && (
            <div className="max-w-2xl mx-auto mb-10">
              <TestimonialQuote testimonial={featuredTestimonial} />
            </div>
          )}

          <div className="max-w-xl mx-auto space-y-6 mb-8">
            {/* Fleet pricing */}
            <div className="relative bg-white rounded-2xl p-6 sm:p-10 border border-[var(--mkt-border)] shadow-[0_16px_40px_rgba(10,22,40,0.08)] ring-1 ring-[var(--brand-blue)]/25">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 max-w-[calc(100%-1.5rem)]">
                <span className="block bg-[var(--brand-blue)] text-white px-3 sm:px-5 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-lg text-center leading-snug">
                  Fleet — all features included
                </span>
              </div>

              {/* Billing cycle toggle */}
              <div className="mt-4 mb-6 flex justify-center">
                <div
                  role="tablist"
                  aria-label="Billing cycle"
                  className="inline-flex items-center rounded-full bg-white/5 p-1 border border-slate-200"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={billingCycle === 'monthly'}
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-all ${
                      billingCycle === 'monthly'
                        ? 'bg-blue-500 text-white shadow'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={billingCycle === 'yearly'}
                    onClick={() => {
                      setBillingCycle('yearly');
                      setIncludeRmo(false);
                    }}
                    className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-all inline-flex items-center gap-1.5 ${
                      billingCycle === 'yearly'
                        ? 'bg-blue-500 text-white shadow'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Annual
                    <span
                      className={`text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                        billingCycle === 'yearly'
                          ? 'bg-white text-emerald-800'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                    >
                      Save 12.5%
                    </span>
                  </button>
                </div>
              </div>

              {/* Price display */}
              <div className="text-center mb-8 mt-2">
                <p className="text-slate-900 font-semibold mb-4 max-w-md mx-auto">
                  Unlimited team members — no per-user fee. Manager access included.
                </p>
                <div className="flex items-end justify-center gap-1 mb-1">
                  <span className="text-5xl sm:text-6xl font-bold text-slate-900 transition-all duration-200">
                    £{displayedTotal.toFixed(0)}
                  </span>
                  <span className="text-slate-500 text-lg mb-2">{cycleLabel}</span>
                </div>
                <p className="text-slate-500 text-sm">
                  {billingCycle === 'yearly' ? (
                    <>
                      £{PRICE_PER_VEHICLE_YEARLY} per vehicle per year &times; {vehicleCount} vehicle
                      {vehicleCount !== 1 ? 's' : ''}
                      <span className="text-emerald-700 font-medium">
                        {' '}
                        · £{monthlyEquivalent.toFixed(2)}/month equivalent
                      </span>
                    </>
                  ) : includeRmo ? (
                    <>
                      Fleet £{fleetTotal} + Road Movement Orders £{rmoMonthly}
                    </>
                  ) : (
                    <>
                      £{PRICE_PER_VEHICLE_MONTHLY} per vehicle &times; {vehicleCount} vehicle
                      {vehicleCount !== 1 ? 's' : ''}
                    </>
                  )}
                </p>
                {billingCycle === 'yearly' && yearlySavings > 0 && (
                  <p className="text-emerald-700 text-sm font-medium mt-1">
                    You save £{yearlySavings.toFixed(0)} per year vs monthly billing.
                  </p>
                )}
              </div>

              {/* Slider */}
              <div className="mb-8">
                <div className="flex justify-between text-sm text-slate-500 mb-3">
                  <span>Vehicles</span>
                  <span className="text-slate-900 font-semibold">{vehicleCount}</span>
                </div>
                <input
                  type="range"
                  min={MIN_VEHICLES}
                  max={MAX_VEHICLES}
                  step={1}
                  value={vehicleCount}
                  onChange={(e) => setVehicleCount(Number(e.target.value))}
                  className="w-full h-3 rounded-full appearance-none cursor-pointer accent-blue-500 [&::-webkit-slider-runnable-track]:h-3 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:relative [&::-webkit-slider-thumb]:-mt-0.5 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_1px_4px_rgba(15,23,42,0.35)] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-track]:h-3 [&::-moz-range-track]:rounded-full [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-blue-500 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:box-border"
                  style={{
                    background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${((vehicleCount - MIN_VEHICLES) / (MAX_VEHICLES - MIN_VEHICLES)) * 100}%, #cbd5e1 ${((vehicleCount - MIN_VEHICLES) / (MAX_VEHICLES - MIN_VEHICLES)) * 100}%, #cbd5e1 100%)`,
                  }}
                  aria-label="Number of vehicles"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>{MIN_VEHICLES} min</span>
                  <span>{MAX_VEHICLES}+</span>
                </div>
                {vehicleCount >= MAX_VEHICLES && (
                  <p className="text-center text-sm text-[var(--brand-blue)] mt-2">
                    Need more than {MAX_VEHICLES} vehicles?{' '}
                    <Link href="/contact/" className="underline hover:text-blue-700">
                      Contact us
                    </Link>{' '}
                    for a custom quote.
                  </p>
                )}
              </div>

              {/* Clear breakdown */}
              <div className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between gap-3 text-slate-700">
                  <span>Fleet checks</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    £{fleetTotal}
                    {cycleLabel}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 text-slate-700">
                  <span>Road Movement Orders</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {billingCycle === 'yearly' ? (
                      <span className="font-medium text-slate-500">Monthly add-on only</span>
                    ) : includeRmo ? (
                      <>£{rmoMonthly}/month</>
                    ) : (
                      <span className="font-medium text-slate-500">Not included</span>
                    )}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3 text-slate-900">
                  <span className="font-semibold">Estimate</span>
                  <span className="font-bold tabular-nums">
                    £{displayedTotal.toFixed(0)}
                    {cycleLabel}
                  </span>
                </div>
              </div>

              {trialCta}
              <p className="text-center text-slate-600 text-xs mt-2">
                Already have an account?{' '}
                <Link
                  href="/dashboard/subscription/"
                  className="text-[var(--brand-blue)] underline underline-offset-2"
                >
                  Log in to subscribe
                </Link>{' '}
                (£{fleetTotal}
                {cycleLabel} for {vehicleCount} vehicle{vehicleCount !== 1 ? 's' : ''}
                {includeRmo && billingCycle === 'monthly'
                  ? `; Road Movement Orders is enabled separately`
                  : ''}
                ).
              </p>

              <p className="text-center text-slate-600 text-xs mt-3">
                {billingCycle === 'yearly' ? (
                  <>
                    New companies receive a 14-day free trial &bull; 12-month term, paid upfront &bull;
                    Cancel renewal anytime
                  </>
                ) : (
                  <>New companies receive a 14-day free trial &bull; Cancel anytime &bull; No long-term contract</>
                )}
              </p>

              {/* Features */}
              <div className="mt-8 pt-8 border-t border-slate-200">
                <p className="text-slate-500 text-sm font-medium mb-4">Included with every subscription:</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-600 text-sm leading-relaxed">{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5">
                  <AppStoreBadge analyticsLocation="pricing" />
                </div>
                <p className="mt-4 text-xs text-slate-600 leading-relaxed">
                  Built for fleet operations: inspections, defects, MOT/tax visibility, and manager
                  reporting in one plan.
                </p>
              </div>
            </div>

            {/* Optional Road Movement Orders */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[var(--mkt-border)] shadow-[0_12px_28px_rgba(10,22,40,0.06)]">
              <div className="flex items-start gap-3 mb-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mkt-muted-surface)] text-[var(--brand-blue)]">
                  <Route className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Optional add-on
                  </p>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">Road Movement Orders</h2>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed mb-5">
                Separate from daily vehicle checks. Managers create orders; drivers complete a staged
                collection-to-handover flow. Turn it on only if you need it — cancel anytime without
                changing your fleet plan.
              </p>

              <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                  <p className="text-3xl font-bold text-slate-900">
                    £{RMO_PRICE_PER_VEHICLE_MONTHLY}
                    <span className="text-base font-semibold text-slate-500"> / vehicle / month</span>
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    For {vehicleCount} vehicle{vehicleCount !== 1 ? 's' : ''}: £{rmoMonthly}/month on top
                    of fleet
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer mb-5">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  checked={includeRmo}
                  disabled={billingCycle === 'yearly'}
                  onChange={(e) => setIncludeRmo(e.target.checked)}
                />
                <span className="text-sm text-slate-700 leading-relaxed">
                  {billingCycle === 'yearly' ? (
                    <>
                      Road Movement Orders is billed monthly while active. Switch to{' '}
                      <button
                        type="button"
                        className="text-[var(--brand-blue)] underline underline-offset-2"
                        onClick={() => setBillingCycle('monthly')}
                      >
                        Monthly
                      </button>{' '}
                      to include it in the estimate above.
                    </>
                  ) : (
                    <>Include Road Movement Orders in the estimate above (£{rmoMonthly}/month).</>
                  )}
                </span>
              </label>

              <ul className="space-y-2 mb-5">
                {RMO_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-600 leading-relaxed">{f}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <Link
                  href="/features/delivery/"
                  className="font-medium text-[var(--brand-blue)] underline underline-offset-4 hover:text-blue-700"
                >
                  How Road Movement Orders works
                </Link>
                <Link
                  href="/subscription-terms/"
                  className="font-medium text-[var(--brand-blue)] underline underline-offset-4 hover:text-blue-700"
                >
                  Add-on terms (Section 4A)
                </Link>
              </div>
            </div>
          </div>

          <div className="max-w-xl mx-auto">
            <BillingReassuranceStrip />
          </div>

          {/* Subscription Terms summary — full legal text at /subscription-terms */}
          <div className="mt-8 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 text-left">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5 pb-5 border-b border-slate-200">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Subscription Terms</h2>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                  Key billing points for business subscriptions. This summary does not replace the full
                  terms.
                </p>
              </div>
              <Link
                href="/subscription-terms/"
                className="shrink-0 text-sm font-medium text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
              >
                Read full terms
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 text-sm text-slate-600">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-3">
                  Pricing
                </p>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Fleet: £{PRICE_PER_VEHICLE_MONTHLY} per vehicle / month, or £
                      {PRICE_PER_VEHICLE_YEARLY} per vehicle / year (paid upfront).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Minimum {MIN_VEHICLES} vehicles (£{MIN_VEHICLES * PRICE_PER_VEHICLE_MONTHLY}
                      /month or £{MIN_VEHICLES * PRICE_PER_VEHICLE_YEARLY}/year).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Optional Road Movement Orders: £{RMO_PRICE_PER_VEHICLE_MONTHLY} per vehicle /
                      month on top of fleet. Quantity matches your vehicle slots. See{' '}
                      <Link href="/features/delivery/" className="text-[var(--brand-blue)] underline">
                        Road Movement Orders
                      </Link>
                      .
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-3">
                  Billing &amp; changes
                </p>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Subscriptions auto-renew via Stripe unless cancelled before the next renewal date.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Vehicle quantity changes are made via the billing portal or support and take
                      effect from the next billing cycle (current period is not re-prorated).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      If Road Movement Orders is active, quantity changes update both the fleet line and
                      the add-on line so they stay matched.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Failed renewal payments may lead to suspension of access until payment is resolved.
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-3">
                  Trial
                </p>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      New companies get a 14-day free trial of fleet features. No card required to start.
                      The trial ends automatically; a paid subscription is required to continue.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Road Movement Orders trials are granted separately by Fleet Track PRO and do not
                      change fleet billing.
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-3">
                  Cancellation &amp; refunds
                </p>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      <strong className="font-semibold text-slate-800">Monthly:</strong> cancel anytime
                      from the billing portal. Access continues until the end of the paid month. No
                      long-term contract.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      <strong className="font-semibold text-slate-800">Annual:</strong> 12-month term paid
                      upfront. You may cancel renewal anytime; unused months within the paid year are not
                      refunded.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Cancelling Road Movement Orders does not cancel your fleet subscription.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] shrink-0" aria-hidden />
                    <span>
                      Fees already paid are non-refundable except where required by law or where we have
                      materially failed to provide the service.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <p className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
              Fleet Track PRO is sold for business use. These points should be read with our{' '}
              <Link href="/subscription-terms/" className="text-[var(--brand-blue)] hover:underline">
                Subscription Terms
              </Link>
              ,{' '}
              <Link href="/terms/" className="text-[var(--brand-blue)] hover:underline">
                Terms and Conditions
              </Link>
              , and{' '}
              <Link href="/privacy/" className="text-[var(--brand-blue)] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              New to Fleet Track PRO?{' '}
              <Link href="/contact/" className="text-[var(--brand-blue)] hover:underline">
                Get in touch
              </Link>{' '}
              and we&apos;ll help you get set up.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
