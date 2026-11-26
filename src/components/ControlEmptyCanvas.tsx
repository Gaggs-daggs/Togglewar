import React, { useState } from 'react';
import { CheckCircle2, Copy, Terminal, AlertCircle, Play } from 'lucide-react';

interface ControlEmptyCanvasProps {
  onFirstAction: (detail: string) => void;
  onAbandon: (detail: string) => void;
  actionCompleted: boolean;
  abandoned: boolean;
}

export const ControlEmptyCanvas: React.FC<ControlEmptyCanvasProps> = ({
  onFirstAction,
  onAbandon,
  actionCompleted,
  abandoned,
}) => {
  const [serviceName, setServiceName] = useState('payments-api');
  const [copied, setCopied] = useState(false);

  const snippet = `npm install @shippulse/sdk
npx shippulse init --service "${serviceName || 'my-service'}" --key sp_live_98f2a1`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleVerifyPing = (e: React.FormEvent) => {
    e.preventDefault();
    onFirstAction(`Manual SDK setup verified for ${serviceName || 'my-service'}`);
  };

  return (
    <div className="card" style={{ padding: 28 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 22,
        }}
      >
        <div>
          <span className="pill control" style={{ marginBottom: 10 }}>
            Control Variant · Empty Canvas
          </span>
          <h1 style={{ margin: '6px 0 8px', fontSize: 24, letterSpacing: '-0.02em' }}>
            Connect your first service
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 620, lineHeight: 1.55 }}>
            No telemetry has arrived yet. Configure the ShipPulse agent in your codebase and send a
            verification ping to unlock latency, error-rate, and release insights.
          </p>
        </div>

        {!actionCompleted && !abandoned && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onAbandon('Skipped manual SDK setup on empty canvas')}
          >
            <AlertCircle size={15} />
            Skip setup for now
          </button>
        )}
      </div>

      {actionCompleted && (
        <div className="banner banner-success">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} color="#34d399" />
            <div>
              <strong>First action completed!</strong>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                Event <code className="mono">first_action_completed</code> sent to Flagsmith.
              </span>
            </div>
          </div>
        </div>
      )}

      {abandoned && !actionCompleted && (
        <div className="banner banner-warn">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#fbbf24" />
            <div>
              <strong>Setup deferred.</strong>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                Guardrail event <code className="mono">setup_abandoned</code> recorded.
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="metric-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Terminal size={16} color="#94a3b8" />
            <strong>Step 1 — Install & configure SDK</strong>
          </div>
          <label
            htmlFor="service-name-input"
            style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}
          >
            Service name
          </label>
          <input
            id="service-name-input"
            className="input"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="e.g. payments-api"
            style={{ marginBottom: 12 }}
          />
          <pre className="code-block" style={{ margin: '0 0 12px' }}>
            {snippet}
          </pre>
          <button type="button" className="btn" onClick={handleCopy}>
            <Copy size={14} />
            {copied ? 'Copied snippet' : 'Copy setup command'}
          </button>
        </div>

        <form className="metric-card" onSubmit={handleVerifyPing}>
          <strong style={{ display: 'block', marginBottom: 10 }}>
            Step 2 — Verify incoming telemetry
          </strong>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Once your local service or CI job runs the command on the left, click below to check for
            your first trace and unlock the dashboard.
          </p>

          <div
            style={{
              padding: 14,
              borderRadius: 10,
              border: '1px dashed var(--border-strong)',
              background: '#0a0d14',
              marginBottom: 16,
              fontSize: 13,
              color: actionCompleted ? '#34d399' : 'var(--text-dim)',
            }}
          >
            {actionCompleted
              ? `✓ Receiving traces from ${serviceName || 'my-service'} (12ms P95)`
              : 'Waiting for first heartbeat from your environment…'}
          </div>

          <button type="submit" className="btn btn-primary" disabled={actionCompleted}>
            <Play size={14} />
            {actionCompleted ? 'Telemetry Connected' : 'Verify First Ping'}
          </button>
        </form>
      </div>
    </div>
  );
};

