import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase-admin';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { applyRoadMovementAction, type RoadMovementAction } from '@/lib/roadMovementBilling';

export const runtime = 'nodejs';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;

/**
 * Platform admin: manage Road Movement Orders trial / paid / cancel for a company.
 * Never writes modules from the client — Admin SDK only.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!rateLimit(ip, 'admin-set-delivery-module', WINDOW_MS, MAX_REQUESTS)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
    const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!idToken) {
      return NextResponse.json({ error: 'Authorization required' }, { status: 401 });
    }

    let uid: string;
    let auth;
    try {
      auth = getAdminAuth();
    } catch (err) {
      console.error('Admin set-delivery-module admin init failed:', err);
      return NextResponse.json(
        { error: 'Server auth is not configured. Check FIREBASE_SERVICE_ACCOUNT_JSON in .env.local.' },
        { status: 500 }
      );
    }
    try {
      const decoded = await auth.verifyIdToken(idToken);
      uid = decoded.uid;
    } catch (err) {
      console.error('Admin set-delivery-module token verify failed:', err);
      return NextResponse.json(
        {
          error: 'Invalid or expired session. Sign out and sign back in, then try again.',
        },
        { status: 401 }
      );
    }

    const profileSnap = await getAdminDb().collection('profiles').doc(uid).get();
    const role = profileSnap.exists ? String(profileSnap.data()?.role || '').toLowerCase() : '';
    if (!profileSnap.exists || role !== 'admin') {
      return NextResponse.json({ error: 'Only platform admins can manage Delivery module' }, { status: 403 });
    }

    let body: {
      company_id?: string;
      action?: RoadMovementAction;
      trial_days?: number;
      extend_days?: number;
      job_cap?: number | null;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const companyId = typeof body.company_id === 'string' ? body.company_id.trim() : '';
    const action = body.action;
    if (!companyId) {
      return NextResponse.json({ error: 'company_id is required' }, { status: 400 });
    }
    if (
      !action ||
      !['start_trial', 'extend_trial', 'end_trial', 'convert_paid', 'cancel_paid'].includes(action)
    ) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const result = await applyRoadMovementAction({
      companyId,
      action,
      actorUid: uid,
      trialDays: body.trial_days,
      extendDays: body.extend_days,
      jobCap: body.job_cap,
      auditSource: 'platform_admin',
    });

    return NextResponse.json({
      ok: true,
      company_id: companyId,
      delivery: result.delivery,
      message: result.message,
    });
  } catch (err) {
    const status = typeof (err as { status?: number }).status === 'number' ? (err as { status: number }).status : 500;
    console.error('Admin set-delivery-module error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update Road Movement Orders' },
      { status }
    );
  }
}
