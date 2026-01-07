import { Shield, Zap } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// StatusBar - Bottom status bar with protection stats
// 
// Design: Minimal, informative, doesn't compete for attention
// Performance: Static content, no animations
// ═══════════════════════════════════════════════════════════════════════════

interface StatusBarProps {
  protectionEnabled: boolean;
  blockedCount: number;
  vpnConnected: boolean;
  vpnLocation?: string;
  ping?: number;
}

export function StatusBar({
  protectionEnabled,
  blockedCount,
  vpnConnected,
  vpnLocation,
  ping,
}: StatusBarProps) {
  return (
    <div 
      className="h-6 flex items-center justify-between px-3 select-none"
      style={{ 
        background: 'var(--ghost-black)',
        borderTop: '1px solid var(--ghost-border)',
        fontSize: '10px',
        color: 'var(--ghost-text-muted)',
        letterSpacing: '-0.01em',
      }}
    >
      {/* Left section - Protection status */}
      <div className="flex items-center gap-4">
        {/* Protection indicator */}
        <div className="flex items-center gap-1.5">
          <div 
            className="status-dot"
            style={{ 
              width: '5px', 
              height: '5px',
              background: protectionEnabled ? 'var(--ghost-success)' : 'var(--ghost-text-muted)',
            }}
          />
          <span style={{ color: protectionEnabled ? 'var(--ghost-success)' : 'var(--ghost-text-muted)' }}>
            {protectionEnabled ? 'Protected' : 'Unprotected'}
          </span>
        </div>

        {/* Blocked count */}
        <div className="flex items-center gap-1.5">
          <Shield size={10} className="opacity-70" />
          <span>{blockedCount.toLocaleString()} blocked</span>
        </div>

        {/* VPN status */}
        {vpnConnected && vpnLocation && (
          <div className="flex items-center gap-1.5" style={{ color: 'var(--ghost-accent)' }}>
            <Zap size={10} />
            <span>VPN: {vpnLocation}</span>
            {ping && <span className="opacity-60">• {ping}ms</span>}
          </div>
        )}
      </div>

      {/* Right section - Branding */}
      <div className="flex items-center gap-2">
        <span style={{ color: 'var(--ghost-text-muted)', opacity: 0.5 }}>
          Ghost Browser
        </span>
      </div>
    </div>
  );
}
