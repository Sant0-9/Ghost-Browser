# Ghost Browser - Technical Specification

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              GHOST BROWSER                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐         │
│  │   RUST CORE     │    │  ELECTRON MAIN  │    │  REACT RENDERER │         │
│  │   (Native)      │◄──►│   (Node.js)     │◄──►│   (Chromium)    │         │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘         │
│         │                       │                       │                   │
│         │                       │                       │                   │
│  ┌──────▼──────┐         ┌──────▼──────┐        ┌──────▼──────┐            │
│  │ Ad Blocker  │         │   Storage   │        │     UI      │            │
│  │ Fingerprint │         │   History   │        │   Components│            │
│  │ DNS-over-H  │         │  Downloads  │        │    Stores   │            │
│  │ VPN Client  │         │  Sessions   │        │             │            │
│  │ LLM Engine  │         │  IPC Bridge │        │             │            │
│  └─────────────┘         └─────────────┘        └─────────────┘            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 2. Component Inventory

### 2.1 Rust Core (ghost-core)

| Module | Purpose | Dependencies | Status |
|--------|---------|--------------|--------|
| `lib.rs` | Entry point, NAPI exports | napi-rs | Scaffolded |
| `ad_blocker.rs` | URL/request filtering | adblock-rust | Scaffolded |
| `fingerprint.rs` | Browser fingerprint generation | rand, ring | Scaffolded |
| `dns.rs` | DNS-over-HTTPS resolver | trust-dns, reqwest | Scaffolded |
| `network.rs` | Request interception | url | Scaffolded |
| `protection.rs` | Injection script generation | - | Scaffolded |
| `llm.rs` | Script analysis | regex | Stub only |
| `vpn/wireguard.rs` | WireGuard tunnel | boringtun | NOT STARTED |
| `vpn/tunnel.rs` | TUN interface | tun-tap | NOT STARTED |
| `llm/inference.rs` | Local LLM | llama-cpp-rs | NOT STARTED |

### 2.2 Electron Main Process

| Module | Purpose | Status |
|--------|---------|--------|
| `main.ts` | Window, app lifecycle | Partial |
| `preload.ts` | Context bridge | Minimal |
| `rust-bridge.ts` | Rust FFI wrapper | NOT STARTED |
| `storage.ts` | Persistent storage | NOT STARTED |
| `history.ts` | History database | NOT STARTED |
| `downloads.ts` | Download manager | NOT STARTED |
| `sessions.ts` | Container sessions | NOT STARTED |
| `context-menu.ts` | Right-click menus | NOT STARTED |
| `shortcuts.ts` | Keyboard bindings | NOT STARTED |
| `permissions.ts` | Permission prompts | NOT STARTED |
| `certificates.ts` | SSL handling | NOT STARTED |
| `autoupdate.ts` | Self-updater | NOT STARTED |

### 2.3 React Renderer

| Component | Purpose | Status |
|-----------|---------|--------|
| `App.tsx` | Main shell | Done |
| `TabBar.tsx` | Tab management | Done |
| `AddressBar.tsx` | Navigation | Done |
| `NewTabPage.tsx` | Start page | Done |
| `StatusBar.tsx` | Bottom status | Done |
| `ShieldOverlay.tsx` | Protection stats | Done (fake data) |
| `VPNPanel.tsx` | VPN controls | Done (UI only) |
| `SettingsPanel.tsx` | Settings | Scaffolded |
| `DownloadsPanel.tsx` | Downloads | NOT STARTED |
| `HistoryPanel.tsx` | History | NOT STARTED |
| `BookmarksPanel.tsx` | Bookmarks | NOT STARTED |
| `FindBar.tsx` | Find in page | NOT STARTED |
| `ContainerPicker.tsx` | Container selection | NOT STARTED |
| `PermissionPrompt.tsx` | Permission dialogs | NOT STARTED |
| `ContextMenu.tsx` | Right-click menu | NOT STARTED |

### 2.4 Injection Scripts

