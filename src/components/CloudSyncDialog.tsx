import { Cloud, LogOut } from 'lucide-react';
import { CloudSyncState } from '../utils/cloudSync';
import { ModalDialog } from './ModalDialog';

interface CloudSyncDialogProps {
  open: boolean;
  onClose: () => void;
  user: { email: string | null; displayName: string | null } | null;
  syncState: CloudSyncState;
  syncError: string | null;
  entriesCount: number;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function CloudSyncDialog({
  open,
  onClose,
  user,
  syncState,
  syncError,
  entriesCount,
  isSigningIn,
  onSignIn,
  onSignOut,
}: CloudSyncDialogProps) {
  const statusLabel =
    syncState === 'syncing'
      ? 'Syncing…'
      : syncState === 'error'
      ? 'Sync error'
      : 'Synced';

  const statusBadgeClass =
    syncState === 'error'
      ? 'badge badge-amber'
      : syncState === 'syncing'
      ? 'badge badge-neutral'
      : 'badge badge-a';

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Cloud Sync"
      subtitle={
        user
          ? 'Your workouts, working weights, and levels sync automatically across devices.'
          : 'Back up and sync your workouts across every device with your Google account.'
      }
      maxWidth="sm"
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      }
    >
      {!user ? (
        <div className="stack-gap-sm">
          <p className="section-desc" style={{ margin: 0 }}>
            Sign in once with Google to sync your workout log, dial weights, and progression
            levels across your phone and computer. Existing workouts on this device merge
            automatically.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isSigningIn}
            onClick={() => void onSignIn()}
          >
            <Cloud size={15} />
            <span>{isSigningIn ? 'Signing in…' : 'Continue with Google'}</span>
          </button>
        </div>
      ) : (
        <div className="stack-gap-sm">
          <div className="clean-list">
            <div className="clean-list-row is-static">
              <div className="clean-list-left">
                <span className="clean-list-title">{user.displayName || 'Google Account'}</span>
                <span className="clean-list-sub">{user.email || 'Signed in'}</span>
              </div>
              <span className={statusBadgeClass}>{statusLabel}</span>
            </div>

            <div className="clean-list-row is-static">
              <span className="clean-list-title">Workout entries synced</span>
              <span className="clean-list-meta tabular-nums">{entriesCount}</span>
            </div>
          </div>

          {syncState === 'error' && syncError && (
            <p
              style={{
                margin: 0,
                fontSize: 12,
                color: 'var(--danger)',
                wordBreak: 'break-word',
              }}
            >
              {syncError}
            </p>
          )}

          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void onSignOut()}
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
