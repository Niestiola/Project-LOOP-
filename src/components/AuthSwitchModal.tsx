import { useState, type FormEvent } from 'react';
import type { User, Workspace } from '../types/loop';

interface AuthSwitchModalProps {
  isOpen: boolean;
  currentUser: User;
  workspaces: Workspace[];
  demoUsers: User[];
  onClose: () => void;
  onSwitchAccount: (userId: string) => Promise<void>;
  onLoginWithPassword: (email: string, password: string) => Promise<void>;
  onCreateWorkspace: (payload: {
    workspaceName: string;
    userName: string;
    email: string;
  }) => Promise<void>;
}

export function AuthSwitchModal({
  isOpen,
  currentUser,
  workspaces,
  demoUsers,
  onClose,
  onSwitchAccount,
  onLoginWithPassword,
  onCreateWorkspace,
}: AuthSwitchModalProps) {
  const [tab, setTab] = useState<'switch' | 'login' | 'create'>('switch');
  const [workspaceName, setWorkspaceName] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [loginEmail, setLoginEmail] = useState('elena@acmecorp.io');
  const [loginPassword, setLoginPassword] = useState('loop-demo-2026');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSwitch = async (userId: string) => {
    setLoadingId(userId);
    setErrorMsg(null);
    try {
      await onSwitchAccount(userId);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to switch session.');
    } finally {
      setLoadingId(null);
    }
  };

  const handlePasswordLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingId('login');
    setErrorMsg(null);
    try {
      await onLoginWithPassword(loginEmail, loginPassword);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoadingId(null);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingId('create');
    setErrorMsg(null);
    try {
      await onCreateWorkspace({ workspaceName, userName, email });
      setWorkspaceName('');
      setUserName('');
      setEmail('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create workspace.');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Workspace and Role Switcher"
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <h2 className="font-display text-[18px] font-bold text-on-surface">
              Authentication &amp; Multi-Tenant Workspaces
            </h2>
            <p className="text-[13px] text-secondary">
              Switch tenants or roles (Admin, Analyst, Viewer) with server-side isolation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-surface-container-low rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTab('switch');
                setErrorMsg(null);
              }}
              className={`py-2 px-2.5 rounded-md text-[12px] font-semibold transition-all whitespace-nowrap ${
                tab === 'switch'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              Demo Accounts
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
              }}
              className={`py-2 px-2.5 rounded-md text-[12px] font-semibold transition-all whitespace-nowrap ${
                tab === 'login'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              Email Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setErrorMsg(null);
              }}
              className={`py-2 px-2.5 rounded-md text-[12px] font-semibold transition-all whitespace-nowrap ${
                tab === 'create'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              Sign Up Tenant
            </button>
          </div>
        </div>

        <div className="p-6 space-y-3 max-h-[65vh] overflow-y-auto">
          {tab === 'switch' ? (
            demoUsers.map((u) => {
              const ws = workspaces.find((w) => w.id === u.workspaceId);
              const isCurrent = u.id === currentUser.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => handleSwitch(u.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-primary-fixed/40 border-primary-container'
                      : 'bg-surface-container-low border-outline-variant/20 hover:bg-surface-container'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[14px] font-bold text-on-surface">
                        {u.name}
                      </span>
                      <span
                        className={`font-metric text-[10px] px-2 py-0.5 rounded font-bold ${
                          u.role === 'ADMIN'
                            ? 'bg-primary-container text-on-primary'
                            : u.role === 'ANALYST'
                            ? 'bg-secondary-container text-on-secondary-fixed'
                            : 'bg-surface-container-high text-secondary'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <div className="text-[12px] text-secondary mt-0.5 truncate">
                      {ws?.name} · {u.email} · {u.title}
                    </div>
                  </div>
                  <span className="font-metric text-[11px] font-semibold text-primary shrink-0">
                    {loadingId === u.id ? 'Switching...' : isCurrent ? 'Active' : 'Switch →'}
                  </span>
                </button>
              );
            })
          ) : tab === 'login' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-3">
              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="elena@acmecorp.io"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px]"
                />
              </div>
              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px]"
                />
              </div>
              <div className="p-3 rounded-lg bg-surface-container-low font-metric text-[11px] text-secondary space-y-1">
                <div className="font-semibold text-on-surface">Seeded Demo Credentials:</div>
                <div>Admin: elena@acmecorp.io / loop-demo-2026</div>
                <div>Analyst: liam@acmecorp.io / loop-demo-2026</div>
                <div>Viewer: maya@acmecorp.io / loop-demo-2026</div>
                <div>Tenant 2: henrik@finova.io / loop-demo-2026</div>
              </div>
              <button
                type="submit"
                disabled={loadingId === 'login'}
                className="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold"
              >
                {loadingId === 'login' ? 'Signing In...' : 'Sign In to Workspace'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Company / Workspace Name
                </label>
                <input
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Linear Corp"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px]"
                />
              </div>
              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Your Full Name (Admin)
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g. Karri Saarinen"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px]"
                />
              </div>
              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. karri@linear.app"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px]"
                />
              </div>
              <button
                type="submit"
                disabled={loadingId === 'create'}
                className="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold"
              >
                {loadingId === 'create' ? 'Creating Workspace...' : 'Create Isolated Workspace'}
              </button>
            </form>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