| Script | Purpose | Status |
|--------|---------|--------|
| `index.js` | Combined loader | Done |
| `devtools-cloak.js` | Hide DevTools | Done |
| `debugger-killer.js` | Remove debugger | Done |
| `fingerprint-spoof.js` | Randomize fingerprint | Done |
| `wall-breaker.js` | Remove overlays | Done |
| `ad-phantom.js` | Ad handling | Done |
| `timer-accelerator.js` | Speed up timers | Done |
| `consent-rejecter.js` | Cookie popups | Done |

## 3. Data Models

### 3.1 Tab
```typescript
interface Tab {
  id: string;
  url: string;
  title: string;
  favicon: string | null;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  containerId: string;
  sessionId: string;
  zoomLevel: number;
  isAudible: boolean;
  isMuted: boolean;
  isPinned: boolean;
  createdAt: number;
  lastAccessedAt: number;
}
```

### 3.2 Container
```typescript
interface Container {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
  rules: ContainerRule[];
  createdAt: number;
}

interface ContainerRule {
  id: string;
  pattern: string;        // "*.amazon.com", "github.com"
  containerId: string;
  action: 'always' | 'never' | 'ask';
}
```

### 3.3 History Entry
```typescript
interface HistoryEntry {
  id: string;
  url: string;
  title: string;
  favicon: string | null;
  visitedAt: number;
  visitCount: number;
  typedCount: number;     // times typed in address bar
  containerId: string;
  duration: number;       // time spent on page (ms)
}
```

### 3.4 Bookmark
```typescript
interface Bookmark {
  id: string;
  parentId: string | null;
  type: 'bookmark' | 'folder' | 'separator';
  title: string;
  url: string | null;
  favicon: string | null;
  position: number;
  createdAt: number;
  modifiedAt: number;
}
```

### 3.5 Download
```typescript
interface Download {
  id: string;
  url: string;
  filename: string;
  savePath: string;
  mimeType: string;
  totalBytes: number;
  receivedBytes: number;
  state: 'pending' | 'downloading' | 'paused' | 'completed' | 'cancelled' | 'failed';
  error: string | null;
  startedAt: number;
  completedAt: number | null;
  speed: number;          // bytes/sec
  canResume: boolean;
}
```

### 3.6 Settings
```typescript
interface Settings {
  // General
  homepage: string;
  searchEngine: 'google' | 'duckduckgo' | 'brave' | 'custom';
  customSearchUrl: string | null;
  restoreSession: boolean;
  
  // Appearance
  theme: 'dark' | 'light' | 'system';
  fontSize: number;
  showBookmarksBar: boolean;
  showStatusBar: boolean;
  
  // Privacy
  blockAds: boolean;
  blockTrackers: boolean;
  blockFingerprinting: boolean;
  blockWebRTC: boolean;
  httpsOnly: boolean;
  dntHeader: boolean;
  
  // Protection levels
  adBlockMode: 'block' | 'phantom' | 'accelerate';
  protectionLevel: 'standard' | 'strict' | 'custom';
  
  // Downloads
  downloadPath: string;
  askDownloadLocation: boolean;
  scanDownloads: boolean;
  
  // VPN
  vpnAutoConnect: boolean;
  vpnKillSwitch: boolean;
  vpnPreferredServer: string | null;
  
  // Advanced
  hardwareAcceleration: boolean;
  smoothScrolling: boolean;
  spellcheck: boolean;
  autoplayPolicy: 'allow' | 'muted' | 'block';
}
```

### 3.7 Protection Stats
```typescript
interface ProtectionStats {
  adsBlocked: number;
  trackersBlocked: number;
  scriptsAnalyzed: number;
  threatsDetected: number;
  fingerprintAttempts: number;
  cookiesAutoRejected: number;
  bandwidthSaved: number;
  timeSaved: number;
  
  // Per-session
  sessionAdsBlocked: number;
  sessionTrackersBlocked: number;
  
  // Per-site (keyed by domain)
  perSite: Record<string, SiteStats>;
}

interface SiteStats {
  adsBlocked: number;
  trackersBlocked: number;
  lastVisited: number;
}
```

