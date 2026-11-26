# ShipPulse — 2-Minute Demo Video Script

## 0:00 – 0:25 · The Problem & Hypothesis
- **Screen:** ShipPulse `control` variant (`http://localhost:5173`)
- **Talk track:** "Developer tools lose users on day one when they land on an empty 'paste this API key' screen. We tested one focused hypothesis with Flagsmith Experimentation: replacing the empty canvas (`control`) with an interactive sample workspace (`sample-workspace`) will boost first-action activation (`first_action_completed`) without increasing setup abandonment (`setup_abandoned`)."

## 0:25 – 0:55 · Live Flagsmith Integration in the App
- **Screen:** ShipPulse UI + Flagsmith Live Experiment Inspector at the bottom
- **Actions:**
  1. Point out the current `identity`, `onboarding_experience` variant (`control`), and `$flag_exposure` in the Inspector.
  2. Click **New Visitor Session** until you land on `sample-workspace`.
  3. Click a service (`checkout-api`) and click **Run Anomaly Diagnosis** → show `first_action_completed` appear in the Inspector event log.

## 0:55 – 1:35 · Flagsmith Dashboard & Bayesian Results
- **Screen:** Click **Open Flagsmith Results** (`http://localhost:8000/project/1/environment/Rssir8BLFGBWM8mG24pm7J/experiments/1`)
- **Talk track:** "Behind the scenes, we ran 400 identities through `@flagsmith/nodejs` (`getExperimentFlag` + `trackEvent`) and refreshed Flagsmith's Bayesian engine:
  - 210 users saw `control` (25.2% activation), 190 saw `sample-workspace` (37.9% activation).
  - That's a **+50.15% lift**, a **95% credible interval of +5.7% to +94.6%** (completely clear of zero), and a **98.64% chance to win** with zero quarantined identities.
  - Even better, our guardrail metric `setup_abandoned` dropped by **-49.2%**, from 17.6% down to 8.95%."

## 1:35 – 2:00 · Shipping the Winner
- **Screen:** Click **End Experiment** and roll out `sample-workspace` to 100% in the Flagsmith dashboard, then refresh ShipPulse to confirm every new visitor now lands directly in the winning sample workspace.

