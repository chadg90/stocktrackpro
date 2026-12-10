import React from 'react';
import Navbar from '../components/Navbar';
import Link from 'next/link';
import { Car, Users, Wrench, Shield, Gauge, FileCheck, ArrowRight, Smartphone, Package } from 'lucide-react';
import { PLATFORM_AVAILABILITY } from '@/lib/brand';

const WHATSAPP_ENQUIRY_URL =
  'https://wa.me/447438146343?text=Hi%20Fleet%20Track%20PRO%2C%20I%27d%20like%20to%20get%20started%20with%20your%20service.';

type Feature = {
  title: string;
  icon: React.ElementType;
  summary: string;
  bullets: string[];
  useCase: string;
};

const features: Feature[] = [
  {
    title: 'Mobile-first fleet workflows',
    icon: Smartphone,
    summary:
      'Use the mobile app to run daily inspections, defect updates, and handovers quickly. Every action is time-stamped and tied to the user for clear accountability.',
    bullets: [
      'Faster daily vehicle checks from the mobile app',
      'Consistent inspection flows across teams and sites',
      'Time-stamped activity history tied to each user',
      'Cleaner handovers between drivers, managers and fitters',
    ],
    useCase:
      'Instead of paper forms and WhatsApp updates, every check is recorded in one consistent digital flow.',
  },
  {
    title: 'Fleet management',
    icon: Car,
    summary:
      'Track every vehicle in your fleet from one dashboard. Registration lookups, mileage, inspection history, and service information stay up to date without manual admin.',
    bullets: [
      'Add vehicles by registration — DVLA details populate automatically',
      'Live mileage baseline with spotting of unusual increases',
      'Assign vehicles to drivers and set usage expectations',
      'View every vehicle’s full inspection and defect history',
    ],
    useCase:
      'Managers see at a glance which vehicles need attention, which are overdue for inspection, and who’s driving what.',
  },
  {
    title: 'Vehicle inspections',
    icon: Wrench,
    summary:
      'Structured pre-use inspections with required photos and a clear checklist. Drivers cannot skip steps, and every submission is time-stamped and attributed.',
    bullets: [
      'Six-photo walkaround (front, rear, driver side, passenger side, interior, odometer)',
      'Overall condition plus per-item checklist',
      'Automatic mileage capture from the odometer photo step',
      'Managers get notified immediately when a defect is raised',
    ],
    useCase:
      'When a problem arises, you have a documented record that the vehicle was checked and by whom — useful for insurance, clients, compliance, and moving beyond paper inspection sheets.',
  },
  {
    title: 'Defect workflow: flagged to fixed',
    icon: Shield,
    summary:
      'Defects do not get stuck in a spreadsheet. The moment a driver raises one, the vehicle moves into maintenance, your fitter (assigned the manager role) sees it in their My Jobs list, and everyone can track progress through to resolution — scheduled, waiting for parts, or completed.',
    bullets: [
      'Severity levels and mandatory descriptions at the point of reporting',
      'Vehicle fleet status updates automatically when a defect is raised',
      'My Jobs screen (available to the manager role) groups open defects by vehicle and priority',
      'Each defect tracked through Open → Scheduled → Waiting for parts → Completed',
      'Reporter name and contact number surfaced so fitters can clarify quickly',
      'One-tap resolve returns a vehicle to active — blocked automatically if any defect is still open',
      'Full history of past defects per vehicle, inspector, and manager/fitter',
    ],
    useCase:
      'A driver flags a brake issue at 7am. The vehicle shows as in maintenance, the fitter (using the manager role) sees it on their phone, marks it Waiting for parts, and resolves the job once fitted — the vehicle returns to active automatically, with a timestamped activity trail.',
  },
  {
    title: 'MOT and tax monitoring',
    icon: FileCheck,
    summary:
      'Connected to DVLA data so MOT dates, tax status, and vehicle details refresh on demand. Avoid the fine and the awkward conversation with a customer.',
    bullets: [
      'See MOT and tax status on every vehicle card',
      'On-demand refresh direct from DVLA per vehicle',
      'Cached to stay fast and keep API usage predictable',
      'Flagging of vehicles approaching MOT or with expired tax',
    ],
    useCase:
      'No spreadsheet of expiry dates, no forgotten renewals — the dashboard tells you before it matters.',
  },
  {
    title: 'Team roles and permissions',
    icon: Users,
    summary:
      'Two clean roles keep the system simple. Managers get full company-wide oversight from the web dashboard; staff use the mobile app to do their day job.',
    bullets: [
      'Invite team members by email in single or bulk',
      'Scoped access — staff only see what they need',
      'Managers handle vehicles, inspections, reporting, and billing',
      'Remove or reassign team members at any time',
    ],
    useCase:
      'Onboarding a new driver takes under a minute — they download the app, accept the invite, and they are inspecting the same day.',
  },
  {
    title: 'Manager dashboard',
    icon: Gauge,
    summary:
      'A single web dashboard for everything a manager needs: fleet status, defect alerts, team activity, and subscription management.',
    bullets: [
      'At-a-glance metrics for vehicles, inspections, defects and team',
      'Defect notifications with full context',
      'Reports and exports for insurance or audit requests',
      'Open billing controls and contact support for plan changes',
    ],
    useCase:
      'You start the day, open the dashboard, and know exactly what needs attention — no chasing, no phone calls.',
  },
  {
    title: 'Road Movement Orders (optional)',
    icon: Package,
    summary:
      'Separate from daily vehicle checks. Managers create road movement orders; drivers run a staged collection-to-handover flow with photos, timestamps and map deep links. Billed at £15 per vehicle per month matching your fleet slots.',
    bullets: [
      'Managers create orders on the website or app; drivers complete the staged flow on the phone',
      'Photos, timestamps and map navigation kept with each order record',
      'Quantity mirrors subscribed vehicles — cancel Road Movement Orders without changing fleet checks',
      'Admin-granted trial, then paid Stripe line when you convert',
    ],
    useCase:
      'A specialist transport team assigns time-critical road movement orders to response drivers, while other Fleet Track PRO customers never see the add-on until it is turned on for their company.',
  },
];

