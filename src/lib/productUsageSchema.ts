export type UsageKind = 'page_view' | 'feature_click';

export type UsageDefinition = {
  key: string;
  label: string;
  kind: UsageKind;
};

/** Canonical dashboard events accepted by the server-side analytics endpoint. */
export const PRODUCT_USAGE_EVENTS: readonly UsageDefinition[] = [
  { key: 'page:/dashboard', label: 'Dashboard home', kind: 'page_view' },
  { key: 'page:/dashboard/fleet', label: 'Fleet', kind: 'page_view' },
  { key: 'page:/dashboard/fleet-report', label: 'Fleet report', kind: 'page_view' },
  { key: 'page:/dashboard/mot-tax', label: 'MOT & Tax', kind: 'page_view' },
  { key: 'page:/dashboard/mileage-monitor', label: 'Mileage monitor', kind: 'page_view' },
  { key: 'page:/dashboard/defects', label: 'Defects', kind: 'page_view' },
  { key: 'page:/dashboard/inspection-proof', label: 'Inspection proof', kind: 'page_view' },
  { key: 'page:/dashboard/vehicle-reports', label: 'Vehicle reports', kind: 'page_view' },
  { key: 'page:/dashboard/history', label: 'Audit log', kind: 'page_view' },
  { key: 'page:/dashboard/team', label: 'Team', kind: 'page_view' },
  { key: 'page:/dashboard/subscription', label: 'Subscription', kind: 'page_view' },
  { key: 'page:/dashboard/support', label: 'Help', kind: 'page_view' },
  { key: 'feature:vehicle_pack_6m', label: 'Download 6 month Pack', kind: 'feature_click' },
  { key: 'feature:vehicle_pack_12m', label: 'Download 12 month Pack', kind: 'feature_click' },
  {
    key: 'feature:inspection_proof_export',
    label: 'Inspection proof export',
    kind: 'feature_click',
  },
  { key: 'feature:fleet_report_export', label: 'Fleet report export', kind: 'feature_click' },
] as const;

const EVENT_BY_KEY = new Map(PRODUCT_USAGE_EVENTS.map((event) => [event.key, event]));

export const TRACKED_PAGES = PRODUCT_USAGE_EVENTS.filter((event) => event.kind === 'page_view').map(
  ({ key, label }) => ({ key, label, path: key.replace(/^page:/, '') })
);

export const TRACKED_FEATURES = PRODUCT_USAGE_EVENTS.filter(
  (event) => event.kind === 'feature_click'
).map(({ key, label }) => ({ key, label }));

export type ProductUsageEvent = {
  kind: UsageKind;
  key: string;
};

export function parseProductUsageEvent(value: unknown): UsageDefinition | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.key !== 'string' || typeof candidate.kind !== 'string') return null;
  if (Object.keys(candidate).some((key) => key !== 'key' && key !== 'kind')) return null;

  const definition = EVENT_BY_KEY.get(candidate.key);
  if (!definition || definition.kind !== candidate.kind) return null;
  return definition;
}

export function productUsageTotalDocId(key: string): string {
  return key.replace(/[^a-zA-Z0-9._:-]+/g, '_').slice(0, 700);
}
