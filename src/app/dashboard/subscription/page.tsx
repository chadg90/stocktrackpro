'use client';

import DashboardPageTitle from '../components/DashboardPageTitle';

import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { firebaseAuth, firebaseDb, firebaseFunctions } from '@/lib/firebase';
import { CreditCard, Check, ExternalLink, AlertCircle, Calendar, Sparkles, Tag } from 'lucide-react';
import Link from 'next/link';
import {
  companyHasPaidAccess,
  getSubscriptionDisplayStatus,
  getTrialEndDate,
  isWebTrialExpired,
  type SubscriptionDisplayStatus,
} from '@/lib/trialStatus';
import PageGuideButton from '../components/PageGuide';

/** Must match public pricing + Stripe per-vehicle prices. */
const PRICE_PER_VEHICLE_MONTHLY = 8;
const PRICE_PER_VEHICLE_YEARLY = 84; // £7/vehicle/month effective (~12.5% vs monthly)
const MIN_VEHICLES = 2;
const MAX_VEHICLES = 100;
const PROMO_VEHICLE_CAP = 10;
const WHATSAPP_SUPPORT_URL = 'https://wa.me/447438146343?text=Hi%20Fleet%20Track%20PRO%20support%2C%20I%20need%20help%20with%20billing%3A';

type BillingCycle = 'monthly' | 'yearly';

type Profile = {
  company_id?: string;
  role?: string;
};

type Company = {
  subscription_status?: string;
  stripe_subscription_id?: string;
  stripe_customer_id?: string;
  /** 'stripe' | 'promotional' | etc. */
  subscription_type?: string;
  trial_end_date?: any;
  subscription_expiry_date?: unknown;
  subscribed_vehicles?: number;
  billing_cycle?: BillingCycle;
  legacy?: boolean;
  promo_schema_version?: number;
  promo_vehicle_limit?: number;
  modules?: {
    delivery?: {
      status?: string;
      trialEndsAt?: string | null;
      vehicleQuantity?: number | null;
    } | null;
  } | null;
};

type Tier = { label: string; users: string; colour: string };

function getTier(count: number): Tier {
  if (count <= 15)
    return { label: 'Starter', users: 'Unlimited team members', colour: 'text-sky-800 dark:text-sky-400' };
  if (count <= 35)
    return { label: 'Growth', users: 'Unlimited team members', colour: 'text-indigo-800 dark:text-indigo-400' };
  if (count <= 75)
    return { label: 'Business', users: 'Unlimited team members', colour: 'text-violet-800 dark:text-violet-400' };
  return { label: 'Enterprise', users: 'Unlimited team members', colour: 'text-blue-800 dark:text-blue-400' };
}

const formatCurrency = (value: number) => `£${value.toFixed(2)}`;

