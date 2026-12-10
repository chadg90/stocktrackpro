import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase-admin';
import {
  parseProductUsageEvent,
  productUsageTotalDocId,
} from '@/lib/productUsageSchema';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_REQUESTS = 300;
const USER_MAX_REQUESTS = 180;
const COMPANY_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function isActiveCompany(data: Record<string, unknown>): boolean {
  if (data.legacy === true) return true;
  const status = data.subscription_status;
  if (status === 'trial' || status === 'trialing') return true;
  if (status === 'active' && data.subscription_type !== 'promotional') return true;

  if (
    status !== 'active' ||
    data.subscription_type !== 'promotional' ||
    data.promo_schema_version !== 2 ||
    data.promo_vehicle_limit !== 10
  ) {
    return false;
  }

  const expiry = data.subscription_expiry_date as { toMillis?: () => number } | null | undefined;
  return Boolean(expiry && typeof expiry.toMillis === 'function' && expiry.toMillis() >= Date.now());
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!rateLimit(ip, 'product-usage-ip', WINDOW_MS, IP_MAX_REQUESTS)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (contentLength > 512) {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
    }

    const authHeader = request.headers.get('authorization');
    const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!idToken) {
      return NextResponse.json({ error: 'Authorization required' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(idToken);
    if (!rateLimit(decoded.uid, 'product-usage-user', WINDOW_MS, USER_MAX_REQUESTS)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const event = parseProductUsageEvent(await request.json());
    if (!event) {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
    }

    const db = getAdminDb();
    const profileSnap = await db.doc(`profiles/${decoded.uid}`).get();
    const profile = profileSnap.data();
    const role = profile?.role;
    const companyId = typeof profile?.company_id === 'string' ? profile.company_id : '';
    if (
      !profileSnap.exists ||
      !['admin', 'manager', 'Manager'].includes(role) ||
      !COMPANY_ID_PATTERN.test(companyId)
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const companySnap = await db.doc(`companies/${companyId}`).get();
    if (!companySnap.exists || !isActiveCompany((companySnap.data() || {}) as Record<string, unknown>)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const dayId = new Date().toISOString().slice(0, 10);
    const countField = event.kind === 'page_view' ? 'views' : 'checks';
    const batch = db.batch();

    batch.set(
      db.doc(`product_usage_daily/${dayId}`),
      {
        date: dayId,
        counts: { [event.key]: FieldValue.increment(1) },
        updated_at: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    batch.set(
      db.doc(`product_usage_totals/${productUsageTotalDocId(event.key)}`),
      {
        key: event.key,
        kind: event.kind,
        label: event.label,
        count: FieldValue.increment(1),
        last_seen: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    batch.set(
      db.doc(`product_usage_by_company/${companyId}`),
      {
        company_id: companyId,
        [countField]: FieldValue.increment(1),
        last_seen: FieldValue.serverTimestamp(),
        updated_at: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
    }
    console.error('Product usage tracking failed:', error);
    return NextResponse.json({ error: 'Unable to record event' }, { status: 500 });
  }
}
