import { getAdminDb } from '@/lib/firebase-admin';
import { getStripe, getStripeDeliveryPriceId } from '@/lib/stripe-server';
import {
  DELIVERY_DEFAULT_TRIAL_DAYS,
  type DeliveryModuleState,
  type DeliveryModuleStatus,
} from '@/lib/deliveryModule';

export type RoadMovementAction =
  | 'start_trial'
  | 'extend_trial'
  | 'end_trial'
  | 'convert_paid'
  | 'cancel_paid';

type ApplyInput = {
  companyId: string;
  action: RoadMovementAction;
  actorUid: string;
  trialDays?: number;
  extendDays?: number;
  /** When set, the trial ends at this time instead of a fixed number of days. */
  trialEndsAt?: string | null;
  jobCap?: number | null;
  auditSource: 'platform_admin' | 'company_manager';
};

export async function applyRoadMovementAction(input: ApplyInput): Promise<{
  delivery: DeliveryModuleState;
  message: string;
}> {
  const db = getAdminDb();
  const companyRef = db.collection('companies').doc(input.companyId);
  const companySnap = await companyRef.get();
  if (!companySnap.exists) {
    throw Object.assign(new Error('Company not found'), { status: 404 });
  }

  const company = companySnap.data() || {};
  const previous = (company.modules && company.modules.delivery) || null;
  const now = new Date();
  const nowIso = now.toISOString();

  let nextStatus: DeliveryModuleStatus = previous?.status || 'cancelled';
  let trialEndsAt: string | null = previous?.trialEndsAt ?? null;
  let stripeItemId: string | null = previous?.stripe_subscription_item_id ?? null;
  let vehicleQuantity: number | null = previous?.vehicleQuantity ?? null;
  let currentPeriodEnd: string | null = previous?.currentPeriodEnd ?? null;
  const jobCap =
    input.jobCap === null
      ? null
      : typeof input.jobCap === 'number' && Number.isInteger(input.jobCap) && input.jobCap > 0
        ? input.jobCap
        : (previous?.jobCap ?? null);

  if (input.action === 'start_trial') {
    if (input.trialEndsAt) {
      const end = new Date(input.trialEndsAt);
      if (!Number.isFinite(end.getTime()) || end.getTime() <= now.getTime()) {
        throw Object.assign(
          new Error('The fleet trial has ended. Subscribe to add Road Movement Orders.'),
          { status: 400 }
        );
      }
      nextStatus = 'trial';
      trialEndsAt = end.toISOString();
    } else {
      const days =
        typeof input.trialDays === 'number' && input.trialDays > 0 && input.trialDays <= 365
          ? Math.floor(input.trialDays)
          : DELIVERY_DEFAULT_TRIAL_DAYS;
      const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      nextStatus = 'trial';
      trialEndsAt = end.toISOString();
    }
  } else if (input.action === 'extend_trial') {
    if (previous?.status !== 'trial' && previous?.status !== 'expired') {
      throw Object.assign(new Error('Road Movement Orders is not on a trial'), { status: 400 });
    }
    const days =
      typeof input.extendDays === 'number' && input.extendDays > 0 && input.extendDays <= 365
        ? Math.floor(input.extendDays)
        : 14;
    const base =
      trialEndsAt && Date.parse(trialEndsAt) > now.getTime() ? new Date(trialEndsAt) : now;
    trialEndsAt = new Date(base.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
    nextStatus = 'trial';
  } else if (input.action === 'end_trial') {
    nextStatus = 'cancelled';
    trialEndsAt = trialEndsAt || nowIso;
  } else if (input.action === 'convert_paid') {
    const slots = Number(company.subscribed_vehicles);
    const qty = Number.isInteger(slots) && slots > 0 ? slots : null;
    if (qty == null) {
      throw Object.assign(
        new Error('Set fleet vehicle slots before adding Road Movement Orders.'),
        { status: 400 }
      );
    }
    const subscriptionId =
      typeof company.stripe_subscription_id === 'string' ? company.stripe_subscription_id : null;
    if (!subscriptionId) {
      throw Object.assign(
        new Error('Subscribe to the fleet plan first. Then you can add Road Movement Orders.'),
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const priceId = getStripeDeliveryPriceId('monthly');
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const existingDelivery = sub.items.data.find((item) => item.price?.id === priceId);

    if (existingDelivery) {
      await stripe.subscriptionItems.update(existingDelivery.id, {
        quantity: qty,
        proration_behavior: 'none',
      });
      stripeItemId = existingDelivery.id;
    } else {
      const created = await stripe.subscriptionItems.create({
        subscription: subscriptionId,
        price: priceId,
        quantity: qty,
        proration_behavior: 'none',
      });
      stripeItemId = created.id;
    }

    nextStatus = 'active';
    vehicleQuantity = qty;
    if (sub.current_period_end) {
      currentPeriodEnd = new Date(sub.current_period_end * 1000).toISOString();
    }
    trialEndsAt = null;
  } else if (input.action === 'cancel_paid') {
    if (stripeItemId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptionItems.del(stripeItemId, { proration_behavior: 'none' });
      } catch (err) {
        console.warn('Road Movement Orders item delete failed (may already be removed)', err);
      }
    } else if (company.stripe_subscription_id) {
      try {
        const stripe = getStripe();
        const priceId = getStripeDeliveryPriceId('monthly');
        const sub = await stripe.subscriptions.retrieve(company.stripe_subscription_id);
        const item = sub.items.data.find((i) => i.price?.id === priceId);
        if (item) {
          await stripe.subscriptionItems.del(item.id, { proration_behavior: 'none' });
        }
      } catch (err) {
        console.warn('Road Movement Orders cancel lookup failed', err);
      }
    }
    nextStatus = 'cancelled';
    stripeItemId = null;
    vehicleQuantity = null;
  }

  const delivery: DeliveryModuleState = {
    status: nextStatus,
    trialEndsAt,
    currentPeriodEnd,
    vehicleQuantity,
    stripe_subscription_item_id: stripeItemId,
    jobCap,
    updated_at: nowIso,
  };

  await companyRef.set(
    {
      modules: {
        ...(company.modules || {}),
        delivery,
      },
      updated_at: nowIso,
    },
    { merge: true }
  );

  await db.collection('admin_audit_logs').add({
    action: `delivery_module_${input.action}`,
    admin_uid: input.actorUid,
    actor_source: input.auditSource,
    company_id: input.companyId,
    company_name: company.name || null,
    previous,
    next: delivery,
    at: nowIso,
  });

  const message =
    input.action === 'convert_paid'
      ? 'Road Movement Orders is on. It uses the same vehicle count as your fleet plan and is added to the next invoice.'
      : input.action === 'cancel_paid' || input.action === 'end_trial'
        ? 'Road Movement Orders is off. Your fleet plan is unchanged.'
        : input.action === 'start_trial' && input.trialEndsAt
          ? 'Road Movement Orders is on until your fleet trial ends. There is no charge.'
          : input.action === 'start_trial' || input.action === 'extend_trial'
            ? 'Road Movement Orders trial updated. No charge added.'
            : 'Road Movement Orders updated.';

  return { delivery, message };
}
