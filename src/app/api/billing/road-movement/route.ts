import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase-admin';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { applyRoadMovementAction, type RoadMovementAction } from '@/lib/roadMovementBilling';
import { getTrialEndDate, isWebTrialExpired } from '@/lib/trialStatus';

export const runtime = 'nodejs';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

/**
 * Company manager: add or remove Road Movement Orders on their own company.
 * Stripe and Firestore writes stay on the server.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!rateLimit(ip, 'billing-road-movement', WINDOW_MS, MAX_REQUESTS)) {
      return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 });
    }

    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
    const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!idToken) {
      return NextResponse.json({ error: 'Sign in again, then try Add or Remove.' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const db = getAdminDb();
    const profileSnap = await db.collection('profiles').doc(decoded.uid).get();
    const profile = profileSnap.data() || {};
    const role = String(profile.role || '').toLowerCase();
    const companyId = typeof profile.company_id === 'string' ? profile.company_id.trim() : '';
    if (!profileSnap.exists || !companyId || (role !== 'manager' && role !== 'admin')) {
      return NextResponse.json(
        { error: 'Only a company manager can add or remove Road Movement Orders.' },
        { status: 403 }
      );
    }

    let body: { action?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    if (body.action !== 'add' && body.action !== 'remove') {
      return NextResponse.json({ error: 'Choose add or remove.' }, { status: 400 });
    }

    const companySnap = await db.collection('companies').doc(companyId).get();
    const company = companySnap.data() || {};
    const status = String(company.modules?.delivery?.status || '').toLowerCase();
    const onFleetTrial =
      !company.stripe_subscription_id &&
      company.legacy !== true &&
      (company.subscription_status === 'trial' || company.subscription_status === 'trialing') &&
      !isWebTrialExpired(company);
    const fleetTrialEnd = onFleetTrial ? getTrialEndDate(company) : null;

    let action: RoadMovementAction;
    let trialEndsAt: string | undefined;
    if (body.action === 'add' && onFleetTrial) {
      if (!fleetTrialEnd || fleetTrialEnd.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: 'The fleet trial has ended. Subscribe to add Road Movement Orders.' },
          { status: 400 }
        );
      }
      action = 'start_trial';
      trialEndsAt = fleetTrialEnd.toISOString();
    } else if (body.action === 'add') {
      action = 'convert_paid';
    } else if (status === 'trial') {
      action = 'end_trial';
    } else {
      action = 'cancel_paid';
    }

    const result = await applyRoadMovementAction({
      companyId,
      action,
      actorUid: decoded.uid,
      trialEndsAt,
      auditSource: 'company_manager',
    });

    return NextResponse.json({
      ok: true,
      delivery: result.delivery,
      message: result.message,
    });
  } catch (err) {
    const status = typeof (err as { status?: number }).status === 'number' ? (err as { status: number }).status : 500;
    console.error('Road Movement Orders billing error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not update Road Movement Orders' },
      { status }
    );
  }
}
