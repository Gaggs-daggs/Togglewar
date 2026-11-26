# Complete Setup & Presentation Guide (Run Everything on a New Machine)

This guide walks through setting up the **entire ShipPulse + Flagsmith Experimentation stack from scratch** on a fresh laptop and running the live presentation / demo recording.

---

## Prerequisites

Make sure the presentation machine has:
- **Git**
- **Node.js 20+** and **npm** (`node -v`)
- **Docker Desktop** (or Docker Engine + `docker compose`) running — needed to host Flagsmith locally with `EXPERIMENTATION_ENABLED=true`
- *(Optional)* **Flagsmith CLI** (`npm install -g @flagsmith/cli`) and `jq` if you want to refresh results from the terminal instead of clicking **Refresh** in the Flagsmith UI.

---

## Part 1: Clone & Start Local Flagsmith

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Gaggs-daggs/Togglewar.git
   cd Togglewar
   ```

2. **Start Flagsmith (API, UI, Task Processor, and PostgreSQL Warehouse):**
   ```bash
   docker compose -f docker-compose.flagsmith.yml up -d
   ```
   > Wait ~20–30 seconds for the `migrate-db` container to finish initializing PostgreSQL. Check status with:
   > ```bash
   > docker compose -f docker-compose.flagsmith.yml ps
   > ```
   > You should see `shippulse_flagsmith_postgres`, `flagsmith`, and `flagsmith-task-processor` running (`migrate-db` will show `Exited (0)`).

3. **Create your local Flagsmith account & project:**
   - Open **http://localhost:8000** in Chrome.
   - Sign up with any local email/password (this is stored only in your local Docker Postgres).
   - Create an Organization (e.g., `Hackathon Org`) and a Project (e.g., `Hackathon Project`).
   - Go to **Development** → **SDK Keys** and copy the **Client-side Environment Key** (looks like a 22-character key, e.g., `Rssir8BLFGBWM8mG24pm7J`).

---

## Part 2: Configure the Flag, Metrics & Experiment in Flagsmith

Open **http://localhost:8000** and set up these exact identifiers (the React app and traffic simulator look for these exact names):

### 1. Create the Multivariate Feature Flag
Go to **Features** → **Create Feature**:
- **ID / Name:** `onboarding_experience`
- **Value:** `control` (string)
- **Enabled by default:** `ON`
- **Multivariate Values:** Add 1 multivariate option:
  - **Value:** `sample-workspace`
  - **Control / Default weight:** keep multivariate weight at `0%` on the base flag (the Experiment will manage the 50/50 split).

### 2. Create the Primary & Guardrail Metrics
Go to **Metrics** → **Create Metric** and create these two event metrics:

1. **Primary Goal Metric**
   - **Name:** `First Action Completed`
   - **Event Name:** `first_action_completed`
   - **Metric Type:** `Occurrence`
   - **Direction / Expectation:** `Should increase`

2. **Guardrail Metric**
   - **Name:** `Setup Abandoned`
   - **Event Name:** `setup_abandoned`
   - **Metric Type:** `Occurrence`
   - **Direction / Expectation:** `Should not increase`

### 3. Create & Start the Experiment
Go to **Experiments** → **Create Experiment**:
- **Name:** `Empty Canvas vs Interactive Sample Workspace`
- **Hypothesis:**
  `Providing new users with an interactive sample workspace (sample-workspace) instead of an empty onboarding screen (control) will increase first-action activation by at least 40% without increasing setup abandonment.`
- **Feature Flag:** `onboarding_experience`
- **Primary Metric:** `First Action Completed` (`first_action_completed`)
- **Secondary / Guardrail Metric:** `Setup Abandoned` (`setup_abandoned`)
- **Rollout Configuration:**
  - **Traffic Rollout:** `100%`
  - **Split:** `50%` `control` / `50%` `sample-workspace`
- Click **Start Experiment**.
- Copy the full browser URL of this experiment page (for example: `http://localhost:8000/project/1/environment/<YOUR_ENV_KEY>/experiments/1`).

---

## Part 3: Configure & Install the ShipPulse App

1. **Create `.env.local` from `.env.example`:**
   ```bash
   cp .env.example .env.local
   ```

