export const COMPLIANCE_TOPICS = [
  {
    slug: 'walkaround-checks',
    label: 'Walkaround checks',
    title: 'Vehicle Walkaround Checks and Defect Guidance',
    description:
      'UK guidance on vehicle walkaround checks, pre-use inspections, defect reporting, record keeping and repair close-out.',
  },
  {
    slug: 'driver-hours',
    label: 'Driver hours',
    title: 'Van Driver Hours and Working Time Guidance',
    description:
      'Plain-English UK guidance on van driver hours, GB domestic rules, working time and record-keeping responsibilities.',
  },
  {
    slug: 'mot-tax',
    label: 'MOT & tax',
    title: 'Fleet MOT and Vehicle Tax Guidance',
    description:
      'UK fleet guidance on MOT expiry dates, vehicle tax status, renewal planning and keeping roadworthiness records in view.',
  },
  {
    slug: 'legal-hse',
    label: 'Legal/HSE',
    title: 'Fleet Legal and HSE Guidance',
    description:
      'UK guidance for employers and fleet operators covering legal duties, grey fleets, company vehicles and road safety.',
  },
  {
    slug: 'fleet-costs',
    label: 'Fleet costs',
    title: 'Fleet Costs and Budget Guidance',
    description:
      'UK guidance on fuel, vehicle tax and operating-cost changes that affect small and growing fleets.',
  },
] as const;

export type ComplianceTopic = (typeof COMPLIANCE_TOPICS)[number];
export type ComplianceTopicSlug = ComplianceTopic['slug'];

export function getComplianceTopic(slug: string): ComplianceTopic | undefined {
  return COMPLIANCE_TOPICS.find((topic) => topic.slug === slug);
}

export function complianceTopicForArticle(slug: string, title: string): ComplianceTopic {
  const text = `${slug} ${title}`.toLowerCase();
  if (/hour|tachograph/.test(text)) return COMPLIANCE_TOPICS[1];
  if (/\bmot\b|road tax|tax expiry|tax reminder/.test(text)) return COMPLIANCE_TOPICS[2];
  if (/cost|fuel|expense/.test(text)) return COMPLIANCE_TOPICS[4];
  if (/walkaround|pre-use|inspection|defect|nil-defect|paper vs|paper-vs/.test(text)) {
    return COMPLIANCE_TOPICS[0];
  }
  return COMPLIANCE_TOPICS[3];
}