### 3.8 VPN State
```typescript
interface VPNState {
  status: 'disconnected' | 'connecting' | 'connected' | 'disconnecting' | 'error';
  server: VPNServer | null;
  connectedAt: number | null;
  bytesIn: number;
  bytesOut: number;
  error: string | null;
  ip: string | null;        // VPN IP
  realIp: string | null;    // Detected real IP (for leak test)
}

interface VPNServer {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  host: string;
  port: number;
  publicKey: string;
  load: number;
  ping: number;
  features: ('p2p' | 'streaming' | 'tor')[];
}
```

## 4. IPC Channels

### 4.1 Main → Renderer

| Channel | Payload | Description |
|---------|---------|-------------|
| `stats:update` | ProtectionStats | Real-time protection stats |
| `download:progress` | { id, received, total, speed } | Download progress |
| `download:complete` | { id, path } | Download finished |
| `vpn:status` | VPNState | VPN connection status |
| `tab:update` | { id, ...changes } | Tab state changed |
| `permission:request` | { id, type, origin } | Permission prompt |
| `notification:show` | { title, body, type } | System notification |

### 4.2 Renderer → Main

| Channel | Payload | Response | Description |
|---------|---------|----------|-------------|
| `tabs:create` | { url?, containerId? } | Tab | Create new tab |
| `tabs:close` | { id } | void | Close tab |
| `tabs:update` | { id, ...changes } | void | Update tab |
| `nav:go` | { tabId, url } | void | Navigate |
| `nav:back` | { tabId } | void | Go back |
| `nav:forward` | { tabId } | void | Go forward |
| `nav:reload` | { tabId, hard? } | void | Reload |
| `nav:stop` | { tabId } | void | Stop loading |
| `find:start` | { tabId, text, opts } | { count } | Start find |
| `find:next` | { tabId } | { current } | Next match |
| `find:prev` | { tabId } | { current } | Prev match |
| `find:stop` | { tabId } | void | Stop find |
| `zoom:set` | { tabId, level } | void | Set zoom |
| `zoom:get` | { tabId } | { level } | Get zoom |
| `history:get` | { query?, limit? } | HistoryEntry[] | Query history |
| `history:delete` | { ids } | void | Delete entries |
| `history:clear` | { since? } | void | Clear history |
| `bookmarks:get` | { parentId? } | Bookmark[] | Get bookmarks |
| `bookmarks:add` | Bookmark | Bookmark | Add bookmark |
| `bookmarks:update` | { id, ...changes } | void | Update |
| `bookmarks:delete` | { id } | void | Delete |
| `bookmarks:move` | { id, parentId, position } | void | Move |
| `downloads:start` | { url, path? } | Download | Start download |
| `downloads:pause` | { id } | void | Pause |
| `downloads:resume` | { id } | void | Resume |
| `downloads:cancel` | { id } | void | Cancel |
| `downloads:open` | { id } | void | Open file |
| `downloads:show` | { id } | void | Show in folder |
| `settings:get` | void | Settings | Get all settings |
| `settings:set` | Partial<Settings> | void | Update settings |
| `containers:get` | void | Container[] | Get containers |
| `containers:create` | { name, color } | Container | Create |
| `containers:update` | { id, ...changes } | void | Update |
| `containers:delete` | { id } | void | Delete |
| `vpn:connect` | { serverId } | void | Connect VPN |
| `vpn:disconnect` | void | void | Disconnect |
| `vpn:servers` | void | VPNServer[] | List servers |
| `vpn:status` | void | VPNState | Get status |
| `protection:toggle` | { feature, enabled } | void | Toggle feature |
| `protection:stats` | void | ProtectionStats | Get stats |
| `permission:respond` | { id, granted } | void | Answer prompt |

## 5. Storage Schema

### 5.1 SQLite Tables (history.db)

