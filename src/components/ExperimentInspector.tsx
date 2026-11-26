import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FlaskConical,
  RefreshCw,
  Send,
} from 'lucide-react';
import { TelemetryEventLog } from '../lib/flagsmithConfig';

interface ExperimentInspectorProps {
  identity: string;
  flagName: string;
  variant: string;
  inExperiment: boolean;
  eventsEnabled: boolean;
  dashboardUrl: string;
  events: TelemetryEventLog[];
  onNewVisitor: () => void;
  onFlush: () => Promise<void>;
}

export const ExperimentInspector: React.FC<ExperimentInspectorProps> = ({
  identity,
  flagName,
  variant,
  inExperiment,
  eventsEnabled,
  dashboardUrl,
  events,
  onNewVisitor,
  onFlush,
}) => {
  const [open, setOpen] = useState(true);
  const [flushing, setFlushing] = useState(false);

  const handleFlush = async () => {
    setFlushing(true);
    try {
      await onFlush();
    } finally {
      setFlushing(false);
    }
  };

  return (
    <section className="inspector" aria-label="Flagsmith Experiment Inspector">
      <div className="inspector-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <FlaskConical size={16} color="#818cf8" />
          <strong style={{ fontSize: 13 }}>Flagsmith Live Experiment Inspector</strong>
          <span className="pill live mono">{flagName}</span>
          <span className={`pill mono ${variant === 'sample-workspace' ? 'treatment' : 'control'}`}>
            variant={variant}
          </span>
          <span className="pill mono">
            inExperiment={String(inExperiment)} · events={String(eventsEnabled)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={onNewVisitor}>
            <RefreshCw size={13} />
            New Visitor Session
          </button>
          <button type="button" className="btn" onClick={handleFlush} disabled={flushing}>
            <Send size={13} />
            {flushing ? 'Flushing…' : 'Flush Events'}
          </button>
          <a
            className="btn"
            href={dashboardUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open Flagsmith Results
            <ExternalLink size={13} />
          </a>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Collapse inspector' : 'Expand inspector'}
          >
            {open ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="inspector-body">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 12,
              fontSize: 12,
              color: 'var(--text-muted)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              Current Identity: <code className="mono">{identity}</code>
            </div>
            <div>
              Hypothesis: <strong>sample-workspace</strong> increases{' '}
              <code className="mono">first_action_completed</code> vs{' '}
              <strong>control</strong> without raising <code className="mono">setup_abandoned</code>
            </div>
          </div>

          <div className="event-list">
            {events.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                Waiting for SDK exposure & conversion events…
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="event-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      className={`pill mono ${
                        ev.event === 'first_action_completed'
                          ? 'treatment'
                          : ev.event === 'setup_abandoned'
                            ? 'control'
                            : 'live'
                      }`}
                    >
                      {ev.event}
                    </span>
                    <span style={{ color: 'var(--text)' }}>{ev.detail}</span>
                  </div>
                  <span className="mono" style={{ color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                    {ev.identity} · {ev.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
};