export default function Features() {
  return (
    <div className="marketing-shell">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 sm:pt-36 pb-16 sm:pb-20 mkt-atmosphere">
        <div className="mkt-container relative">
          <p className="mkt-eyebrow mb-4 text-center">Features</p>
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--mkt-ink)] mb-6 leading-tight">
              Everything a fleet manager actually needs
            </h1>
            <p className="text-lg text-[var(--mkt-muted)] leading-relaxed">
              No bloat. One fleet subscription covers DVSA walkaround inspections, defect workflow, MOT monitoring, and team
              management — {PLATFORM_AVAILABILITY}, plus the web dashboard — for cars, vans, and light commercial vehicles.
            </p>
          </div>
        </div>
      </section>

      {/* Feature deep dives */}
      <section className="mkt-section bg-white border-t border-[var(--mkt-border)]">
        <div className="mkt-container">
          <div className="max-w-5xl mx-auto space-y-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group p-7 sm:p-10 mkt-card"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-6">
                    <div className="w-12 h-12 rounded-xl bg-[var(--mkt-muted-surface)] flex items-center justify-center text-[var(--brand-blue)] group-hover:bg-blue-50 transition-colors flex-shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-xl sm:text-2xl font-semibold text-[var(--mkt-ink)] mb-3">
                        {feature.title}
                      </h2>
                      <p className="text-[var(--mkt-muted)] leading-relaxed mb-5">
                        {feature.summary}
                      </p>
                      <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mb-5">
                        {feature.bullets.map((b) => (
                          <li
                            key={b}
                            className="flex items-start gap-2.5 text-sm text-[var(--mkt-muted)]"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)] flex-shrink-0" />
                            <span className="leading-relaxed">{b}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-sm text-[var(--mkt-muted)] italic border-l-2 border-[var(--brand-blue)]/40 pl-4">
                        {feature.useCase}
                      </p>
                      {feature.title === 'Vehicle inspections' && (
                        <div className="mt-4 space-y-2 text-sm">
                          <p>
                            <Link
                              href="/vehicle-walkaround-check-app/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Explore the vehicle walkaround check app
                            </Link>
                          </p>
                          <p>
                            <Link
                              href="/daily-van-check-app-uk/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              See the daily van check app for UK fleets
                            </Link>
                          </p>
                          <p>
                            <Link
                              href="/small-fleet-management-software-uk/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Small fleet management software for UK businesses
                            </Link>
                          </p>
                        </div>
                      )}
                      {feature.title === 'Road Movement Orders (optional)' && (
                        <div className="mt-4 text-sm">
                          <Link
                            href="/features/delivery/"
                            className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                          >
                            Read the full Road Movement Orders page
                          </Link>
                        </div>
                      )}
                      {feature.title === 'Defect workflow: flagged to fixed' && (
                        <div className="mt-4 space-y-2 text-sm">
                          <p>
                            <Link
                              href="/vehicle-defect-reporting-software/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Explore vehicle defect reporting and close-out
                            </Link>
                          </p>
                          <p>
                            <Link
                              href="/fleet-compliance-software-uk/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Explore fleet compliance software for UK operators
                            </Link>
                          </p>
                        </div>
                      )}
                      {feature.title === 'MOT and tax monitoring' && (
                        <div className="mt-4 space-y-2 text-sm">
                          <p>
                            <Link
                              href="/fleet-mot-tax-reminders/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Explore fleet MOT and tax reminders
                            </Link>
                          </p>
                          <p>
                            <Link
                              href="/compliance-centre/mot-expiry-tracking-for-fleets/"
                              className="text-[var(--brand-blue)] hover:text-blue-700 underline underline-offset-4"
                            >
                              Learn how MOT expiry tracking helps fleets stay ahead of renewals
                            </Link>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-20 sm:py-24 overflow-hidden border-t border-[var(--mkt-border)] mkt-atmosphere">
        <div className="mkt-container relative text-center">
          <h3 className="text-2xl sm:text-3xl font-bold text-[var(--mkt-ink)] mb-4">
            See how it fits your business
          </h3>
          <p className="text-[var(--mkt-muted)] max-w-lg mx-auto mb-8">
            Fleet features are included in your vehicle subscription (£8 per vehicle per month, or £84 per vehicle per
            year). No long-term contract on monthly plans.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/onboarding/?start=1"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-semibold transition-all duration-200 hover:scale-[1.02] btn-brand-blue"
            >
              Start 14-Day Free Trial
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing/"
              className="inline-flex items-center justify-center px-8 py-4 rounded-xl border border-[var(--mkt-border)] text-[var(--mkt-ink)] bg-white hover:bg-slate-50 transition-all duration-200 font-medium"
            >
              View pricing
            </Link>
          </div>
          <p className="mt-5 text-sm text-[var(--mkt-muted)]">
            14 days free &bull; no card required &bull;{' '}
            <a
              href={WHATSAPP_ENQUIRY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--brand-blue)] hover:underline underline-offset-2"
            >
              or talk to us on WhatsApp
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