```sql
-- History entries
CREATE TABLE history (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  title TEXT,
  favicon TEXT,
  visited_at INTEGER NOT NULL,
  visit_count INTEGER DEFAULT 1,
  typed_count INTEGER DEFAULT 0,
  container_id TEXT,
  duration INTEGER DEFAULT 0
);

CREATE INDEX idx_history_url ON history(url);
CREATE INDEX idx_history_visited ON history(visited_at DESC);
CREATE INDEX idx_history_title ON history(title);

-- Full-text search
CREATE VIRTUAL TABLE history_fts USING fts5(
  url, title, content=history, content_rowid=rowid
);

-- Bookmarks
CREATE TABLE bookmarks (
  id TEXT PRIMARY KEY,
  parent_id TEXT,
  type TEXT NOT NULL DEFAULT 'bookmark',
  title TEXT NOT NULL,
  url TEXT,
  favicon TEXT,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  modified_at INTEGER NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES bookmarks(id)
);

CREATE INDEX idx_bookmarks_parent ON bookmarks(parent_id, position);

-- Downloads
CREATE TABLE downloads (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  filename TEXT NOT NULL,
  save_path TEXT NOT NULL,
  mime_type TEXT,
  total_bytes INTEGER,
  received_bytes INTEGER DEFAULT 0,
  state TEXT NOT NULL,
  error TEXT,
  started_at INTEGER NOT NULL,
  completed_at INTEGER
);

-- Containers
CREATE TABLE containers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT,
  is_default INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- Container rules
CREATE TABLE container_rules (
  id TEXT PRIMARY KEY,
  pattern TEXT NOT NULL,
  container_id TEXT NOT NULL,
  action TEXT NOT NULL,
  FOREIGN KEY (container_id) REFERENCES containers(id)
);

-- Per-site settings
CREATE TABLE site_settings (
  domain TEXT PRIMARY KEY,
  container_id TEXT,
  zoom_level REAL DEFAULT 1.0,
  permissions TEXT,  -- JSON
  blocked INTEGER DEFAULT 0,
  notes TEXT
);

-- Credentials (encrypted)
CREATE TABLE credentials (
  id TEXT PRIMARY KEY,
  domain TEXT NOT NULL,
  username TEXT NOT NULL,
  password_encrypted BLOB NOT NULL,
  created_at INTEGER NOT NULL,
  used_at INTEGER,
  use_count INTEGER DEFAULT 0
);
```

### 5.2 Electron Store (settings.json)

```json
{
  "settings": { /* Settings object */ },
  "windowState": {
    "width": 1400,
    "height": 900,
    "x": 100,
    "y": 100,
    "isMaximized": false
  },
  "recentlyClosedTabs": [],
  "protectionStats": { /* ProtectionStats */ },
  "vpn": {
    "lastServer": "us-ny",
    "favorites": ["us-ny", "nl-am"]
  }
}
```

## 6. Process Architecture

### 6.1 Process Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        MAIN PROCESS                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ BrowserWindow│  │   Storage    │  │  Rust Core   │           │
│  │              │  │   Manager    │  │  (Native)    │           │
│  └──────┬───────┘  └──────────────┘  └──────────────┘           │
│         │                                                        │
│         │ creates                                                │
│         ▼                                                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    RENDERER PROCESS                       │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │                    REACT APP                        │  │   │
│  │  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │  │   │
│  │  │  │ TabBar  │ │ Address │ │ Content │ │ Overlays│  │  │   │
│  │  │  └─────────┘ └─────────┘ └────┬────┘ └─────────┘  │  │   │
│  │  └───────────────────────────────┼────────────────────┘  │   │
│  │                                  │                        │   │
│  │         ┌────────────────────────┼────────────────────┐  │   │
│  │         │           WEBVIEWS     │                    │  │   │
│  │         │  ┌─────────┐  ┌───────▼───┐  ┌─────────┐   │  │   │
│  │         │  │ Tab 1   │  │  Tab 2    │  │ Tab 3   │   │  │   │
│  │         │  │(session)│  │ (session) │  │(session)│   │  │   │
│  │         │  └─────────┘  └───────────┘  └─────────┘   │  │   │
│  │         └─────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

