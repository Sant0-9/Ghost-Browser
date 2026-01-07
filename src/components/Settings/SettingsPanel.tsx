import { useState } from 'react';
import { 
  X, Shield, Zap, Eye, Palette,
  Download, Trash2, RotateCcw
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface SettingsPanelProps {
  onClose: () => void;
}

type SettingSection = 'protection' | 'privacy' | 'appearance' | 'advanced';

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<SettingSection>('protection');

  const sections: { id: SettingSection; label: string; icon: typeof Shield }[] = [
    { id: 'protection', label: 'Protection', icon: Shield },
    { id: 'privacy', label: 'Privacy', icon: Eye },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'advanced', label: 'Advanced', icon: Zap },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="w-[700px] h-[500px] bg-ghost-surface rounded-lg border border-ghost-border shadow-2xl flex overflow-hidden animate-slide-up">
        {/* Sidebar */}
        <div className="w-48 bg-ghost-black border-r border-ghost-border p-4 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-semibold">Settings</h2>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-ghost-surface text-ghost-text-muted hover:text-ghost-text transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="space-y-1">
            {sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
                  activeSection === id
                    ? 'bg-ghost-accent/10 text-ghost-accent'
                    : 'text-ghost-text-secondary hover:bg-ghost-surface hover:text-ghost-text'
                )}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeSection === 'protection' && <ProtectionSettings />}
          {activeSection === 'privacy' && <PrivacySettings />}
          {activeSection === 'appearance' && <AppearanceSettings />}
          {activeSection === 'advanced' && <AdvancedSettings />}
        </div>
      </div>
    </div>
  );
}

function ProtectionSettings() {
  return (
    <div className="space-y-6">
      <SectionHeader 
        title="Protection" 
        description="Configure how Ghost Browser protects you"
      />

      <SettingGroup title="Ad & Tracker Blocking">
        <Toggle 
          label="Block ads" 
          description="Remove advertisements from web pages"
          defaultChecked={true}
        />
        <Toggle 
          label="Block trackers" 
          description="Prevent tracking scripts from loading"
          defaultChecked={true}
        />
        <Toggle 
          label="Phantom mode" 
          description="Spoof ad impressions to avoid detection"
          defaultChecked={true}
        />
      </SettingGroup>

      <SettingGroup title="Script Protection">
        <Toggle 
          label="DevTools cloaking" 
          description="Hide DevTools from detection scripts"
          defaultChecked={true}
        />
        <Toggle 
          label="Debugger killer" 
          description="Neutralize debugger trap statements"
          defaultChecked={true}
        />
        <Toggle 
          label="Timer acceleration" 
          description="Speed up artificial delays and countdowns"
          defaultChecked={true}
        />
      </SettingGroup>

      <SettingGroup title="AI Protection">
        <Toggle 
          label="Script analysis" 
          description="Analyze scripts for malicious patterns"
          defaultChecked={true}
        />
        <Toggle 
          label="Phishing detection" 
          description="Warn about suspicious websites"
          defaultChecked={true}
        />
      </SettingGroup>
    </div>
  );
}

function PrivacySettings() {
  return (
    <div className="space-y-6">
      <SectionHeader 
        title="Privacy" 
        description="Control what information websites can see"
      />

      <SettingGroup title="Fingerprint Protection">
        <Toggle 
          label="Canvas spoofing" 
          description="Add noise to canvas fingerprints"
          defaultChecked={true}
        />
        <Toggle 
          label="WebGL spoofing" 
          description="Randomize WebGL renderer info"
          defaultChecked={true}
        />
        <Toggle 
          label="Audio spoofing" 
          description="Add noise to audio fingerprints"
          defaultChecked={true}
        />
        <Toggle 
          label="Font enumeration blocking" 
          description="Prevent font-based tracking"
          defaultChecked={true}
        />
      </SettingGroup>

      <SettingGroup title="Network Privacy">
        <Toggle 
          label="WebRTC blocking" 
          description="Prevent IP leaks via WebRTC"
          defaultChecked={true}
        />
        <Toggle 
          label="Referrer spoofing" 
          description="Hide where you came from"
          defaultChecked={true}
        />
        <Toggle 
          label="DNS-over-HTTPS" 
          description="Encrypt DNS queries"
          defaultChecked={true}
        />
      </SettingGroup>

      <SettingGroup title="Cookie Management">
        <Toggle 
          label="Auto-reject consent" 
          description="Automatically reject cookie popups"
          defaultChecked={true}
        />
        <Toggle 
          label="Clear on exit" 
          description="Delete cookies when browser closes"
          defaultChecked={false}
        />
      </SettingGroup>
    </div>
  );
}

