import { 
  ShieldCheck, 
  ShieldX,
  Ban, 
  Eye, 
  Fingerprint,
  Cookie,
  Radio,
  X
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// ShieldOverlay - Protection dashboard popup
// 
// Design: Card with real-time stats, toggle controls
// Performance: Entrance animation only, no continuous updates
// ═══════════════════════════════════════════════════════════════════════════

interface ProtectionStats {
  adsBlocked: number;
  trackersBlocked: number;
  scriptsAnalyzed: number;
  fingerprintProtected: boolean;
  webrtcBlocked: boolean;
  cookiesAutoRejected: number;
}

interface ShieldOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  stats: ProtectionStats;
  protectionEnabled: boolean;
  onToggleProtection: () => void;
}

export function ShieldOverlay({
  isOpen,
  onClose,
  stats,
  protectionEnabled,
  onToggleProtection,
}: ShieldOverlayProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop - click to close */}
      <div 
        className="fixed inset-0 z-40"
        onClick={onClose}
      />
      
      {/* Panel */}
      <div 
        className="fixed top-14 right-2 z-50 w-72 animate-slide-down"
        style={{
          background: 'var(--ghost-surface)',
          border: '1px solid var(--ghost-border)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between p-4"
          style={{ borderBottom: '1px solid var(--ghost-border)' }}
        >
          <div className="flex items-center gap-2">
            {protectionEnabled ? (
              <ShieldCheck size={18} className="text-[var(--ghost-success)]" />
            ) : (
              <ShieldX size={18} className="text-[var(--ghost-error)]" />
            )}
            <span className="font-medium text-sm">
              {protectionEnabled ? 'Protection Active' : 'Protection Off'}
            </span>
          </div>
          <button
            className="ghost-btn ghost-icon-btn"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>

        {/* Stats grid */}
        <div className="p-4 grid grid-cols-2 gap-3">
          <StatCard
            icon={<Ban size={14} />}
            label="Ads Blocked"
            value={stats.adsBlocked}
            color="var(--ghost-success)"
          />
          <StatCard
            icon={<Eye size={14} />}
            label="Trackers Blocked"
            value={stats.trackersBlocked}
            color="var(--ghost-accent)"
          />
          <StatCard
            icon={<Cookie size={14} />}
            label="Cookies Rejected"
            value={stats.cookiesAutoRejected}
            color="var(--ghost-warning)"
          />
          <StatCard
            icon={<Fingerprint size={14} />}
            label="Scripts Analyzed"
            value={stats.scriptsAnalyzed}
            color="var(--ghost-info)"
          />
        </div>

        {/* Protection toggles */}
        <div 
          className="p-4 space-y-3"
          style={{ borderTop: '1px solid var(--ghost-border)' }}
        >
          <ProtectionToggle
            icon={<Fingerprint size={14} />}
            label="Fingerprint Protection"
            enabled={stats.fingerprintProtected}
            onChange={() => {}}
          />
          <ProtectionToggle
            icon={<Radio size={14} />}
            label="WebRTC Leak Protection"
            enabled={stats.webrtcBlocked}
            onChange={() => {}}
          />
        </div>

        {/* Master toggle */}
        <div 
          className="p-4"
          style={{ borderTop: '1px solid var(--ghost-border)' }}
        >
          <button
            className="w-full h-9 rounded-lg text-sm font-medium transition-colors"
            style={{
              background: protectionEnabled 
                ? 'var(--ghost-error)' 
                : 'var(--ghost-success)',
              color: 'white',
            }}
            onClick={onToggleProtection}
          >
            {protectionEnabled ? 'Disable Protection' : 'Enable Protection'}
          </button>
        </div>
      </div>
    </>
  );
}

// Stat card component
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}

function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <div 
      className="p-3 rounded-lg"
      style={{ background: 'var(--ghost-elevated)' }}
    >
      <div className="flex items-center gap-1.5 mb-1" style={{ color }}>
        {icon}
        <span className="text-[10px] uppercase tracking-wide opacity-80">
          {label}
        </span>
      </div>
      <div 
        className="text-xl font-semibold tabular-nums"
        style={{ color: 'var(--ghost-text)' }}
      >
        {value.toLocaleString()}
      </div>
    </div>
  );
}

// Protection toggle component
interface ProtectionToggleProps {
  icon: React.ReactNode;
  label: string;
  enabled: boolean;
  onChange: () => void;
}

function ProtectionToggle({ icon, label, enabled, onChange }: ProtectionToggleProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span style={{ color: enabled ? 'var(--ghost-success)' : 'var(--ghost-text-muted)' }}>
          {icon}
        </span>
        <span className="text-xs" style={{ color: 'var(--ghost-text-secondary)' }}>
          {label}
        </span>
      </div>
      <button
        className="w-8 h-5 rounded-full relative transition-colors"
        style={{
          background: enabled ? 'var(--ghost-success)' : 'var(--ghost-border)',
        }}
        onClick={onChange}
      >
        <div 
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform"
          style={{
            left: '2px',
            transform: enabled ? 'translateX(12px)' : 'translateX(0)',
          }}
        />
      </button>
    </div>
  );
}