### 6.2 Session Isolation (Containers)

```
Container: Personal (default)
  └── Session: persist:personal
        └── Tab 1: github.com
        └── Tab 2: youtube.com

Container: Work  
  └── Session: persist:work
        └── Tab 3: slack.com
        └── Tab 4: jira.com

Container: Shopping
  └── Session: persist:shopping
        └── Tab 5: amazon.com

Each session has ISOLATED:
  - Cookies
  - localStorage
  - IndexedDB  
  - Cache
  - Service Workers
  - HTTP Auth
```

## 7. Network Flow

### 7.1 Request Lifecycle

```
Browser Request
      │
      ▼
┌─────────────────┐
│ webRequest.     │
│ onBeforeRequest │
│                 │
│ 1. Check Rust   │
│    ad blocker   │
│ 2. Check custom │
│    rules        │
│ 3. Block or     │
│    allow        │
└────────┬────────┘
         │
         ▼ (if allowed)
┌─────────────────┐
│ webRequest.     │
│ onBeforeSend    │
│ Headers         │
│                 │
│ 1. Strip track  │
│    headers      │
│ 2. Spoof        │
│    referrer     │
│ 3. Add DNT      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ DNS Resolution  │
│                 │
│ If DoH enabled: │
│ → Rust DNS      │
│   resolver      │
│                 │
│ Else:           │
│ → System DNS    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ If VPN enabled: │
│ → Route through │
│   WireGuard     │
│   tunnel        │
└────────┬────────┘
         │
         ▼
    Internet
         │
         ▼
┌─────────────────┐
│ webRequest.     │
│ onHeaders       │
│ Received        │
│                 │
│ 1. Check CSP    │
│ 2. Log stats    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ webRequest.     │
│ onCompleted     │
│                 │
│ 1. Update stats │
│ 2. Check for    │
│    threats      │
└─────────────────┘
```

### 7.2 Script Analysis Flow

```
Script Detected
      │
      ▼
┌─────────────────┐
│ Quick Pattern   │
│ Match (Rust)    │
│                 │
│ Known bad:      │
│ - debugger      │
│ - devtools      │
│ - adblock       │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
 Clean    Suspicious
    │         │
    ▼         ▼
 Allow   ┌─────────────┐
         │ Local LLM   │
         │ Analysis    │
         │             │
         │ CodeLlama   │
         │ 7B GGUF     │
         └──────┬──────┘
                │
           ┌────┴────┐
           │         │
        Benign   Uncertain
           │         │
           ▼         ▼
        Allow   ┌─────────────┐
                │ Cloud LLM   │
                │ (fallback)  │
                └──────┬──────┘
                       │
                  ┌────┴────┐
                  │         │
               Safe     Malicious
                  │         │
                  ▼         ▼
               Allow     Block
                        + Alert
```

## 8. Implementation Order

### Phase 1: Core Infrastructure (Week 1-2)

```
1.1 Rust Native Module Build
    ├── Fix Cargo.toml workspace
    ├── Configure napi-rs build
    ├── Build .node file
    ├── Create TypeScript bindings
    └── Test: call Rust from Electron

1.2 Storage Layer
    ├── Install better-sqlite3
    ├── Create database schema
    ├── Implement migrations
    ├── Create storage service
    └── Test: CRUD operations

1.3 IPC Architecture
    ├── Define all channels
    ├── Create typed handlers
    ├── Wire up main process
    ├── Create renderer hooks
    └── Test: round-trip communication
```

### Phase 2: Essential Browser (Week 2-3)

