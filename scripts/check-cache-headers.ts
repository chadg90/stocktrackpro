const baseUrl = (process.env.CACHE_CHECK_BASE_URL || 'http://127.0.0.1:3001').replace(/\/$/, '');

const checks = [
  { path: '/', expected: ['public', 's-maxage=3600'] },
  { path: '/vehicle-walkaround-check-app/', expected: ['public', 's-maxage=3600'] },
  { path: '/vehicle-defect-reporting-software/', expected: ['public', 's-maxage=3600'] },
  { path: '/fleet-mot-tax-reminders/', expected: ['public', 's-maxage=3600'] },
  { path: '/dashboard/', expected: ['no-store'] },
  { path: '/api/contact/', expected: ['no-store'] },
] as const;

async function main() {
  let failures = 0;

  for (const check of checks) {
    const response = await fetch(`${baseUrl}${check.path}`, {
      method: 'HEAD',
      redirect: 'manual',
    });
    const cacheControl = response.headers.get('cache-control') || '';
    const missing = check.expected.filter((part) => !cacheControl.includes(part));
    if (missing.length) {
      failures += 1;
      console.error(
        `${check.path}: expected ${check.expected.join(', ')}, received "${cacheControl || '(missing)'}"`
      );
    } else {
      console.log(`${check.path}: ${cacheControl}`);
    }
  }

  if (failures) {
    process.exitCode = 1;
  } else {
    console.log(`Cache policy checks passed for ${checks.length} routes.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