2. **Edit `.env.local`** with the **Client-side Environment Key** and **Experiment Dashboard URL** you copied above:
   ```env
   VITE_FLAGSMITH_ENV_KEY=<YOUR_ENV_KEY>
   VITE_FLAGSMITH_API_URL=http://localhost:8000/api/v1/
   VITE_FLAGSMITH_EVENTS_URL=http://localhost:8000/api/
   VITE_FLAGSMITH_DASHBOARD_URL=http://localhost:8000/project/1/environment/<YOUR_ENV_KEY>/experiments/1

   FLAGSMITH_ENVIRONMENT_KEY=<YOUR_ENV_KEY>
   FLAGSMITH_API_URL=http://localhost:8000/api/v1/
   FLAGSMITH_EVENTS_URL=http://localhost:8000/api/
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

---

## Part 4: Populate 400 Realistic Sessions (Bayesian Winner Ready)

Before presenting, run the deterministic Node.js traffic simulator (`@flagsmith/nodejs`) so the Flagsmith Bayesian engine has statistically significant results ready to show:

```bash
npm run simulate
```

What this does (`scripts/simulate-traffic.mjs`):
- Evaluates `onboarding_experience` for **400 distinct identities** using `flagsmith.getExperimentFlag(...)` (emitting `$flag_exposure`).
- Simulates `control` (~22% `first_action_completed`, ~18% `setup_abandoned`) vs `sample-workspace` (~42% `first_action_completed`, ~8% `setup_abandoned`).
- Flushes all events to your local Flagsmith instance.

Now refresh the experiment results:
1. Wait **15–20 seconds** for `flagsmith-task-processor` to finish ingesting events into PostgreSQL.
2. Open your Flagsmith Experiment page (`http://localhost:8000/project/1/environment/<YOUR_ENV_KEY>/experiments/1`) and click **Refresh** in the **Results** panel.
3. Verify you see ~400 enrolled users, `sample-workspace` as the winning variation, **~+50% lift**, and **~98–99% Winner Probability Confirmed**.

> **Important:** Do **not** click **End Experiment** yet! Keep the experiment in **Running** state until the final step of your live presentation so you can demo both `control` and `sample-workspace` live.

---

## Part 5: Run the App & Deliver the Presentation

1. **Start the ShipPulse React app:**
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** in one browser tab, and keep the **Flagsmith Experiment page** open in a second tab.

2. **Presenter Flow (2–3 Minutes — see also [DEMO_SCRIPT.md](./DEMO_SCRIPT.md)):**
   - **1. Introduce the Problem (20s):**
     Show the `control` variant (`Empty Canvas`) on `http://localhost:5173`. Explain that empty "paste this API key" onboarding screens lose developers on day one.
     *(Tip: If the page opens on `sample-workspace`, click **New Visitor Session** in the bottom **Flagsmith Live Experiment Inspector** until `variant=control`, or append `?identity=demo_control_1` to the URL until you land on `control`.)*
   - **2. Show Live Flagsmith SDK Integration (35s):**
     - Point to the bottom **Flagsmith Live Experiment Inspector**: it displays the live `identity`, `onboarding_experience` flag, resolved variant, `inExperiment=true`, and `$flag_exposure` event.
     - Click **New Visitor Session** until you land on `sample-workspace`.
     - Select a service (e.g., `checkout-api`), click **Run Anomaly Diagnosis**, and show `first_action_completed` appear in real time in the Inspector's event log (and mention **Flush Events** / automatic `flushEvents()`).
   - **3. Show Flagsmith Bayesian Scorecard (40s):**
     - Click **Open Flagsmith Results** (or switch to the Flagsmith tab).
     - Highlight the **400 enrolled users**, **+50% lift** on `first_action_completed`, **~99% chance to win**, and the **guardrail metric (`setup_abandoned`)** dropping by ~49% instead of spiking.
   - **4. Ship the Winner Live (25s):**
     - Click the red **End Experiment** button in the Flagsmith UI and roll out `sample-workspace` to **100%** of users.
     - Return to `http://localhost:5173` and click **New Visitor Session** to confirm every new visitor now lands directly in `sample-workspace`.

---

## Useful Commands & Shortcuts

| Action | Command / URL |
| --- | --- |
| Start Flagsmith + Postgres | `docker compose -f docker-compose.flagsmith.yml up -d` |
| Stop Flagsmith (keep data) | `docker compose -f docker-compose.flagsmith.yml stop` |
| Reset Flagsmith DB completely | `docker compose -f docker-compose.flagsmith.yml down -v` |
| Run frontend dev server | `npm run dev` (opens `http://localhost:5173`) |
| Type-check & production build | `npm run build` |
| Simulate 400 experiment users | `npm run simulate` |
| Force a specific visitor ID | `http://localhost:5173/?identity=presenter_test_1` |

---

## Troubleshooting

- **App shows `Flagsmith connection issue` banner:**
  Make sure Docker containers are up (`docker compose -f docker-compose.flagsmith.yml ps`) and `VITE_FLAGSMITH_ENV_KEY` in `.env.local` matches the **Client-side** SDK key in Flagsmith → **SDK Keys** (not the server-side key).
- **Results show `0` users after `npm run simulate`:**
  Wait 15–20 seconds for `flagsmith-task-processor` to process the queue, then click **Refresh** in Flagsmith. Note that Flagsmith enforces a **5-minute cooldown** between manual result refreshes.
- **`New Visitor Session` stays on the same variant:**
  Because traffic is split 50/50, two consecutive random IDs have a 50% chance of hitting the same bucket. Click **New Visitor Session** 1–2 more times to see the other variant.
- **Need to re-run the demo after clicking `End Experiment`:**
  In Flagsmith → **Experiments**, create a new experiment on `onboarding_experience` (50/50 split), or reset Docker volumes (`docker compose -f docker-compose.flagsmith.yml down -v && docker compose -f docker-compose.flagsmith.yml up -d`).
