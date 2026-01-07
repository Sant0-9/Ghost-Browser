import { useState, useRef, KeyboardEvent } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  RotateCw, 
  X,
  Shield, 
  ShieldAlert,
  Lock,
  Unlock,
  Menu
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// AddressBar Component - Navigation + Protection status
// 
// Design: Pill-shaped URL bar, minimal nav buttons, protection indicators
// Performance: Simple transforms, no heavy effects
// ═══════════════════════════════════════════════════════════════════════════

interface AddressBarProps {
  url: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  isSecure: boolean;
  blockedCount: number;
  vpnConnected: boolean;
  vpnLocation?: string;
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onStop: () => void;
  onShieldClick: () => void;
  onVpnClick: () => void;
  onMenuClick: () => void;
}

export function AddressBar({
  url,
  isLoading,
  canGoBack,
  canGoForward,
  isSecure,
  blockedCount,
  vpnConnected,
  vpnLocation,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onStop,
  onShieldClick,
  onVpnClick,
  onMenuClick,
}: AddressBarProps) {
  const [inputValue, setInputValue] = useState(url);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync input with URL when not focused
  const displayValue = isFocused ? inputValue : url;

  const handleFocus = () => {
    setIsFocused(true);
    setInputValue(url === 'ghost://newtab' ? '' : url);
    // Select all on focus
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const value = inputValue.trim();
      if (value) {
        onNavigate(value);
        inputRef.current?.blur();
      }
    } else if (e.key === 'Escape') {
      setInputValue(url);
      inputRef.current?.blur();
    }
  };

  const isNewTab = url === 'ghost://newtab';

  return (
    <div 
      className="flex items-center gap-2 h-12 px-2"
      style={{ 
        background: 'var(--ghost-surface)',
        borderBottom: '1px solid var(--ghost-border)',
      }}
    >
      {/* Navigation buttons */}
      <div className="flex items-center">
        <NavButton 
          icon={<ChevronLeft size={18} />}
          onClick={onBack}
          disabled={!canGoBack}
          title="Go back"
        />
        <NavButton 
          icon={<ChevronRight size={18} />}
          onClick={onForward}
          disabled={!canGoForward}
          title="Go forward"
        />
        <NavButton 
          icon={isLoading ? <X size={16} /> : <RotateCw size={15} />}
          onClick={isLoading ? onStop : onReload}
          title={isLoading ? 'Stop' : 'Reload'}
          spin={isLoading}
        />
      </div>

      {/* URL Bar */}
      <div 
        className="url-bar flex-1"
        style={{
          borderColor: isFocused ? 'var(--ghost-accent)' : 'var(--ghost-border)',
        }}
      >
        {/* Security indicator */}
        {!isNewTab && (
          <div className="mr-2 flex items-center">
            {isSecure ? (
              <Lock size={13} className="text-[var(--ghost-success)]" />
            ) : (
              <Unlock size={13} className="text-[var(--ghost-text-muted)]" />
            )}
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          value={displayValue === 'ghost://newtab' ? '' : displayValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Search or enter URL"
          spellCheck={false}
          autoComplete="off"
        />
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-1">
        {/* Shield - Protection status */}
        <button
          className="flex items-center gap-1.5 h-7 px-2.5 rounded-full ghost-btn"
          onClick={onShieldClick}
          title={`${blockedCount} threats blocked`}
          style={{ background: 'transparent' }}
        >
          {blockedCount > 0 ? (
            <Shield size={14} className="text-[var(--ghost-success)]" />
          ) : (
            <ShieldAlert size={14} className="text-[var(--ghost-text-muted)]" />
          )}
          <span 
            className="text-[11px] font-medium"
            style={{ 
              color: blockedCount > 0 ? 'var(--ghost-success)' : 'var(--ghost-text-muted)',
              minWidth: '16px',
            }}
          >
            {blockedCount}
          </span>
        </button>

        {/* VPN status */}
        <button
          className="flex items-center gap-1.5 h-7 px-2.5 rounded-full ghost-btn"
          onClick={onVpnClick}
          title={vpnConnected ? `VPN: ${vpnLocation}` : 'VPN disconnected'}
        >
          <div 
            className="status-dot"
            style={{ 
              background: vpnConnected ? 'var(--ghost-success)' : 'var(--ghost-text-muted)',
            }}
          />
          <span 
            className="text-[11px] font-medium"
            style={{ 
              color: vpnConnected ? 'var(--ghost-success)' : 'var(--ghost-text-muted)',
            }}
          >
            VPN
          </span>
        </button>

        {/* Menu button */}
        <NavButton 
          icon={<Menu size={16} />}
          onClick={onMenuClick}
          title="Menu"
        />
      </div>
    </div>
  );
}

// Navigation button component
interface NavButtonProps {
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  spin?: boolean;
}

function NavButton({ icon, onClick, disabled, title, spin }: NavButtonProps) {
  return (
    <button
      className="ghost-btn ghost-icon-btn"
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        opacity: disabled ? 0.3 : 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      <div style={{ 
        animation: spin ? 'spin 0.8s linear infinite' : 'none',
      }}>
        {icon}
      </div>
    </button>
  );
}
