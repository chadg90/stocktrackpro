/**
 * First-party dashboard product usage (no third-party cost).
 * Sends allowlisted events to a server endpoint for admin review.
 */

import { firebaseAuth } from '@/lib/firebase';
import type { UsageKind } from '@/lib/productUsageSchema';

export { TRACKED_FEATURES, TRACKED_PAGES, type UsageKind } from '@/lib/productUsageSchema';

function normalizePath(pathname: string): string {
  if (!pathname) return '/dashboard';
  let p = pathname.split('?')[0].split('#')[0];
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p.startsWith('/dashboard/fleet-report/')) return '/dashboard/fleet-report';
  return p || '/dashboard';
}

/** Platform-admin / internal ops routes — not useful product-usage signal. */
function isAdminOpsPath(pathname: string): boolean {
  const p = normalizePath(pathname);
  return p === '/dashboard/companies' || p === '/dashboard/admin' || p.startsWith('/dashboard/admin/');
}

function pageKey(pathname: string): string {
  return `page:${normalizePath(pathname)}`;
}

let lastPageKey = '';
let lastPageAt = 0;

async function writeUsage(kind: UsageKind, key: string): Promise<void> {
  const user = firebaseAuth?.currentUser;
  if (!user) return;
  if (!key || key.length > 120) return;

  const token = await user.getIdToken();
  const response = await fetch('/api/product-usage/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ kind, key }),
    cache: 'no-store',
    keepalive: true,
  });
  if (!response.ok && response.status !== 403 && response.status !== 429) {
    throw new Error(`Product usage endpoint returned ${response.status}`);
  }
}

/** Track a dashboard page view (debounced per path). */
export async function trackDashboardPageView(pathname: string): Promise<void> {
  try {
    if (!pathname.startsWith('/dashboard')) return;
    if (isAdminOpsPath(pathname)) return;
    const key = pageKey(pathname);
    const now = Date.now();
    if (key === lastPageKey && now - lastPageAt < 4000) return;
    lastPageKey = key;
    lastPageAt = now;
    await writeUsage('page_view', key);
  } catch (err) {
    console.warn('product usage page_view skipped', err);
  }
}

/** Track a named feature click. */
export async function trackFeatureClick(featureKey: string): Promise<void> {
  try {
    const raw = featureKey.startsWith('feature:') ? featureKey : `feature:${featureKey}`;
    if (!/^[a-z0-9_.:/-]+$/i.test(raw) || raw.length > 120) return;
    await writeUsage('feature_click', raw);
  } catch (err) {
    console.warn('product usage feature_click skipped', err);
  }
}
