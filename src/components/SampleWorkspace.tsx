import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Zap,
  XCircle,
  GitBranch,
} from 'lucide-react';

interface SampleWorkspaceProps {
  onFirstAction: (detail: string) => void;
  onAbandon: (detail: string) => void;
  actionCompleted: boolean;
  abandoned: boolean;
}

interface SampleService {
  id: string;
  name: string;
  version: string;
  p95Ms: number;
  errorRate: string;
  deploysToday: number;
  status: 'healthy' | 'degraded';
  bars: number[];
  finding: string;
}

const SAMPLE_SERVICES: SampleService[] = [
  {
    id: 'checkout-api',
    name: 'checkout-api',
    version: 'v2.14.0',
    p95Ms: 284,
    errorRate: '1.82%',
    deploysToday: 4,
    status: 'degraded',
    bars: [28, 34, 30, 38, 42, 68, 86, 92, 88, 79],
    finding: 'N+1 tax lookup introduced in release v2.14.0 added +142ms on EU carts.',
  },
  {
    id: 'auth-edge',
    name: 'auth-edge',
    version: 'v4.3.1',
    p95Ms: 41,
    errorRate: '0.04%',
    deploysToday: 2,
    status: 'healthy',
    bars: [24, 22, 26, 25, 21, 23, 22, 24, 20, 21],
    finding: 'JWT cache hit ratio steady at 99.4% across all edge regions.',
  },
  {
    id: 'billing-worker',
    name: 'billing-worker',
    version: 'v1.19.8',
    p95Ms: 118,
    errorRate: '0.19%',
    deploysToday: 3,
    status: 'healthy',
    bars: [42, 46, 40, 39, 44, 41, 38, 40, 37, 36],
    finding: 'Stripe webhook queue draining in <180ms with zero retries.',
  },
];

export const SampleWorkspace: React.FC<SampleWorkspaceProps> = ({
  onFirstAction,
  onAbandon,
  actionCompleted,
  abandoned,
}) => {
  const [selectedId, setSelectedId] = useState<string>('checkout-api');
  const [diagnosed, setDiagnosed] = useState<string | null>(null);
  const [showConnectHint, setShowConnectHint] = useState(false);

  const selected = SAMPLE_SERVICES.find((s) => s.id === selectedId) ?? SAMPLE_SERVICES[0];

  const handleRunDiagnosis = () => {
    setDiagnosed(selected.finding);
    onFirstAction(`Ran instant anomaly diagnosis on sample service ${selected.name}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="banner banner-info" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Sparkles size={18} color="#a5b4fc" />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong>Interactive Sample Workspace</strong>
              <span className="pill treatment">Treatment · sample-workspace</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Explore live release telemetry immediately using pre-seeded production-like data, or
              connect your own repository anytime.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={() => setShowConnectHint((prev) => !prev)}
          >
            <GitBranch size={14} />
            {showConnectHint ? 'Hide Repo Setup' : 'Connect Real Repo'}
          </button>
          {!actionCompleted && !abandoned && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onAbandon('Dismissed sample workspace before running first analysis')}
            >
              <XCircle size={14} />
              Dismiss sample
            </button>
          )}
        </div>
      </div>

      {showConnectHint && (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
            Ready for real telemetry? Run one command in your service repo:
          </div>
          <pre className="code-block" style={{ margin: 0 }}>
            npx @shippulse/cli init --token sp_live_98f2a1
          </pre>
        </div>
      )}

      {actionCompleted && (
        <div className="banner banner-success" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} color="#34d399" />
            <div>
              <strong>First analysis completed!</strong>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                Event <code className="mono">first_action_completed</code> recorded in Flagsmith.
              </span>
            </div>
          </div>
        </div>
      )}

      {abandoned && !actionCompleted && (
        <div className="banner banner-warn" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color="#fbbf24" />
            <div>
              <strong>Sample workspace dismissed.</strong>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                Guardrail event <code className="mono">setup_abandoned</code> recorded.
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid-4">
        <div className="metric-card">
          <div className="metric-label">Selected Service</div>
          <div className="metric-value" style={{ fontSize: 19 }}>
            {selected.name}
          </div>
          <div className="metric-delta good mono">{selected.version}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">P95 Latency</div>
          <div className="metric-value">{selected.p95Ms} ms</div>
          <div className={`metric-delta ${selected.status === 'degraded' ? 'warn' : 'good'}`}>
            {selected.status === 'degraded' ? '+142ms vs 7d baseline' : 'Within SLO (<150ms)'}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Error Rate</div>
          <div className="metric-value">{selected.errorRate}</div>
          <div className={`metric-delta ${selected.status === 'degraded' ? 'warn' : 'good'}`}>
            {selected.status === 'degraded' ? 'Alert threshold 1.0%' : 'Healthy'}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Deploys Today</div>
          <div className="metric-value">{selected.deploysToday}</div>
          <div className="metric-delta good">Auto-instrumented</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <strong>Sample Services</strong>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Click a service to inspect</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {SAMPLE_SERVICES.map((svc) => (
              <div
                key={svc.id}
                role="button"
                tabIndex={0}
                className={`service-row ${svc.id === selected.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(svc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(svc.id);
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{svc.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }} className="mono">
                    {svc.version} · {svc.p95Ms}ms P95
                  </div>
                </div>
                <span className={`pill ${svc.status === 'degraded' ? 'control' : 'treatment'}`}>
                  {svc.status === 'degraded' ? 'Latency Spike' : 'Healthy'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={16} color="#818cf8" />
                Latency Trend ({selected.name})
              </strong>
              <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Last 10 deploys
              </span>
            </div>
            <div className="sparkbar">
              {selected.bars.map((val, idx) => (
                <span
                  key={idx}
                  style={{
                    height: `${val}%`,
                    background:
                      selected.status === 'degraded' && val > 60
                        ? '#f59e0b'
                        : 'rgba(99, 102, 241, 0.72)',
                  }}
                />
              ))}
            </div>

            <div
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 10,
                background: '#0a0d14',
                border: '1px solid var(--border)',
                fontSize: 13,
                color: diagnosed ? '#e2e8f0' : 'var(--text-muted)',
                lineHeight: 1.5,
              }}
            >
              {diagnosed ? (
                <>
                  <strong style={{ color: '#34d399' }}>Root Cause Found:</strong> {diagnosed}
                </>
              ) : (
                'Click "Run Anomaly Diagnosis" below to correlate the latest release diff with latency spikes.'
              )}
            </div>
          </div>

          <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-success" onClick={handleRunDiagnosis}>
              <Zap size={14} />
              {actionCompleted ? 'Re-run Anomaly Diagnosis' : 'Run Anomaly Diagnosis'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

