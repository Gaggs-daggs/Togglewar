import fs from 'node:fs';
import path from 'node:path';
import { Flagsmith } from '@flagsmith/nodejs';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

// Deterministic PRNG so simulated traffic runs are reproducible
function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

loadEnvLocal();

const environmentKey =
  process.env.FLAGSMITH_ENVIRONMENT_KEY || process.env.VITE_FLAGSMITH_ENV_KEY;
const apiUrl = process.env.FLAGSMITH_API_URL || process.env.VITE_FLAGSMITH_API_URL;
const eventsApiUrl =
  process.env.FLAGSMITH_EVENTS_URL || process.env.VITE_FLAGSMITH_EVENTS_URL;

if (!environmentKey) {
  console.error('Missing FLAGSMITH_ENVIRONMENT_KEY (set in .env.local or environment).');
  process.exit(1);
}

const totalUsers = Number(process.env.SIM_USERS || 400);
const seed = Number(process.env.SIM_SEED || 20261126);
const runTag = process.env.SIM_TAG || `sim_${Date.now().toString(36)}`;
const rand = mulberry32(seed);

const flagsmith = new Flagsmith({
  environmentKey,
  enableEvents: true,
  ...(apiUrl ? { apiUrl } : {}),
  ...(eventsApiUrl ? { eventProcessorConfig: { eventsApiUrl } } : {}),
});

const stats = {
  control: { exposures: 0, conversions: 0, abandoned: 0 },
  'sample-workspace': { exposures: 0, conversions: 0, abandoned: 0 },
  outsideExperiment: 0,
};

console.log(`Simulating ${totalUsers} visitor sessions against Flagsmith (${apiUrl || 'Cloud'})...`);

for (let i = 1; i <= totalUsers; i += 1) {
  const identifier = `${runTag}_user_${String(i).padStart(4, '0')}`;
  const flag = await flagsmith.getExperimentFlag('onboarding_experience', identifier);

  if (!flag.experiment?.inExperiment) {
    stats.outsideExperiment += 1;
    continue;
  }

  const variant =
    flag.variant || (flag.value === 'sample-workspace' ? 'sample-workspace' : 'control');
  const bucket = variant === 'sample-workspace' ? 'sample-workspace' : 'control';
  stats[bucket].exposures += 1;

  // Hypothesis behavior:
  // - control (Empty Canvas): 22% complete first action, 18% abandon setup
  // - sample-workspace (Interactive Sample): 42% complete first action, 8% abandon setup
  const conversionRate = bucket === 'sample-workspace' ? 0.42 : 0.22;
  const abandonRate = bucket === 'sample-workspace' ? 0.08 : 0.18;

  if (rand() < conversionRate) {
    flagsmith.trackEvent('first_action_completed', {
      identifier,
      metadata: { source: 'traffic-simulator', variant: bucket },
    });
    stats[bucket].conversions += 1;
  } else if (rand() < abandonRate / (1 - conversionRate)) {
    flagsmith.trackEvent('setup_abandoned', {
      identifier,
      metadata: { source: 'traffic-simulator', variant: bucket },
    });
    stats[bucket].abandoned += 1;
  }

  if (i % 50 === 0) {
    await flagsmith.flushEvents();
  }
}

await flagsmith.close();

console.log('\nSimulation complete! Events flushed to Flagsmith.');
console.table({
  control: {
    ...stats.control,
    conversionRate: stats.control.exposures
      ? `${((stats.control.conversions / stats.control.exposures) * 100).toFixed(1)}%`
      : '0%',
  },
  'sample-workspace': {
    ...stats['sample-workspace'],
    conversionRate: stats['sample-workspace'].exposures
      ? `${((stats['sample-workspace'].conversions / stats['sample-workspace'].exposures) * 100).toFixed(1)}%`
      : '0%',
  },
});
if (stats.outsideExperiment > 0) {
  console.log(`Outside experiment rollout: ${stats.outsideExperiment}`);
}