```
2.1 Tab Management (proper)
    ├── Session partitioning
    ├── Tab state persistence
    ├── Recently closed tabs
    ├── Tab pinning
    └── Tab muting

2.2 Navigation
    ├── History recording
    ├── Address bar autocomplete
    ├── Back/forward with history
    └── Session restore

2.3 Find in Page
    ├── Find bar UI
    ├── Webview findInPage API
    ├── Match highlighting
    └── Keyboard shortcuts

2.4 Zoom
    ├── Per-site zoom memory
    ├── Zoom controls
    ├── Status bar indicator
    └── Keyboard shortcuts

2.5 Downloads
    ├── will-download handler
    ├── Progress tracking
    ├── Downloads panel UI
    ├── Pause/resume/cancel
    ├── Open/show in folder
    └── Download history

2.6 Context Menus
    ├── Page context menu
    ├── Link context menu
    ├── Image context menu
    ├── Selection context menu
    └── Tab context menu

2.7 Keyboard Shortcuts
    ├── Global shortcuts
    ├── Custom binding support
    ├── Shortcut conflicts
    └── Help overlay
```

### Phase 3: History & Bookmarks (Week 3-4)

```
3.1 History System
    ├── Auto-recording
    ├── Full-text search
    ├── Date grouping
    ├── History panel UI
    ├── Clear history
    └── Private mode

3.2 Bookmarks
    ├── Bookmark storage
    ├── Folder support
    ├── Bookmark bar
    ├── Bookmarks panel
    ├── Import/export
    └── Favicon fetching
```

### Phase 4: Container Tabs (Week 4-5)

```
4.1 Session Partitioning
    ├── Create partition per container
    ├── Isolated storage
    ├── Cookie isolation
    └── Cache isolation

4.2 Container Management
    ├── Default containers
    ├── Custom containers
    ├── Container rules
    ├── Container picker UI
    └── Tab coloring

4.3 Site Rules
    ├── Pattern matching
    ├── Auto-assignment
    ├── Rule management UI
    └── Import/export
```

### Phase 5: Real Protection (Week 5-6)

```
5.1 Rust Ad Blocker Integration
    ├── Load filter lists
    ├── Wire to webRequest
    ├── Cosmetic filtering
    ├── Real stats tracking
    └── Custom rules

5.2 Fingerprint Protection
    ├── Generate per-session
    ├── Canvas noise
    ├── WebGL spoofing
    ├── Audio fingerprint
    └── Client rects noise

5.3 DNS-over-HTTPS
    ├── Configure resolvers
    ├── Cache management
    ├── Fallback handling
    └── Leak prevention
```

### Phase 6: VPN System (Week 6-8)

```
6.1 WireGuard Core
    ├── boringtun integration
    ├── Key management
    ├── Config parsing
    └── Connection handling

6.2 Tunnel Management
    ├── TUN interface
    ├── Routing setup
    ├── DNS configuration
    └── Kill switch

6.3 Server Infrastructure
    ├── Server list API
    ├── Health checking
    ├── Auto-selection
    └── Favorites

6.4 VPN UI
    ├── Connection status
    ├── Server picker
    ├── Speed test
    └── Traffic stats
```

### Phase 7: LLM Protection (Week 8-10)

```
7.1 Local Inference
    ├── llama-cpp-rs setup
    ├── Model download
    ├── Inference pipeline
    └── Performance tuning

7.2 Analysis Pipeline
    ├── Script interception
    ├── Pattern detection
    ├── LLM analysis
    ├── Bypass generation
    └── User alerts

7.3 Phishing Detection
    ├── URL analysis
    ├── Content analysis
    ├── Visual similarity
    └── Real-time blocking
```

### Phase 8: Polish (Week 10-12)

```
8.1 Reader Mode
8.2 Screenshot Tool
8.3 Picture-in-Picture
8.4 Password Manager
8.5 Settings UI
8.6 Onboarding
8.7 Auto-update
8.8 Crash reporting
```

## 9. Testing Strategy

### 9.1 Unit Tests

```
rust-core/
  └── tests/
      ├── ad_blocker_test.rs
      ├── fingerprint_test.rs
      ├── dns_test.rs
      └── network_test.rs

src/
  └── __tests__/
      ├── stores/
      │   └── browser.test.ts
      └── components/
          ├── TabBar.test.tsx
          └── AddressBar.test.tsx
```