function AppearanceSettings() {
  return (
    <div className="space-y-6">
      <SectionHeader 
        title="Appearance" 
        description="Customize how Ghost Browser looks"
      />

      <SettingGroup title="Theme">
        <div className="grid grid-cols-3 gap-3">
          <ThemeCard name="Midnight" colors={['#000000', '#0a0a0a', '#3b82f6']} active />
          <ThemeCard name="Ocean" colors={['#0c1929', '#0f2942', '#06b6d4']} />
          <ThemeCard name="Forest" colors={['#0a1f0a', '#143214', '#22c55e']} />
        </div>
      </SettingGroup>

      <SettingGroup title="Accent Color">
        <div className="flex gap-2">
          <ColorDot color="#3b82f6" active />
          <ColorDot color="#8b5cf6" />
          <ColorDot color="#ec4899" />
          <ColorDot color="#f59e0b" />
          <ColorDot color="#22c55e" />
          <ColorDot color="#06b6d4" />
        </div>
      </SettingGroup>

      <SettingGroup title="Interface">
        <Toggle 
          label="Compact mode" 
          description="Reduce padding and spacing"
          defaultChecked={false}
        />
        <Toggle 
          label="Show status bar" 
          description="Display protection stats at bottom"
          defaultChecked={true}
        />
      </SettingGroup>
    </div>
  );
}

function AdvancedSettings() {
  return (
    <div className="space-y-6">
      <SectionHeader 
        title="Advanced" 
        description="Advanced settings for power users"
      />

      <SettingGroup title="Developer">
        <Toggle 
          label="Enable DevTools" 
          description="Allow opening browser DevTools"
          defaultChecked={true}
        />
        <Toggle 
          label="Verbose logging" 
          description="Log protection actions to console"
          defaultChecked={false}
        />
      </SettingGroup>

      <SettingGroup title="Data">
        <div className="space-y-2">
          <button className="flex items-center gap-2 px-3 py-2 text-sm text-ghost-text-secondary hover:text-ghost-text hover:bg-ghost-elevated rounded-md transition-colors">
            <Download size={14} />
            Export settings
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-sm text-ghost-text-secondary hover:text-ghost-text hover:bg-ghost-elevated rounded-md transition-colors">
            <RotateCcw size={14} />
            Reset to defaults
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-sm text-ghost-error hover:bg-ghost-error/10 rounded-md transition-colors">
            <Trash2 size={14} />
            Clear all data
          </button>
        </div>
      </SettingGroup>
    </div>
  );
}

// Helper components
function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-ghost-text-muted">{description}</p>
    </div>
  );
}

function SettingGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-medium text-ghost-text-muted uppercase tracking-wide mb-3">
        {title}
      </h4>
      <div className="space-y-3">
        {children}
      </div>
    </div>
  );
}

interface ToggleProps {
  label: string;
  description: string;
  defaultChecked?: boolean;
}

function Toggle({ label, description, defaultChecked = false }: ToggleProps) {
  const [checked, setChecked] = useState(defaultChecked);

  return (
    <div className="flex items-center justify-between p-3 bg-ghost-elevated rounded-md">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-ghost-text-muted">{description}</div>
      </div>
      <button
        onClick={() => setChecked(!checked)}
        className={cn(
          'w-10 h-5 rounded-full transition-colors relative',
          checked ? 'bg-ghost-accent' : 'bg-ghost-border'
        )}
      >
        <div
          className={cn(
            'absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5'
          )}
        />
      </button>
    </div>
  );
}

function ThemeCard({ name, colors, active = false }: { name: string; colors: string[]; active?: boolean }) {
  return (
    <button
      className={cn(
        'p-3 rounded-md border transition-colors',
        active 
          ? 'border-ghost-accent bg-ghost-accent/5' 
          : 'border-ghost-border hover:border-ghost-border-light'
      )}
    >
      <div className="flex gap-1 mb-2">
        {colors.map((color, i) => (
          <div
            key={i}
            className="w-4 h-4 rounded-full"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <div className="text-xs font-medium">{name}</div>
    </button>
  );
}

function ColorDot({ color, active = false }: { color: string; active?: boolean }) {
  return (
    <button
      className={cn(
        'w-6 h-6 rounded-full transition-transform hover:scale-110',
        active && 'ring-2 ring-white ring-offset-2 ring-offset-ghost-surface'
      )}
      style={{ backgroundColor: color }}
    />
  );
}

