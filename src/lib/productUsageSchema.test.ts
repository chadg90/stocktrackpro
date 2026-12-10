import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseProductUsageEvent,
  productUsageTotalDocId,
} from './productUsageSchema';

test('accepts only known events with the matching kind', () => {
  assert.deepEqual(parseProductUsageEvent({ kind: 'page_view', key: 'page:/dashboard' }), {
    kind: 'page_view',
    key: 'page:/dashboard',
    label: 'Dashboard home',
  });
  assert.deepEqual(
    parseProductUsageEvent({
      kind: 'feature_click',
      key: 'feature:fleet_report_export',
    }),
    {
      kind: 'feature_click',
      key: 'feature:fleet_report_export',
      label: 'Fleet report export',
    }
  );
});

test('rejects unknown, mismatched and over-posted events', () => {
  assert.equal(parseProductUsageEvent({ kind: 'page_view', key: 'page:/dashboard/unknown' }), null);
  assert.equal(
    parseProductUsageEvent({ kind: 'feature_click', key: 'page:/dashboard' }),
    null
  );
  assert.equal(
    parseProductUsageEvent({
      kind: 'page_view',
      key: 'page:/dashboard',
      count: 1000000,
    }),
    null
  );
  assert.equal(parseProductUsageEvent(null), null);
});

test('creates a stable Firestore document id from an allowlisted key', () => {
  assert.equal(productUsageTotalDocId('page:/dashboard'), 'page:_dashboard');
});