### 9.2 Integration Tests

```
tests/
  ├── e2e/
  │   ├── navigation.spec.ts
  │   ├── tabs.spec.ts
  │   ├── downloads.spec.ts
  │   ├── history.spec.ts
  │   └── protection.spec.ts
  └── fixtures/
      ├── test-pages/
      └── mock-servers/
```

### 9.3 Manual Test Cases

```
- [ ] Open 50 tabs, memory stays under 2GB
- [ ] Navigate to 100 sites, all recorded in history
- [ ] Download 10 files simultaneously
- [ ] VPN connect/disconnect 10 times
- [ ] Container isolation: login to same site in 2 containers
- [ ] Ad blocking: verify on 10 ad-heavy sites
- [ ] Fingerprint: verify uniqueness on browserleaks.com
- [ ] DevTools cloaking: verify on antibot sites
```

## 10. Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| Cold start | < 1.5s | ~2s |
| Tab switch | < 50ms | ~100ms |
| Memory (idle) | < 250MB | ~300MB |
| Memory (10 tabs) | < 800MB | Unknown |
| Ad block check | < 1ms | N/A (JS) |
| Page load overhead | < 5% | Unknown |
| VPN latency added | < 20ms | N/A |

## 11. Security Considerations

### 11.1 Credential Storage
- Use OS keychain (libsecret on Linux)
- Encrypt with user-derived key
- Never store in plain text

### 11.2 IPC Security
- Validate all IPC inputs
- No eval() in preload
- Strict CSP in renderer

### 11.3 VPN Security
- Verify server certificates
- Kill switch must be bulletproof
- DNS must not leak

### 11.4 Update Security
- Sign all updates
- Verify signatures before install
- HTTPS only for update checks

## 12. Dependencies (Final)

### 12.1 Node.js

```json
{
  "dependencies": {
    "electron-store": "^8.1.0",
    "better-sqlite3": "^9.4.0",
    "electron-updater": "^6.1.0",
    "keytar": "^7.9.0"
  },
  "devDependencies": {
    "@electron/rebuild": "^3.6.0",
    "electron-builder": "^24.9.0",
    "playwright": "^1.40.0",
    "vitest": "^1.2.0"
  }
}
```

### 12.2 Rust

