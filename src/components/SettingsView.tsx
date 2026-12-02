import { useState, type FormEvent } from 'react';
import type { ChannelId, IntegrationConnector, Role, User, Workspace } from '../types/loop';

interface SettingsViewProps {
  workspace: Workspace;
  currentUser: User;
  members: User[];
  connectors: IntegrationConnector[];
  onToggleConnector: (id: ChannelId, enabled: boolean) => Promise<void>;
  onSyncConnector: (id: ChannelId) => Promise<void>;
  onUpdateThreshold: (thresholdPct: number) => Promise<void>;
  onUpdateMemberRole: (memberId: string, role: Role) => Promise<void>;
  onInviteMember: (payload: {
    name: string;
    email: string;
    title: string;
    role: Role;
  }) => Promise<void>;
  onOpenWorkspaceModal: () => void;
}

export function SettingsView({
  workspace,
  currentUser,
  members,
  connectors,
  onToggleConnector,
  onSyncConnector,
  onUpdateThreshold,
  onUpdateMemberRole,
  onInviteMember,
  onOpenWorkspaceModal,
}: SettingsViewProps) {
  const [threshold, setThreshold] = useState(workspace.alertThresholdPct);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [syncingId, setSyncingId] = useState<ChannelId | null>(null);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteTitle, setInviteTitle] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('ANALYST');
  const [inviting, setInviting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleThresholdSave = async () => {
    setSavingThreshold(true);
    setErrorMsg(null);
    try {
      await onUpdateThreshold(threshold);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update threshold.');
    } finally {
      setSavingThreshold(false);
    }
  };

  const handleSync = async (id: ChannelId) => {
    setSyncingId(id);
    setErrorMsg(null);
    try {
      await onSyncConnector(id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingId(null);
    }
  };

  const handleToggle = async (id: ChannelId, enabled: boolean) => {
    setErrorMsg(null);
    try {
      await onToggleConnector(id, enabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Permission denied.');
    }
  };

  const handleRoleChange = async (memberId: string, role: Role) => {
    setErrorMsg(null);
    try {
      await onUpdateMemberRole(memberId, role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update member role.');
    }
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    setInviting(true);
    setErrorMsg(null);
    try {
      await onInviteMember({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        title: inviteTitle.trim() || 'Product Team',
        role: inviteRole,
      });
      setInviteName('');
      setInviteEmail('');
      setInviteTitle('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to invite teammate.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="px-4 lg:px-6 py-6 max-w-[1100px] w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] font-bold text-on-surface tracking-tight">
            Workspace Settings
          </h2>
          <p className="text-[14px] text-secondary">
            Manage omnichannel connectors, anomaly alert thresholds, and RBAC team permissions for{' '}
            <strong className="text-on-surface">{workspace.name}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenWorkspaceModal}
          className="h-10 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 hover:bg-surface-container-low text-on-surface text-[13px] font-medium flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">
            switch_account
          </span>
          <span>Switch Account / Tenant</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px] flex items-start gap-2">
          <span className="material-symbols-outlined text-[18px] shrink-0">gpp_maybe</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Omnichannel Connectors */}
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="font-display text-[17px] font-semibold text-on-surface">
            Omnichannel Ingestion Connectors
          </h3>
          <p className="text-[13px] text-secondary">
            Enable simulated streams and pull fresh customer signals into {workspace.name}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {connectors.map((conn) => (
            <div
              key={conn.id}
              className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-display text-[15px] font-bold text-on-surface">
                    {conn.name}
                  </div>
                  <p className="text-[12px] text-secondary mt-0.5">{conn.description}</p>
                </div>
                <label className="inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={conn.enabled}
                    onChange={(e) => void handleToggle(conn.id, e.target.checked)}
                    className="w-4 h-4 accent-primary-container"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-metric text-[11px] text-secondary tabular-nums">
                  {conn.ingestedCount} signals ingested
                </span>
                <button
                  type="button"
                  disabled={!conn.enabled || syncingId === conn.id}
                  onClick={() => void handleSync(conn.id)}
                  className="h-8 px-3 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-primary text-[12px] font-semibold shadow-xs disabled:opacity-40"
                >
                  {syncingId === conn.id ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Anomaly Detection Threshold */}
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-[17px] font-semibold text-on-surface">
              Spike Alert Sensitivity
            </h3>
            <p className="text-[13px] text-secondary">
              Flag urgent theme spikes automatically when week-over-week volume rises above
              threshold.
            </p>
          </div>
          <span className="font-metric text-[18px] font-bold text-primary tabular-nums">
            +{threshold}% WoW
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-primary-container"
          />
          <button
            type="button"
            disabled={savingThreshold}
            onClick={handleThresholdSave}
            className="h-9 px-4 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[12px] font-semibold whitespace-nowrap shrink-0"
          >
            {savingThreshold ? 'Saving...' : 'Save Threshold'}
          </button>
        </div>
      </section>

      {/* Team Members & RBAC */}
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[17px] font-semibold text-on-surface">
              Team Members &amp; Role-Based Access Control
            </h3>
            <p className="text-[13px] text-secondary">
              Signed in as <strong className="text-on-surface">{currentUser.name}</strong> (
              {currentUser.role}). Only Admins can invite teammates or modify roles.
            </p>
          </div>
        </div>

        {/* Invite Teammate Form */}
        <form
          onSubmit={handleInviteSubmit}
          className="p-3.5 rounded-xl bg-surface-container-low grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-3">
            <label className="block font-metric text-[10px] uppercase text-secondary mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Devon Brooks"
              className="w-full h-9 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-[13px]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-metric text-[10px] uppercase text-secondary mb-1">
              Work Email
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="devon@acmecorp.io"
              className="w-full h-9 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-[13px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-metric text-[10px] uppercase text-secondary mb-1">
              Title
            </label>
            <input
              type="text"
              value={inviteTitle}
              onChange={(e) => setInviteTitle(e.target.value)}
              placeholder="PM / Support"
              className="w-full h-9 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-[13px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-metric text-[10px] uppercase text-secondary mb-1">
              Role
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
              className="w-full h-9 px-2 rounded-lg bg-surface-container-lowest border border-outline-variant/30 font-metric text-[11px] font-semibold"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="ANALYST">ANALYST</option>
              <option value="VIEWER">VIEWER</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={inviting}
              className="w-full h-9 px-3 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[12px] font-semibold whitespace-nowrap"
            >
              {inviting ? 'Inviting...' : 'Invite Member'}
            </button>
          </div>
        </form>

        <div className="divide-y divide-outline-variant/20">
          {members.map((m) => (
            <div
              key={m.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="text-[14px] font-semibold text-on-surface">
                  {m.name}{' '}
                  {m.id === currentUser.id && (
                    <span className="font-metric text-[10px] text-primary uppercase ml-1">
                      (You)
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-secondary">
                  {m.email} · {m.title}
                </div>
              </div>

              <select
                value={m.role}
                onChange={(e) => void handleRoleChange(m.id, e.target.value as Role)}
                className="h-9 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 font-metric text-[11px] font-semibold text-on-surface cursor-pointer"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="ANALYST">ANALYST</option>
                <option value="VIEWER">VIEWER</option>
              </select>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
