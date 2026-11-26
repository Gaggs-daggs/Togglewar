import React, { useEffect, useRef, useState } from 'react';
import flagsmith from '@flagsmith/flagsmith';
import {
  FlagsmithProvider,
  useExperiment,
  useFlagsmith,
  useFlagsmithLoading,
} from '@flagsmith/flagsmith/react';
import { Activity } from 'lucide-react';
import { ControlEmptyCanvas } from './components/ControlEmptyCanvas';
import { SampleWorkspace } from './components/SampleWorkspace';
import { ExperimentInspector } from './components/ExperimentInspector';
import {
  EXPERIMENT_FLAG_KEY,
  GOAL_EVENT_NAME,
  GUARDRAIL_EVENT_NAME,
  TelemetryEventLog,
  getFlagsmithRuntimeConfig,
} from './lib/flagsmithConfig';
import {
  generateVisitorId,
  getOrCreateVisitorId,
  saveVisitorId,
} from './lib/identity';

const runtimeConfig = getFlagsmithRuntimeConfig();

const ShipPulseWorkspace: React.FC<{
  identity: string;
  onRotateIdentity: (newId: string) => void;
}> = ({ identity, onRotateIdentity }) => {
  const fs = useFlagsmith();
  const loadingState = useFlagsmithLoading();
  const flag = useExperiment(EXPERIMENT_FLAG_KEY);

  const [actionCompleted, setActionCompleted] = useState(false);
  const [abandoned, setAbandoned] = useState(false);
  const [eventLog, setEventLog] = useState<TelemetryEventLog[]>([]);
  const lastExposureKeyRef = useRef<string | null>(null);

  const resolvedVariant =
    flag?.variant ?? (flag?.value === 'sample-workspace' ? 'sample-workspace' : 'control');
  const isTreatment = flag?.enabled && resolvedVariant === 'sample-workspace';
  const inExperiment = Boolean(flag?.experiment?.inExperiment);

  const appendLog = (event: string, detail: string) => {
    const entry: TelemetryEventLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      event,
      identity,
      variant: resolvedVariant,
      timestamp: new Date().toLocaleTimeString(),
      detail,
    };
    setEventLog((prev) => [entry, ...prev].slice(0, 20));
  };

  useEffect(() => {
    if (!flag || !inExperiment) return;
    const key = `${identity}:${resolvedVariant}`;
    if (lastExposureKeyRef.current !== key) {
      lastExposureKeyRef.current = key;
      appendLog(
        '$flag_exposure',
        `useExperiment('${EXPERIMENT_FLAG_KEY}') enrolled user into '${resolvedVariant}'`,
      );
    }
  }, [flag, inExperiment, identity, resolvedVariant]);

  useEffect(() => {
    const flushOnUnload = () => {
      void fs.flushEvents();
    };
    window.addEventListener('pagehide', flushOnUnload);
    window.addEventListener('beforeunload', flushOnUnload);
    return () => {
      window.removeEventListener('pagehide', flushOnUnload);
      window.removeEventListener('beforeunload', flushOnUnload);
    };
  }, [fs]);

  const handleFirstAction = (detail: string) => {
    fs.trackEvent(GOAL_EVENT_NAME, {
      metadata: {
        variant: resolvedVariant,
        detail,
      },
    });
    setActionCompleted(true);
    appendLog(GOAL_EVENT_NAME, detail);
    void fs.flushEvents();
  };

  const handleAbandon = (detail: string) => {
    fs.trackEvent(GUARDRAIL_EVENT_NAME, {
      metadata: {
        variant: resolvedVariant,
        detail,
      },
    });
    setAbandoned(true);
    appendLog(GUARDRAIL_EVENT_NAME, detail);
    void fs.flushEvents();
  };

  const handleNewVisitor = async () => {
    await fs.flushEvents();
    const nextId = generateVisitorId();
    saveVisitorId(nextId);
    setActionCompleted(false);
    setAbandoned(false);
    onRotateIdentity(nextId);
    await fs.identify(nextId);
  };

  const handleFlush = async () => {
    await fs.flushEvents();
    appendLog('flushEvents()', 'Flushed buffered SDK events to Flagsmith ingestion endpoint');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={18} />
          </div>
          <div>
            <div className="brand-title">ShipPulse</div>
            <div className="brand-sub">Release & Latency Telemetry · Flagsmith Experimentation</div>
          </div>
        </div>

        <div className="topbar-actions">
          <span className="pill mono">id: {identity}</span>
          <span className={`pill ${isTreatment ? 'treatment' : 'control'}`}>
            {loadingState?.isLoading
              ? 'Evaluating flag…'
              : isTreatment
                ? 'Sample Workspace'
                : 'Empty Canvas (Control)'}
          </span>
        </div>
      </header>

      {loadingState?.error && (
        <div className="banner banner-warn">
          <span>
            Flagsmith connection issue: <code className="mono">{loadingState.error.message}</code>.
            Verify <code className="mono">.env.local</code> and that Flagsmith is reachable.
          </span>
        </div>
      )}

      {loadingState?.isLoading && !flag ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading Flagsmith experiment configuration…
        </div>
      ) : isTreatment ? (
        <SampleWorkspace
          onFirstAction={handleFirstAction}
          onAbandon={handleAbandon}
          actionCompleted={actionCompleted}
          abandoned={abandoned}
        />
      ) : (
        <ControlEmptyCanvas
          onFirstAction={handleFirstAction}
          onAbandon={handleAbandon}
          actionCompleted={actionCompleted}
          abandoned={abandoned}
        />
      )}

      <ExperimentInspector
        identity={identity}
        flagName={EXPERIMENT_FLAG_KEY}
        variant={resolvedVariant}
        inExperiment={inExperiment}
        eventsEnabled={fs.eventsEnabled}
        dashboardUrl={runtimeConfig.dashboardUrl}
        events={eventLog}
        onNewVisitor={handleNewVisitor}
        onFlush={handleFlush}
      />
    </div>
  );
};

export function App() {
  const [identity, setIdentity] = useState<string>(() => getOrCreateVisitorId());

  return (
    <FlagsmithProvider
      flagsmith={flagsmith}
      options={{
        environmentID: runtimeConfig.environmentID,
        identity,
        enableEvents: true,
        ...(runtimeConfig.api ? { api: runtimeConfig.api } : {}),
        ...(runtimeConfig.eventsApiUrl
          ? {
              eventProcessorConfig: {
                eventsApiUrl: runtimeConfig.eventsApiUrl,
                flushInterval: 2000,
              },
            }
          : {}),
      }}
    >
      <ShipPulseWorkspace identity={identity} onRotateIdentity={setIdentity} />
    </FlagsmithProvider>
  );
}

export default App;

