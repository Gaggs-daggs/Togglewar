# ShipPulse — Empty Canvas vs. Interactive Sample Workspace (Flagsmith Experimentation)

**Track 01 Submission — Test Something Real**

ShipPulse is a developer release & latency telemetry workspace built to answer one high-leverage product onboarding question with **Flagsmith Experimentation**:

> **Hypothesis:** Showing new users an interactive, pre-seeded sample workspace (`sample-workspace`) on first visit instead of an empty SDK setup screen (`control`) will increase first-action activation (`first_action_completed`) by at least **40%** without increasing setup abandonment (`setup_abandoned`).

---

## Experiment Design

| Component | Configuration |
| --- | --- |
| **Multivariate Flag** | `onboarding_experience` (`control` default + keyed variant `sample-workspace`) |
| **Traffic Rollout** | `100%` of identities, split `50%` `control` / `50%` `sample-workspace` |
| **Primary Goal Metric** | `First Action Completed` — event `first_action_completed` (`occurrence`, direction `up`, expected `increase`) |
| **Guardrail Metric** | `Setup Abandoned` — event `setup_abandoned` (`occurrence`, direction `down`, expected `not_increase`) |
| **SDKs Used** | `@flagsmith/flagsmith` (`^12.4.0`) in React + `@flagsmith/nodejs` (`^9.1.0`) for traffic simulation |

---

## Verified Flagsmith Bayesian Results (400 Simulated Identities)

After running `npm run simulate` (`400` distinct user identities evaluated and flushed through `@flagsmith/nodejs`) and refreshing Flagsmith's Bayesian engine:

| Variant | Exposed Users | `first_action_completed` | Conversion Rate | `setup_abandoned` (Guardrail) | Abandonment Rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| `control` (Empty Canvas) | 210 | 53 | **25.24%** | 37 | 17.62% |
| `sample-workspace` (Treatment) | 190 | 72 | **37.89%** | 17 | **8.95%** |

### Statistical Summary (from Flagsmith API)
- **Primary Goal Lift (`sample-workspace` vs `control`):** **`+50.15%`**
- **95% Credible Interval:** **`[+5.67%, +94.63%]`** (clear of zero)
- **Chance to Win:** **`98.64%`** (above Flagsmith's 95% recommendation threshold)
- **Guardrail (`setup_abandoned`) Lift:** **`-49.22%`** (`95% CI [-76.70%, -21.74%]`, `99.98%` chance to beat control)
- **Quarantined / Excluded Identities:** **`0`**
- **Sample Ratio Mismatch (SRM):** None

**Decision:** End the experiment and roll out `sample-workspace` to 100% of users on the `onboarding_experience` flag.

---

## How Flagsmith Is Integrated

1. **Provider & Event Pipeline ([src/App.tsx](src/App.tsx)):**
   Initialises `<FlagsmithProvider>` with `enableEvents: true`, the visitor's persistent `identity`, and `eventProcessorConfig.eventsApiUrl`, flushing buffered events on page unload via `flagsmith.flushEvents()`.
2. **Automatic Exposure Tracking ([src/App.tsx](src/App.tsx)):**
   `useExperiment('onboarding_experience')` evaluates the flag for the identified visitor and emits `$flag_exposure` only when `flag.experiment?.inExperiment` is true.
3. **Variant Rendering:**
   - `control` renders [src/components/ControlEmptyCanvas.tsx](src/components/ControlEmptyCanvas.tsx) (manual SDK setup & verification ping).
   - `sample-workspace` renders [src/components/SampleWorkspace.tsx](src/components/SampleWorkspace.tsx) (pre-loaded services, latency sparkbars, and 1-click **Run Anomaly Diagnosis**).
4. **Conversion & Guardrail Tracking:**
   Calls `flagsmith.trackEvent('first_action_completed', ...)` when a user completes their first workflow, and `flagsmith.trackEvent('setup_abandoned', ...)` if they skip or dismiss onboarding.
5. **Live Experiment Inspector ([src/components/ExperimentInspector.tsx](src/components/ExperimentInspector.tsx)):**
   Shows the live visitor identity, resolved variant, `inExperiment` state, a **New Visitor Session** button (`flagsmith.identify(...)`) to test deterministic bucketing live, and a real-time log of dispatched events.

---

## Setup & Reproduction

> **Presenting or running on another machine?** Follow the full end-to-end guide in **[PRESENTATION_AND_SETUP.md](./PRESENTATION_AND_SETUP.md)** (includes local Flagsmith Docker setup via [docker-compose.flagsmith.yml](./docker-compose.flagsmith.yml), flag/metric configuration, traffic simulation, and presenter walkthrough).

### 1. Prerequisites
- Node.js 20+
- Docker Desktop (for local self-hosted Flagsmith via `docker compose -f docker-compose.flagsmith.yml up -d`) **or** a Flagsmith Cloud account with Experimentation enabled
- *(Optional)* [Flagsmith CLI v2+](https://docs.flagsmith.com/integrating-with-flagsmith/CLI)

### 2. Start Flagsmith Locally (Self-Hosted with Experimentation)
```bash
docker compose -f docker-compose.flagsmith.yml up -d
```
Then open http://localhost:8000, create a project, and copy your Client-side Environment Key.

### 3. Configure Environment Variables
```bash
cp .env.example .env.local
```
Edit `.env.local` with your Flagsmith environment key (and local API/Events URLs if self-hosting).

### 4. Install & Run the App
```bash
npm install
npm run dev
```
Open http://localhost:5173 and click **New Visitor Session** in the Flagsmith Live Experiment Inspector to test both `control` and `sample-workspace` sessions in real time.

### 5. Create Flag, Metrics & Experiment (if starting on a fresh environment)
```bash
flagsmith feature create onboarding_experience --value control --enabled
flagsmith feature variant add onboarding_experience --value sample-workspace --key sample-workspace --weight 0
```
Then create the metrics (`first_action_completed` and `setup_abandoned`) and start the experiment on `onboarding_experience` (100% rollout, 50/50 split) as documented in `flagsmith.json`.

### 6. Simulate Traffic & Refresh Results
```bash
npm run simulate
./scripts/refresh-results.sh
```
*(Note: Flagsmith enforces a 5-minute cooldown between `results/refresh/` calls.)*

### 7. Roll Out the Winner
Once your experiment reaches >95% chance to win in the Flagsmith dashboard (or via `experiments/<id>/end/` + `rollout`), update `onboarding_experience` to serve `sample-workspace` to 100% of users and clean up the losing `control` path.