```toml
[dependencies]
napi = { version = "2.14", features = ["async", "tokio_rt"] }
napi-derive = "2.14"
tokio = { version = "1", features = ["full"] }
adblock = "0.8"
trust-dns-resolver = "0.23"
boringtun = "0.6"
llama-cpp-rs = "0.3"
ring = "0.17"
reqwest = { version = "0.11", features = ["json"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

## 13. File Tree (Complete)

```
ghost-browser/
├── Cargo.toml
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.electron.json
├── vite.config.ts
├── tailwind.config.js
├── index.html
│
├── rust-core/
│   ├── Cargo.toml
│   ├── build.rs
│   └── src/
│       ├── lib.rs
│       ├── ad_blocker.rs
│       ├── fingerprint.rs
│       ├── dns.rs
│       ├── network.rs
│       ├── protection.rs
│       ├── utils.rs
│       ├── vpn/
│       │   ├── mod.rs
│       │   ├── wireguard.rs
│       │   ├── tunnel.rs
│       │   └── config.rs
│       └── llm/
│           ├── mod.rs
│           ├── inference.rs
│           ├── analyzer.rs
│           └── models.rs
│
├── electron/
│   ├── main.ts
│   ├── preload.ts
│   ├── rust-bridge.ts
│   ├── storage.ts
│   ├── database.ts
│   ├── history.ts
│   ├── bookmarks.ts
│   ├── downloads.ts
│   ├── sessions.ts
│   ├── containers.ts
│   ├── context-menu.ts
│   ├── shortcuts.ts
│   ├── permissions.ts
│   ├── certificates.ts
│   ├── autoupdate.ts
│   └── ipc/
│       ├── index.ts
│       ├── tabs.ts
│       ├── navigation.ts
│       ├── history.ts
│       ├── bookmarks.ts
│       ├── downloads.ts
│       ├── settings.ts
│       ├── containers.ts
│       ├── vpn.ts
│       └── protection.ts
│
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── Browser/
│   │   │   ├── TabBar.tsx
│   │   │   ├── Tab.tsx
│   │   │   ├── AddressBar.tsx
│   │   │   ├── NavigationButtons.tsx
│   │   │   ├── WebViewContainer.tsx
│   │   │   ├── NewTabPage.tsx
│   │   │   └── FindBar.tsx
│   │   ├── Panels/
│   │   │   ├── HistoryPanel.tsx
│   │   │   ├── BookmarksPanel.tsx
│   │   │   ├── DownloadsPanel.tsx
│   │   │   └── SettingsPanel.tsx
│   │   ├── Shield/
│   │   │   ├── ShieldOverlay.tsx
│   │   │   ├── ProtectionStats.tsx
│   │   │   └── ThreatAlert.tsx
│   │   ├── VPN/
│   │   │   ├── VPNPanel.tsx
│   │   │   ├── ServerList.tsx
│   │   │   └── ConnectionStatus.tsx
│   │   ├── Containers/
│   │   │   ├── ContainerPicker.tsx
│   │   │   ├── ContainerManager.tsx
│   │   │   └── ContainerRules.tsx
│   │   ├── Downloads/
│   │   │   ├── DownloadItem.tsx
│   │   │   └── DownloadProgress.tsx
│   │   ├── Bookmarks/
│   │   │   ├── BookmarkItem.tsx
│   │   │   ├── BookmarkFolder.tsx
│   │   │   └── BookmarksBar.tsx
│   │   ├── History/
│   │   │   ├── HistoryItem.tsx
│   │   │   └── HistoryGroup.tsx
│   │   ├── StatusBar/
│   │   │   └── StatusBar.tsx
│   │   ├── ContextMenu/
│   │   │   └── ContextMenu.tsx
│   │   ├── Permissions/
│   │   │   └── PermissionPrompt.tsx
│   │   └── Common/
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       ├── Toggle.tsx
│   │       ├── Dropdown.tsx
│   │       └── Modal.tsx
│   ├── stores/
│   │   ├── browser.ts
│   │   ├── tabs.ts
│   │   ├── history.ts
│   │   ├── bookmarks.ts
│   │   ├── downloads.ts
│   │   ├── settings.ts
│   │   ├── containers.ts
│   │   ├── vpn.ts
│   │   └── protection.ts
│   ├── hooks/
│   │   ├── useIPC.ts
│   │   ├── useTabs.ts
│   │   ├── useHistory.ts
│   │   ├── useBookmarks.ts
│   │   ├── useDownloads.ts
│   │   ├── useSettings.ts
│   │   ├── useContainers.ts
│   │   ├── useVPN.ts
│   │   ├── useProtection.ts
│   │   └── useShortcuts.ts
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── ipc.ts
│   │   └── constants.ts
│   ├── styles/
│   │   └── globals.css
│   └── types/
│       ├── electron.d.ts
│       ├── tabs.ts
│       ├── history.ts
│       ├── bookmarks.ts
│       ├── downloads.ts
│       ├── settings.ts
│       ├── containers.ts
│       ├── vpn.ts
│       └── protection.ts
│
├── injection/
│   ├── index.js
│   ├── devtools-cloak.js
│   ├── debugger-killer.js
│   ├── fingerprint-spoof.js
│   ├── wall-breaker.js
│   ├── ad-phantom.js
│   ├── timer-accelerator.js
│   └── consent-rejecter.js
│
├── scripts/
│   ├── setup-hooks.sh
│   ├── build-rust.sh
│   └── package.sh
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
└── .githooks/
    ├── pre-commit
    ├── pre-push
    └── commit-msg
```

---

This is the complete specification. Every component, every data model, every IPC channel, every file that needs to exist.

Start with Phase 1.1: Rust Native Module Build.