export default function SubscriptionPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [vehicleCount, setVehicleCount] = useState<number>(MIN_VEHICLES);
  const [fleetVehicleCount, setFleetVehicleCount] = useState<number | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [promoCode, setPromoCode] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [rmoBusy, setRmoBusy] = useState(false);
  const [rmoMessage, setRmoMessage] = useState<string | null>(null);
  const [rmoError, setRmoError] = useState<string | null>(null);

  const loadSubscriptionData = async (user: User) => {
    if (!firebaseDb) return;
    setLoading(true);
    setLoadError(null);
    try {
      const profileSnap = await getDoc(doc(firebaseDb, 'profiles', user.uid));
      if (profileSnap.exists()) {
        const profileData = profileSnap.data() as Profile;
        setProfile(profileData);

        if (profileData.company_id) {
          const companyId = profileData.company_id;
          const [companySnap, fleetCountSnap] = await Promise.all([
            getDoc(doc(firebaseDb, 'companies', companyId)),
            getCountFromServer(
              query(collection(firebaseDb, 'vehicles'), where('company_id', '==', companyId))
            ),
          ]);
          setFleetVehicleCount(fleetCountSnap.data().count);

          if (companySnap.exists()) {
            const companyData = companySnap.data() as Company;
            setCompany(companyData);
            if (companyData.subscribed_vehicles && companyData.subscribed_vehicles >= MIN_VEHICLES) {
              setVehicleCount(Math.min(companyData.subscribed_vehicles, MAX_VEHICLES));
            } else if (
              companyData.subscription_type === 'promotional' &&
              companyData.promo_vehicle_limit
            ) {
              setVehicleCount(
                Math.min(Math.max(companyData.promo_vehicle_limit, MIN_VEHICLES), MAX_VEHICLES)
              );
            } else {
              setVehicleCount(MIN_VEHICLES);
            }
            if (companyData.billing_cycle === 'yearly' || companyData.billing_cycle === 'monthly') {
              setBillingCycle(companyData.billing_cycle);
            }
          }
        } else {
          setFleetVehicleCount(null);
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setLoadError(err instanceof Error ? err.message : 'Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!firebaseAuth || !firebaseDb) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user || !firebaseDb) {
        setProfile(null);
        setCompany(null);
        setAuthUser(null);
        setLoadError(null);
        setLoading(false);
        return;
      }
      setAuthUser(user);
      loadSubscriptionData(user);
    });

    return () => unsub();
  }, []);

  const handleSubscribe = async () => {
    if (!profile?.company_id || !authUser) return;
    setCheckoutError(null);
    setCheckoutLoading(true);
    try {
      const token = await authUser.getIdToken();
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicle_count: vehicleCount,
          company_id: profile.company_id,
          billing_cycle: billingCycle,
        }),
        signal: AbortSignal.timeout(25000),
      });

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error(`Server error (${res.status}). ${res.status === 504 ? 'Request timed out. Please try again.' : 'Please check server logs.'}`);
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Checkout failed (${res.status})`);
      }
      if (data.url) window.location.href = data.url;
      else throw new Error('No checkout URL');
    } catch (e) {
      let message = 'Something went wrong';
      if (e instanceof Error) {
        message = e.name === 'AbortError' || e.message.includes('timeout')
          ? 'Request timed out. The server may be slow. Please try again.'
          : e.message;
      }
      setCheckoutError(message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const onFleetTrial =
    !company?.stripe_subscription_id &&
    company?.legacy !== true &&
    (company?.subscription_status === 'trial' || company?.subscription_status === 'trialing') &&
    !isWebTrialExpired(company);
  const rmoAligned = useRef(false);

  const handleRoadMovement = async (action: 'add' | 'remove', options?: { silent?: boolean }) => {
    const user = authUser || firebaseAuth?.currentUser;
    if (!user) {
      setRmoError('Sign in again, then try Add or Remove.');
      return;
    }
    const fleetEndLabel = (() => {
      const end = getTrialEndDate(company);
      if (!end) return null;
      return end.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    })();
    if (!options?.silent) {
      const confirmed =
        action === 'add'
          ? window.confirm(
              onFleetTrial
                ? `Add Road Movement Orders until your fleet trial ends${
                    fleetEndLabel ? ` on ${fleetEndLabel}` : ''
                  }? There is no charge.`
                : 'Add Road Movement Orders? It uses the same vehicle count as your fleet plan and is added to your next invoice. Your fleet plan stays the same.'
            )
          : window.confirm('Remove Road Movement Orders? Your fleet plan stays on.');
      if (!confirmed) return;
    }

    setRmoBusy(true);
    setRmoMessage(null);
    setRmoError(null);
    try {
      const token = await user.getIdToken(true);
      const res = await fetch('/api/billing/road-movement/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update Road Movement Orders');
      setCompany((prev) =>
        prev
          ? {
              ...prev,
              modules: {
                ...(prev.modules || {}),
                delivery: data.delivery || prev.modules?.delivery,
              },
            }
          : prev
      );
      setRmoMessage(data.message || (action === 'add' ? 'Road Movement Orders is on.' : 'Road Movement Orders is off.'));
    } catch (error) {
      setRmoError(error instanceof Error ? error.message : 'Could not update Road Movement Orders');
    } finally {
      setRmoBusy(false);
    }
  };

  useEffect(() => {
    if (rmoAligned.current || rmoBusy || !onFleetTrial) return;
    const rmoStatus = String(company?.modules?.delivery?.status || '').toLowerCase();
    if (rmoStatus !== 'trial') return;
    const fleetEnd = getTrialEndDate(company);
    const rmoEndRaw = company?.modules?.delivery?.trialEndsAt;
    const rmoEnd = rmoEndRaw ? new Date(rmoEndRaw) : null;
    if (!fleetEnd || !rmoEnd || Number.isNaN(rmoEnd.getTime())) return;
    if (Math.abs(fleetEnd.getTime() - rmoEnd.getTime()) < 60_000) return;
    rmoAligned.current = true;
    void handleRoadMovement('add', { silent: true });
  }, [company, onFleetTrial, rmoBusy]);

  const handleManageBilling = async () => {
    if (!authUser) return;
    setPortalLoading(true);
    try {
      const token = await authUser.getIdToken();
      const res = await fetch('/api/billing-portal', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to open billing portal');
      if (data.url) window.location.href = data.url;
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Could not open billing portal. Subscribe first from the pricing page.');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleSyncSubscription = async () => {
    if (!authUser) return;
    setSyncing(true);
    try {
      const token = await authUser.getIdToken();
      const res = await fetch('/api/sync-subscription', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sync subscription');
      await loadSubscriptionData(authUser);
      if (data.synced === false && data.message) {
        alert(data.message);
      } else {
        alert('Subscription synced successfully!');
      }
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Could not sync subscription.');
    } finally {
      setSyncing(false);
    }
  };

  const mapPromoClientError = (err: unknown): string => {
    const code = String((err as { code?: string })?.code || '');
    const message = String((err as { message?: string })?.message || '');
    if (code.includes('unauthenticated')) {
      return 'Please sign in again, then try redeeming your code.';
    }
    if (code.includes('permission-denied')) {
      return 'Only company managers can redeem promo codes.';
    }
    if (code.includes('failed-precondition')) {
      if (message.toLowerCase().includes('up to 10 vehicles')) {
        return 'Promo access is available only to companies with 10 or fewer vehicles.';
      }
      if (message.toLowerCase().includes('eligible') || message.toLowerCase().includes('already')) {
        return 'Your company is not eligible to redeem a promo code right now.';
      }
      return 'This promo code is unavailable.';
    }
    if (code.includes('invalid-argument') || code.includes('not-found')) {
      return 'This promo code is unavailable.';
    }
    return 'Something went wrong. Please try again.';
  };

  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !firebaseFunctions || promoLoading) return;
    const trimmed = promoCode.trim();
    if (!trimmed) {
      setPromoError('Enter a promo code.');
      setPromoMessage(null);
      return;
    }

    setPromoLoading(true);
    setPromoError(null);
    setPromoMessage(null);
    try {
      const redeem = httpsCallable(firebaseFunctions, 'redeemPromoCode');
      // Only send the code — company, role, and entitlements are resolved server-side.
      const result = await redeem({ promoCode: trimmed });
      const payload = result.data as { success?: boolean; message?: string };
      setPromoMessage(payload?.message || 'Promo code redeemed successfully.');
      setPromoCode('');
      await loadSubscriptionData(authUser);
    } catch (err) {
      console.error('Promo redemption failed:', err);
      setPromoError(mapPromoClientError(err));
    } finally {
      setPromoLoading(false);
    }
  };

  const getStatusBadge = (status: SubscriptionDisplayStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-300 dark:bg-green-500/20 dark:text-green-400 dark:border-green-500/30">
            <Check className="w-4 h-4" />
            Active
          </span>
        );
      case 'trial':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-950 border border-amber-400 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/40">
            <Calendar className="w-4 h-4" />
            Free Trial
          </span>
        );
      case 'trial_ended':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30">
            <AlertCircle className="w-4 h-4" />
            Trial ended
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30">
            <AlertCircle className="w-4 h-4" />
            Expired
          </span>
        );
      case 'inactive':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30">
            <AlertCircle className="w-4 h-4" />
            Inactive
          </span>
        );
    }
  };

  const formatTrialEndDate = (trialEndDate: any) => {
    if (!trialEndDate) return null;
    try {
      const date = trialEndDate.toDate ? trialEndDate.toDate() : new Date(trialEndDate);
      return date.toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
      <DashboardPageTitle title="Subscription" />
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const canManage = profile?.role === 'manager' || profile?.role === 'admin';
  const subscriptionStatus = company?.subscription_status;
  const trialExpired = isWebTrialExpired(company);
  const hasAccess = companyHasPaidAccess(company);
  const displayStatus = getSubscriptionDisplayStatus(company);
  const trialEndLabel = (() => {
    const end = getTrialEndDate(company);
    if (!end) return null;
    return end.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
  })();
  const hasStripeManagedSubscription =
    company?.subscription_type === 'stripe' &&
    (subscriptionStatus === 'active' || subscriptionStatus === 'trial') &&
    hasAccess;
  const checkoutTier = getTier(vehicleCount);
  const isPromoAccess =
    company?.subscription_type === 'promotional' &&
    company.subscription_status === 'active' &&
    (company.promo_vehicle_limit ?? 0) > 0;
  /** Paid / promo allowance on the company record (what they are entitled to). */
  const subscribedAllowance =
    company?.subscribed_vehicles && company.subscribed_vehicles > 0
      ? company.subscribed_vehicles
      : isPromoAccess
        ? company!.promo_vehicle_limit!
        : 0;
  const currentPlanTier = company?.legacy
    ? { label: 'Legacy Plan', users: 'As agreed', colour: 'text-amber-700 dark:text-amber-300' }
    : isPromoAccess
      ? { label: 'Promo access', users: `Up to ${subscribedAllowance} vehicles`, colour: 'text-blue-700 dark:text-blue-300' }
      : subscribedAllowance > 0
        ? getTier(subscribedAllowance)
        : { label: 'Not set', users: '', colour: 'text-white/60' };
  const currentCycle: BillingCycle = company?.billing_cycle === 'yearly' ? 'yearly' : 'monthly';
  const unitPrice = billingCycle === 'yearly' ? PRICE_PER_VEHICLE_YEARLY : PRICE_PER_VEHICLE_MONTHLY;
  const billedTotal = vehicleCount * unitPrice;
  const monthlyEquivalent = billingCycle === 'yearly' ? billedTotal / 12 : billedTotal;
  /** Estimate only for Stripe per-vehicle plans (not Legacy Plan / promo flat access). */
  const estimatedCurrentMonthly =
    !company?.legacy && !isPromoAccess && subscribedAllowance > 0
      ? currentCycle === 'yearly'
        ? (subscribedAllowance * PRICE_PER_VEHICLE_YEARLY) / 12
        : subscribedAllowance * PRICE_PER_VEHICLE_MONTHLY
      : 0;
  const showCheckout = canManage && !company?.legacy && !hasStripeManagedSubscription;
  const canOpenBillingPortal = Boolean(company?.stripe_customer_id);
  const isBiggerAccount =
    company?.legacy === true ||
    subscribedAllowance > PROMO_VEHICLE_CAP ||
    (fleetVehicleCount != null && fleetVehicleCount > PROMO_VEHICLE_CAP);
  const sliderPct =
    ((vehicleCount - MIN_VEHICLES) / (MAX_VEHICLES - MIN_VEHICLES)) * 100;

  const checkoutCard = (highlighted: boolean) => (
    <div
      className={`dashboard-card subscription-paid-card p-5 sm:p-8 ${
        highlighted ? 'subscription-checkout-highlight' : ''
      }`}
    >
      <div className="mb-4 inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
        {highlighted ? 'Restore access' : 'Paid subscription'}
      </div>
      <h2 className="text-2xl font-semibold text-white mb-2">
        {highlighted ? 'Choose vehicles and subscribe' : 'Set Vehicle Count and Billing Cycle'}
      </h2>
      <p className="text-white/75 mb-6">
        £{PRICE_PER_VEHICLE_MONTHLY}/vehicle monthly or £{PRICE_PER_VEHICLE_YEARLY}/vehicle yearly (save ~12%).
        Minimum {MIN_VEHICLES} vehicles. Payment is taken securely via Stripe Checkout.
      </p>

      {checkoutError && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-2 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {checkoutError}
        </div>
      )}

      <div className="max-w-2xl">
        <div className="mb-5">
          <p className="text-sm text-white/60 mb-2">Billing cycle</p>
          <div
            role="tablist"
            aria-label="Billing cycle"
            className="subscription-segment inline-flex items-center rounded-full p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={billingCycle === 'monthly'}
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-full transition ${
                billingCycle === 'monthly'
                  ? 'bg-blue-500 text-white shadow'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-white/60 dark:hover:text-white/85'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={billingCycle === 'yearly'}
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-full transition inline-flex items-center gap-1.5 ${
                billingCycle === 'yearly'
                  ? 'bg-blue-500 text-white shadow'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-white/60 dark:hover:text-white/85'
              }`}
            >
              Annual
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                  billingCycle === 'yearly'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                }`}
              >
                Save 12%
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-white/60 mb-3">
          <span>Vehicles</span>
          <span className="text-white font-semibold tabular-nums">{vehicleCount}</span>
        </div>
        <input
          type="range"
          min={MIN_VEHICLES}
          max={MAX_VEHICLES}
          step={1}
          value={vehicleCount}
          onChange={(e) => setVehicleCount(Number(e.target.value))}
          className="subscription-slider"
          style={{ ['--slider-pct' as string]: `${sliderPct}%` }}
          aria-label="Number of vehicles"
        />
        <div className="flex justify-between text-xs text-zinc-500 dark:text-white/45 mt-2">
          <span>{MIN_VEHICLES} min</span>
          <span>{MAX_VEHICLES}+</span>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-white/60">
            {billingCycle === 'yearly' ? 'Billed yearly' : 'Billed monthly'}
          </span>
          <span className="text-white font-semibold tabular-nums">
            {formatCurrency(billedTotal)}
            {billingCycle === 'yearly' ? '/yr' : '/mo'}
          </span>
        </div>
        {billingCycle === 'yearly' && (
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-white/45">Monthly equivalent</span>
            <span className="text-emerald-700 dark:text-emerald-300/90">
              {formatCurrency(monthlyEquivalent)}/mo
            </span>
          </div>
        )}
        <div className="mt-3 text-sm text-white/70">
          <span className={checkoutTier.colour}>{checkoutTier.label}</span> includes {checkoutTier.users}
        </div>
        <button
          onClick={handleSubscribe}
          disabled={checkoutLoading}
          className="mt-6 w-full py-3.5 px-4 rounded-lg font-semibold transition-all bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/25 disabled:opacity-50"
        >
          {checkoutLoading
            ? 'Processing...'
            : `Continue to Checkout — ${formatCurrency(billedTotal)}${
                billingCycle === 'yearly' ? '/year' : '/month'
              }`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="subscription-page space-y-8">
      {loadError && authUser && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex flex-wrap items-center justify-between gap-2 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-100"
          role="alert"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => loadSubscriptionData(authUser)}
            className="text-blue-600 hover:underline font-medium whitespace-nowrap dark:text-blue-400"
          >
            Try again
          </button>
        </div>
      )}

      <div className="border-b border-zinc-200 dark:border-white/10 pb-6">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Subscription Management</h1>
          <PageGuideButton pageId="subscription" />
        </div>
        <p className="text-zinc-600 dark:text-white/75">
          Per-vehicle billing via Stripe (£{PRICE_PER_VEHICLE_MONTHLY}/vehicle monthly or £
          {PRICE_PER_VEHICLE_YEARLY}/vehicle yearly). Managers can subscribe, sync, or contact support for plan changes.
        </p>
      </div>

      {company?.legacy && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 dark:border-amber-500/40 dark:bg-amber-500/10">
          <p className="text-amber-900 dark:text-amber-100 font-semibold">
            Legacy Plan: your company remains on its initial agreed price long term.
          </p>
          <p className="text-amber-800 dark:text-amber-200/90 text-sm mt-1">
            This account is excluded from new per-vehicle pricing, including the monthly and annual plans available to
            new customers. Contact support via WhatsApp if you&apos;d like to discuss a plan change.
          </p>
        </div>
      )}

      {!hasAccess && !company?.legacy && (
        <div
          className="rounded-xl border-2 border-red-400 bg-red-50 px-5 py-5 dark:border-red-500/50 dark:bg-red-500/10"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-red-950 dark:text-red-100 text-lg font-bold">
                {trialExpired
                  ? 'Your free trial has ended'
                  : displayStatus === 'expired'
                    ? 'Your subscription has expired'
                    : 'Subscription required to continue'}
              </p>
              <p className="text-red-800 dark:text-red-200/90 text-sm mt-1 leading-relaxed">
                {trialExpired && trialEndLabel
                  ? `Your trial ended on ${trialEndLabel}. Use the highlighted section below to choose your vehicle count and subscribe — payment is taken via Stripe Checkout.`
                  : 'Dashboard and app access are paused until you subscribe. Use the highlighted section below to choose your vehicle count and continue to Stripe Checkout.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {hasAccess && subscriptionStatus === 'trial' && trialEndLabel && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 dark:border-amber-500/40 dark:bg-amber-500/10">
          <p className="text-amber-900 dark:text-amber-100 font-semibold">Free trial active</p>
          <p className="text-amber-800 dark:text-amber-200/90 text-sm mt-1">
            Trial ends on {trialEndLabel}. After that, you must subscribe and pay to keep using Fleet Track PRO.
          </p>
        </div>
      )}

      {!hasAccess && showCheckout && checkoutCard(true)}

      <div className="dashboard-card subscription-paid-card p-5 sm:p-8" data-tour="sub-status">
        <div className="flex items-start justify-between mb-8">
          <div className="flex-1">
            <h2 className="text-2xl font-semibold text-white mb-2 flex items-center gap-3">
              <CreditCard className="w-6 h-6 text-blue-500" />
              Current Subscription
            </h2>
            <p className="text-white/75">Status and billing controls</p>
          </div>
          {getStatusBadge(displayStatus)}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="subscription-muted-surface rounded-lg p-4 border">
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Vehicle allowance</p>
            <p className="text-white font-semibold text-lg">
              {company?.legacy
                ? 'Legacy Plan'
                : subscribedAllowance > 0
                  ? subscribedAllowance
                  : 'Not set'}
            </p>
            {fleetVehicleCount != null && (
              <p className="text-white/45 text-xs mt-1">
                {fleetVehicleCount} in fleet
                {!company?.legacy &&
                  subscribedAllowance > 0 &&
                  fleetVehicleCount > subscribedAllowance && (
                    <span className="text-amber-700 dark:text-amber-300"> · over allowance</span>
                  )}
              </p>
            )}
          </div>
          <div className="subscription-muted-surface rounded-lg p-4 border">
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Estimated Monthly</p>
            <p className="text-white font-semibold text-lg">
              {company?.legacy
                ? 'Legacy Plan'
                : isPromoAccess
                  ? 'Promo access'
                  : subscribedAllowance > 0
                    ? formatCurrency(estimatedCurrentMonthly)
                    : '—'}
            </p>
            {!company?.legacy && !isPromoAccess && subscribedAllowance > 0 && (
              <p className="text-white/45 text-xs mt-1">
                {subscribedAllowance} × £
                {currentCycle === 'yearly'
                  ? `${(PRICE_PER_VEHICLE_YEARLY / 12).toFixed(2)}/mo (annual)`
                  : `${PRICE_PER_VEHICLE_MONTHLY}/mo`}
              </p>
            )}
          </div>
          <div className="subscription-muted-surface rounded-lg p-4 border">
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Feature Tier</p>
            <p className={`font-semibold text-lg ${currentPlanTier.colour}`}>{currentPlanTier.label}</p>
            {currentPlanTier.users ? (
              <p className="text-white/45 text-xs mt-1">{currentPlanTier.users}</p>
            ) : null}
          </div>
          {displayStatus === 'trial' && company?.trial_end_date ? (
            <div className="subscription-muted-surface rounded-lg p-4 border">
              <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Trial Ends</p>
              <p className="text-white font-semibold text-lg">{formatTrialEndDate(company.trial_end_date) || 'N/A'}</p>
            </div>
          ) : (
            <div className="subscription-muted-surface rounded-lg p-4 border">
              <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Billing</p>
              <p className="text-white font-semibold text-lg">{company?.stripe_customer_id ? 'Stripe (website)' : 'Not linked yet'}</p>
            </div>
          )}
        </div>

        <div className="mb-8 rounded-lg border border-blue-500/30 bg-blue-500/5 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
            <h3 className="text-white font-semibold text-base">Road Movement Orders</h3>
            <span className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-blue-200">
              {(() => {
                const status = String(company?.modules?.delivery?.status || '').toLowerCase();
                if (status === 'active') return 'On';
                if (status === 'trial') return 'Free trial';
                return 'Off';
              })()}
            </span>
          </div>
          <p className="text-white/70 text-sm leading-relaxed mb-3">
            {onFleetTrial
              ? String(company?.modules?.delivery?.status || '').toLowerCase() === 'trial'
                ? `On until ${trialEndLabel || 'your fleet trial ends'}, the same day the fleet trial ends. No charge.`
                : `Add it until ${trialEndLabel || 'your fleet trial ends'}. It ends with the fleet trial. No charge. After you subscribe it is £15 per vehicle per month.`
              : `£15 per vehicle per month, same vehicle count as your fleet plan${
                  subscribedAllowance > 0 ? ` (£${subscribedAllowance * 15}/month)` : ''
                }. Adding or removing this does not change your fleet checks.`}
          </p>
          {!onFleetTrial &&
          company?.modules?.delivery?.status === 'trial' &&
          company.modules.delivery.trialEndsAt ? (
            <p className="text-white/60 text-xs mb-3">
              Free trial ends {String(company.modules.delivery.trialEndsAt).slice(0, 10)}.
            </p>
          ) : null}
          {canManage ? (
            <div className="flex flex-wrap gap-3">
              {String(company?.modules?.delivery?.status || '').toLowerCase() === 'active' ||
              String(company?.modules?.delivery?.status || '').toLowerCase() === 'trial' ? (
                <button
                  type="button"
                  onClick={() => void handleRoadMovement('remove')}
                  disabled={rmoBusy}
                  className="px-5 py-2.5 rounded-lg border border-red-400/50 text-red-200 font-semibold text-sm hover:bg-red-500/10 disabled:opacity-60"
                >
                  {rmoBusy ? 'Updating…' : 'Remove'}
                </button>
              ) : company?.stripe_subscription_id || onFleetTrial ? (
                <button
                  type="button"
                  onClick={() => void handleRoadMovement('add')}
                  disabled={rmoBusy}
                  className="px-5 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm disabled:opacity-60"
                >
                  {rmoBusy ? 'Updating…' : 'Add Road Movement Orders'}
                </button>
              ) : null}
            </div>
          ) : null}
          {rmoMessage ? <p className="text-emerald-300 text-sm mt-3">{rmoMessage}</p> : null}
          {rmoError ? <p className="text-red-300 text-sm mt-3">{rmoError}</p> : null}
        </div>

        <div className="flex flex-col gap-3" data-tour="sub-billing">
          {canManage && (
            <div className="flex flex-wrap gap-4 items-start">
              {canOpenBillingPortal ? (
                <button
                  onClick={handleManageBilling}
                  disabled={portalLoading}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                  <ExternalLink className="w-4 h-4" />
                  {portalLoading ? 'Opening...' : 'Manage Billing Portal'}
                </button>
              ) : (
                <p className="text-sm text-white/60 max-w-md leading-relaxed">
                  The Stripe billing portal opens here after you subscribe online. Until then, use checkout
                  below (or contact support for Legacy Plan accounts).
                </p>
              )}
              <button
                onClick={handleSyncSubscription}
                disabled={syncing}
                className="subscription-btn-secondary flex items-center gap-2 px-6 py-3 font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                {syncing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    Syncing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {company?.stripe_subscription_id ? 'Sync Subscription' : 'Find & Sync Subscription'}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {canManage && (
        <div className="dashboard-card subscription-promo-card p-5 sm:p-8">
          <div className="mb-4 inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
            Promotional access
          </div>
          <h2 className="text-2xl font-semibold text-white mb-2 flex items-center gap-3">
            <Tag className="w-6 h-6 text-blue-500" aria-hidden />
            Redeem Promo Code
          </h2>
          <p className="text-white/75 mb-6">
            Managers can apply an access promo code here if you have been issued one.
          </p>
          {!isBiggerAccount && (
            <p className="mb-6 text-sm font-semibold text-blue-700 dark:text-blue-300">
              Includes access for up to {PROMO_VEHICLE_CAP} vehicles
            </p>
          )}
          <form onSubmit={handleRedeemPromo} className="max-w-xl space-y-4">
            <div>
              <label htmlFor="promo-code-input" className="block text-sm text-white/60 mb-2">
                Promo code
              </label>
              <input
                id="promo-code-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                disabled={promoLoading}
                className="subscription-field w-full rounded-lg border px-3 py-2.5 font-mono uppercase tracking-wide placeholder:text-zinc-400 outline-none"
                placeholder="ENTER CODE"
                aria-describedby={promoError ? 'promo-code-error' : promoMessage ? 'promo-code-success' : undefined}
              />
            </div>
            {promoError && (
              <p id="promo-code-error" className="text-sm text-red-700 dark:text-red-300" role="alert">
                {promoError}
              </p>
            )}
            {promoMessage && (
              <p id="promo-code-success" className="text-sm text-emerald-700 dark:text-emerald-300" role="status">
                {promoMessage}
              </p>
            )}
            <button
              type="submit"
              disabled={promoLoading || !promoCode.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {promoLoading ? 'Redeeming…' : 'Redeem code'}
            </button>
          </form>
        </div>
      )}

      {hasAccess && showCheckout && checkoutCard(false)}

      {canManage && !company?.legacy && hasStripeManagedSubscription && (
        <div className="dashboard-card subscription-paid-card p-5 sm:p-8">
          <h2 className="text-2xl font-semibold text-white mb-2">Plan Changes</h2>
          <p className="text-white/75">
            Your company already has a Stripe website subscription. Use the billing portal above for payment and cancellation controls, or contact support if you need to change vehicle quantity or billing cycle.
          </p>
        </div>
      )}

      <div className="dashboard-card p-8 border-blue-500/25">
        <h2 className="text-2xl font-semibold text-white mb-3">Need Help?</h2>
        <p className="text-white/80 mb-6">
          If you have questions about billing or need help changing your vehicle count, contact support.
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href={WHATSAPP_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="subscription-btn-secondary px-6 py-3 rounded-lg transition-colors font-medium flex items-center gap-2"
          >
            WhatsApp Support
            <ExternalLink className="w-4 h-4" />
          </a>
          <Link
            href="/pricing"
            className="subscription-btn-secondary px-6 py-3 rounded-lg transition-colors font-medium flex items-center gap-2"
          >
            View Public Pricing
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
