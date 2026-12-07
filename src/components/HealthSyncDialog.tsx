import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Copy,
  ExternalLink,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { GoogleHealthStatus, HealthSnapshot } from '../types';
import {
  createSampleHealthSnapshot,
  formatHealthSyncAge,
  isHealthSnapshotFresh,
  parseGoogleTakeoutCSV,
} from '../utils/healthSync';
import { ModalDialog } from './ModalDialog';

interface HealthSyncDialogProps {
  open: boolean;
  onClose: () => void;
  status: GoogleHealthStatus;
  healthData: HealthSnapshot | null;
  isSyncing: boolean;
  lastWriteStatus?: { ok: boolean; message: string; at: string } | null;
  onConnectAndSync: (clientId: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onDisconnect: () => void;
  onSetHealthData: (next: HealthSnapshot | null) => void;
  onShowToast: (msg: string) => void;
}

export function HealthSyncDialog({
  open,
  onClose,
  status,
  healthData,
  isSyncing,
  lastWriteStatus = null,
  onConnectAndSync,
  onSyncNow,
  onDisconnect,
  onSetHealthData,
  onShowToast,
}: HealthSyncDialogProps) {
  const [clientId, setClientId] = useState(status.clientId);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setClientId(status.clientId);
      setErrorMsg(null);
    }
  }, [open, status.clientId]);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://maxload.web.app';

  const syncAgeLabel = formatHealthSyncAge(healthData);
  const isFresh = isHealthSnapshotFresh(healthData, 2);

  const badgeLabel = status.connected
    ? 'Connected'
    : healthData?.source === 'sample'
    ? 'Sample preview'
    : healthData?.source === 'takeout-csv'
    ? 'Takeout CSV'
    : healthData
    ? 'Cached · Reconnect to refresh'
    : 'Not connected';

  const badgeClass = status.connected
    ? 'badge-a'
    : healthData?.source === 'sample' || (healthData && !isFresh)
    ? 'badge-amber'
    : healthData
    ? 'badge-b'
    : 'badge-neutral';

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      onShowToast('Copied Authorized JavaScript origin');
    } catch {
      onShowToast('Copy failed — select and copy manually');
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await onConnectAndSync(clientId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Health sign-in failed.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = parseGoogleTakeoutCSV(text);
      onSetHealthData(parsed);
      onShowToast('Imported Google Takeout CSV');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Google Health Sync"
      subtitle="Sync runs, steps, and finished workouts to optimize progression."
      maxWidth="md"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <span className={`badge ${badgeClass}`}>
          <Activity size={11} /> {badgeLabel}
        </span>
        {healthData && (
          <span className="quiet-meta" style={{ fontSize: 12 }}>
            {syncAgeLabel}
          </span>
        )}
      </div>

      {lastWriteStatus && (
        <div
          role={lastWriteStatus.ok ? 'status' : 'alert'}
          style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            background: lastWriteStatus.ok ? 'var(--session-a-soft)' : 'var(--danger-soft)',
            color: lastWriteStatus.ok ? 'var(--session-a)' : 'var(--danger)',
            fontSize: 12,
          }}
        >
          <strong>Last workout push:</strong> {lastWriteStatus.message} (
          {new Date(lastWriteStatus.at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          )
        </div>
      )}

      {healthData && !isFresh && (
        <div
          style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--amber-soft)',
            color: 'var(--amber)',
            fontSize: 12,
          }}
        >
          Cached data is more than 2 days old, so it is hidden from the home screen until you sync again.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--danger-soft)',
            color: 'var(--danger)',
            fontSize: 13,
          }}
        >
          {errorMsg}
        </div>
      )}

      {status.connected ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isSyncing}
            onClick={() => void onSyncNow()}
          >
            <RefreshCw size={14} />
            <span>{isSyncing ? 'Syncing…' : 'Sync Now'}</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onDisconnect}>
            <span>Disconnect</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleConnect} className="stack-gap-sm">
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700 }}>
            OAuth Client ID
            <input
              type="text"
              className="notes-input"
              placeholder="xxxx.apps.googleusercontent.com"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </label>

          <button type="submit" className="btn btn-primary btn-sm" disabled={isSyncing}>
            <span>{isSyncing ? 'Connecting…' : healthData ? 'Reconnect & Refresh Google Health' : 'Connect & Sync Google Health'}</span>
          </button>
        </form>
      )}

      <details className="cue-details">
        <summary>
          <ChevronDown size={14} />
          <span>4-Step Personal Google Cloud Setup Guide</span>
        </summary>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
          <div>
            <strong>1. Enable API:</strong> Enable <strong>Google Health API</strong> in a personal{' '}
            <a
              href="https://console.cloud.google.com/apis/library/health.googleapis.com"
              target="_blank"
              rel="noreferrer"
            >
              Google Cloud project <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
            </a>
            .
          </div>
          <div>
            <strong>2. OAuth Consent Screen:</strong> Set to <strong>External</strong> in{' '}
            <strong>Testing</strong> mode and add your own Google email under{' '}
            <strong>Test users</strong> (no verification needed).
          </div>
          <div>
            <strong>3. Scopes:</strong> Add <code>googlehealth.activity_and_fitness.readonly</code>,{' '}
            <code>googlehealth.activity_and_fitness.writeonly</code>, and{' '}
            <code>googlehealth.health_metrics_and_measurements.readonly</code>.
          </div>
          <div>
            <strong>4. Create Web OAuth Client:</strong> Add this{' '}
            <strong>Authorized JavaScript origin</strong>:
            <div className="code-copy-row" style={{ marginTop: 6 }}>
              <code>{currentOrigin}</code>
              <button
                type="button"
                className="subtle-icon-btn"
                onClick={() => void handleCopyOrigin()}
                aria-label="Copy authorized JavaScript origin"
              >
                <Copy size={13} />
              </button>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11 }}>
              If you switched URLs (e.g. to <code>https://maxload.web.app</code>), add this origin to
              your OAuth Client in Google Cloud. Synced sessions appear in Google Health under{' '}
              <strong>Strength training</strong> with exercises &amp; weights in Notes.
            </p>
          </div>
        </div>
      </details>

      <div
        style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          style={{ display: 'none' }}
          onChange={(e) => void handleFileChange(e)}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={14} />
          <span>Import Takeout CSV</span>
        </button>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {healthData ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onSetHealthData(null);
                onShowToast('Cleared local health data');
              }}
            >
              <Trash2 size={14} />
              <span>Clear Health Data</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onSetHealthData(createSampleHealthSnapshot());
                onShowToast('Loaded sample health preview');
              }}
            >
              <span>Preview Sample Data</span>
            </button>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
