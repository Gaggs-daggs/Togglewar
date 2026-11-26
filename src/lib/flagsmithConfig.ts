export const EXPERIMENT_FLAG_KEY = 'onboarding_experience';
export const GOAL_EVENT_NAME = 'first_action_completed';
export const GUARDRAIL_EVENT_NAME = 'setup_abandoned';

export interface TelemetryEventLog {
  id: string;
  event: string;
  identity: string;
  variant: string;
  timestamp: string;
  detail: string;
}

export function getFlagsmithRuntimeConfig() {
  const environmentID =
    import.meta.env.VITE_FLAGSMITH_ENV_KEY || 'Rssir8BLFGBWM8mG24pm7J';
  const api = import.meta.env.VITE_FLAGSMITH_API_URL || undefined;
  const eventsApiUrl = import.meta.env.VITE_FLAGSMITH_EVENTS_URL || undefined;
  const dashboardUrl =
    import.meta.env.VITE_FLAGSMITH_DASHBOARD_URL ||
    `http://localhost:8000/project/1/environment/${environmentID}/experiments/1`;

  return {
    environmentID,
    api,
    eventsApiUrl,
    dashboardUrl,
  };
}

