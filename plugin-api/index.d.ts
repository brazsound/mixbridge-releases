/**
 * @mixbridge/plugin-api — type definitions for MixBridge extensions.
 *
 * STATUS: v0 draft. This locks in the shape of the plugin system (Stage 2 of
 * the MixBridge extension platform) before the loader ships. Breaking changes
 * are allowed until 1.0; after that the API only grows.
 *
 * License: MIT (intentionally permissive so extension authors are free to
 * license their own work as they choose; the MixBridge app itself is proprietary).
 */

/** Semver string, e.g. "1.2.0". */
export type Semver = string;

/**
 * Every capability a plugin can request. Users see these at install time and
 * can refuse. Anything not requested is unavailable at runtime.
 */
export type PluginPermission =
  /** Read the bounce queue and settings of the active session. */
  | 'queue:read'
  /** Add, rename, or remove queue items. */
  | 'queue:write'
  /** Subscribe to lifecycle events (bounce/run/batch/session). */
  | 'events'
  /** Register custom naming-template tokens. */
  | 'naming'
  /** Read files inside the user's chosen output folders. */
  | 'files:read'
  /** Write files inside the user's chosen output folders. */
  | 'files:write'
  /** Make network requests (fetch). Domains must be listed in the manifest. */
  | 'network'
  /** Add actions to queue item right-click menus. */
  | 'ui:menus'
  /** Show a floating panel window with your own UI inside MixBridge. */
  | 'ui:panels'
  /** Read Pro Tools session data: session info, tracks, markers, timeline,
   *  transport state, session-info text export, transcription. */
  | 'pt:read'
  /** Change Pro Tools track states: solo, mute, freeze, color, main outputs. */
  | 'pt:tracks'
  /** Create and select Pro Tools memory locations (markers). */
  | 'pt:markers'
  /** Start and stop the Pro Tools transport. */
  | 'pt:transport';

/** A user-configurable setting, declared in the manifest and rendered by the
 *  Extensions tab. Read the saved value with `ctx.settings.get(key)`. */
export interface PluginSettingDef {
  /** Storage key, e.g. "webhookUrl". */
  key: string;
  label: string;
  /** 'password' renders masked; 'boolean' renders a switch. */
  type: 'string' | 'password' | 'boolean';
  placeholder?: string;
  description?: string;
}

/** plugin.json — sits next to main.js in the plugin folder. */
export interface PluginManifest {
  /** Unique, lowercase, dash-separated. E.g. "stem-uploader". */
  id: string;
  name: string;
  version: Semver;
  description: string;
  author: string;
  /** Public repository URL. Required for community listing. */
  repository: string;
  /** SPDX license id for your extension's own code, e.g. "MIT". */
  license: string;
  /** Minimum MixBridge version this plugin supports. */
  minAppVersion: Semver;
  /** Capabilities requested; shown to the user at install time. */
  permissions: PluginPermission[];
  /** Allowed hosts when 'network' permission is requested. Exact host or any
   *  subdomain matches; "*" allows any host (shown prominently to users). */
  allowedDomains?: string[];
  /** User-configurable settings (max 10), rendered in Settings → Extensions. */
  settings?: PluginSettingDef[];
}

// ── Domain types ─────────────────────────────────────────────────────────────

export type QueueItemType =
  | 'bounce_normal'
  | 'batch_stems'
  | 'bounce_soloed'
  | 'bounce_muted'
  | 'bounce_range';

export interface QueueItemSnapshot {
  id: string;
  type: QueueItemType;
  outputName: string;
  customFolderPath?: string;
  trackNames?: string[];
}

export interface SessionSnapshot {
  name: string;
  /** Full path to the .ptx file. */
  path: string;
  sampleRateHz?: number;
  bitDepth?: number;
}

// ── Pro Tools types (ctx.pt) ─────────────────────────────────────────────────

/** Timeline location type names as Pro Tools expects them. */
export type PtTimeType =
  | 'TLType_Samples'
  | 'TLType_Ticks'
  | 'TLType_Frames'
  | 'TLType_MinSecs'
  | 'TLType_TimeCode'
  | 'TLType_BarsBeats'
  | 'TLType_FeetFrames'
  | 'TLType_Seconds';

export interface PtSessionInfo {
  name: string;
  /** Full path to the .ptx file. */
  path: string;
  sampleRateHz?: number;
  bitDepth?: number;
  startTime?: string;
  length?: string;
  /** Stable session GUIDs — key persistent data by originId, not name. */
  ids?: { originId: string; instanceId: string; parentId: string };
}

export interface PtTrack {
  id: string;
  name: string;
  /** Raw PTSL track type (number or name string, e.g. 2 / "TT_Audio"). */
  type: number | string | null;
  parentFolderName?: string;
  isSoloed: boolean;
  isMuted: boolean;
  isSelected: boolean;
}

export interface PtMarker {
  number: number;
  name: string;
  startTime?: string;
  endTime?: string;
  comments?: string;
  colorIndex?: number;
}

export interface PtSessionInfoTextOptions {
  includeFileList?: boolean;
  includeClipList?: boolean;
  includeMarkers?: boolean;
  includePluginList?: boolean;
  includeTrackEdls?: boolean;
  /** Restrict the report to tracks selected in Pro Tools. */
  selectedTracksOnly?: boolean;
}

export type PtTransportState = 'playing' | 'stopped' | 'recording' | 'unknown';

/**
 * Direct (mediated) Pro Tools access. Every call goes through MixBridge's
 * validated PTSL bridge — extensions never talk to Pro Tools directly.
 *
 * Notes:
 * - Mutating calls (tracks/markers/transport) are rejected while a bounce run
 *   is active, so extensions can't corrupt a run in progress.
 * - All calls fail with a clear error when Pro Tools isn't connected.
 */
export interface PtApi {
  /** Requires 'pt:read'. */
  session: {
    info(): Promise<PtSessionInfo>;
    /** Delay-compensation status — warn users before they bounce a broken mix. */
    systemDelay(): Promise<{ samples: number; delayCompensationEnabled: boolean }>;
    /**
     * Pro Tools' "Export Session Info as Text" as a string: track EDLs, clip
     * lists, plugin lists, markers — data PTSL exposes nowhere else. Capped at
     * 8 MB (`truncated: true` if cut).
     */
    infoText(options?: PtSessionInfoTextOptions): Promise<{ text: string; truncated: boolean }>;
    /** Speech-to-text data of the clips selected in Pro Tools, as JSON text (2025.10+). */
    transcription(): Promise<{ json: string }>;
  };

  tracks: {
    /** Requires 'pt:read'. Live snapshot: names, folders, solo/mute/selected. */
    list(): Promise<PtTrack[]>;
    /** Requires 'pt:read'. Signal path IDs assigned to the tracks' main outputs. */
    getMainOutputs(trackIds: string[]): Promise<{ signalPathIds: string[] }>;
    /** Requires 'pt:tracks'. */
    setSolo(trackNames: string[], enabled: boolean): Promise<void>;
    setMute(trackNames: string[], enabled: boolean): Promise<void>;
    /** Requires 'pt:tracks'. Freezing renders audio — this can take minutes. */
    setFrozen(trackNames: string[], enabled: boolean): Promise<void>;
    /** Requires 'pt:tracks'. Color indexes come from ctx.pt.colors.palette(). */
    setColor(trackNames: string[], colorIndex: number): Promise<void>;
    /** Requires 'pt:tracks'. Assign main outputs to signal paths (IDs from getMainOutputs). */
    setMainOutputs(trackNames: string[], signalPathIds: string[]): Promise<void>;
  };

  markers: {
    /** Requires 'pt:read'. First 1000 memory locations. */
    list(): Promise<PtMarker[]>;
    /**
     * Requires 'pt:markers'. Omit `number` to auto-pick the next free slot.
     * `startTime` uses the session's main counter format (get one from
     * ctx.pt.timeline.selection() or ctx.pt.time.convert()).
     */
    create(opts: {
      name: string;
      number?: number;
      startTime?: string;
      endTime?: string;
      comments?: string;
      colorIndex?: number;
    }): Promise<{ number: number }>;
    /** Requires 'pt:markers'. Moves the playhead to the marker. */
    select(number: number): Promise<void>;
  };

  timeline: {
    /** Requires 'pt:read'. Current Edit selection, in samples. */
    selection(): Promise<{ inTime?: string; outTime?: string; playStartMarkerTime?: string }>;
  };

  time: {
    /**
     * Requires 'pt:read'. Convert a timeline location between types using Pro
     * Tools' own tempo map — sample-accurate bars/beats ↔ samples ↔ timecode.
     */
    convert(location: string, fromType: PtTimeType, toType: PtTimeType): Promise<{ location: string; timeType: PtTimeType }>;
  };

  transport: {
    /** Requires 'pt:read'. */
    state(): Promise<{ state: PtTransportState }>;
    /** Requires 'pt:transport'. Resolves with the resulting transport state. */
    play(): Promise<{ state: PtTransportState }>;
    stop(): Promise<{ state: PtTransportState }>;
  };

  colors: {
    /** Requires 'pt:read'. Pro Tools color palette as hex strings; index into
     *  this array for tracks.setColor / markers.create colorIndex. */
    palette(): Promise<{ colors: string[] }>;
  };
}

// ── Events ───────────────────────────────────────────────────────────────────

export interface PluginEventMap {
  'bounce.starting': { session: SessionSnapshot; item: QueueItemSnapshot };
  'bounce.completed': { session: SessionSnapshot; item: QueueItemSnapshot; outputFolder: string };
  'bounce.failed': { session: SessionSnapshot; item: QueueItemSnapshot; error: string };
  'run.completed': { session: SessionSnapshot; itemCount: number };
  'batch.completed': { sessionCount: number };
  'session.switched': { session: SessionSnapshot };
}

export type PluginEvent = keyof PluginEventMap;

// ── Context: what a plugin gets when activated ───────────────────────────────

export interface PluginContext {
  /** The running MixBridge version. */
  appVersion: Semver;
  manifest: PluginManifest;

  /** Requires 'events'. Returns an unsubscribe function. */
  on<E extends PluginEvent>(event: E, handler: (payload: PluginEventMap[E]) => void): () => void;

  /** Requires 'queue:read' / 'queue:write'. */
  queue: {
    list(): Promise<QueueItemSnapshot[]>;
    add(item: { type: QueueItemType; outputName: string; trackNames?: string[] }): Promise<string>;
    rename(id: string, outputName: string): Promise<void>;
    remove(id: string): Promise<void>;
  };

  /**
   * Requires 'naming'. Registers a `{token}` users can type into any naming
   * part (e.g. the Prefix or Suffix chip in Settings → Naming). The resolver
   * runs at registration and again on every session switch; its value is
   * cached and substituted whenever output names are generated. Values are
   * sanitized for file names and capped at 80 chars. Max 5 tokens per
   * extension; built-in token ids can't be shadowed.
   */
  naming: {
    registerToken(token: string, resolver: () => string | Promise<string>): () => void;
  };

  ui: {
    /**
     * Requires 'ui:menus'. Adds an action to the right-click menu of every
     * queue item (max 5 per extension). Returns a dispose function.
     */
    addQueueItemMenuAction(
      label: string,
      onClick: (item: QueueItemSnapshot) => void
    ): () => void;
    /** Toast in MixBridge's own style. Always allowed. */
    notify(message: string, variant?: 'success' | 'warning' | 'error'): void;
    /**
     * Requires 'ui:panels'. Your extension's floating window inside MixBridge.
     *
     * The panel shows your extension's own sandboxed document — build UI with
     * normal DOM APIs (`document.body.innerHTML = …`, addEventListener, …).
     * MixBridge injects its theme as CSS variables (--bg, --text, --accent,
     * --border, --radius, …) so plain elements already look native. The
     * window chrome (title bar, close, drag, resize) is drawn by the app;
     * users open panels from the puzzle-piece button in the header.
     */
    panel: {
      open(): Promise<void>;
      close(): Promise<void>;
      /** Title shown in the window chrome and the launcher (max 60 chars). */
      setTitle(title: string): Promise<void>;
      setSize(size: { width?: number; height?: number }): Promise<void>;
      /** Fires when the user (or your code) opens/closes the panel. */
      onVisibility(handler: (payload: { visible: boolean }) => void): () => void;
    };
  };

  /**
   * Requires 'files:read' (read/list) or 'files:write' (write). Paths are
   * restricted to output folders that have appeared in bounce events during
   * this app session (i.e. real bounce destinations) — typically used from a
   * 'bounce.completed' handler. Reads and writes are capped at 64 MB.
   */
  files: {
    read(path: string): Promise<Uint8Array>;
    write(path: string, data: Uint8Array | string): Promise<void>;
    list(folder: string): Promise<string[]>;
  };

  /**
   * Requires 'network', limited to manifest.allowedDomains. Requests run in
   * the app's main process with a 30 s timeout; responses are capped at 5 MB
   * and returned as text (use .json() for parsed bodies).
   */
  fetch(url: string, init?: PluginFetchInit): Promise<PluginResponse>;

  /**
   * Mediated Pro Tools access. Requires the pt:* permissions declared per
   * call — see {@link PtApi}. Available since MixBridge 0.7.0.
   */
  pt: PtApi;

  /** Read values of manifest-declared settings. Always allowed. */
  settings: {
    get<T = string | boolean | undefined>(key: string): Promise<T>;
  };

  /** Per-plugin persistent key-value storage. Always allowed. */
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    set<T>(key: string, value: T): Promise<void>;
    delete(key: string): Promise<void>;
  };

  /** Namespaced logger — output lands in the MixBridge support log. */
  log: {
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
  };
}

// ── Network types ────────────────────────────────────────────────────────────

export interface PluginFetchInit {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
  headers?: Record<string, string>;
  /**
   * Request body. Strings (JSON, form-encoded, …) are capped at 1 MB.
   * Uint8Array bodies (file uploads) are capped at ~64 MB and get a 3-minute
   * timeout instead of the usual 30 s.
   */
  body?: string | Uint8Array;
}

/** Response-like object returned by ctx.fetch. */
export interface PluginResponse {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  text(): Promise<string>;
  json<T = unknown>(): Promise<T>;
}

// ── Plugin entry point ───────────────────────────────────────────────────────

/**
 * A plugin's main.js default-exports this. `activate` is called when the
 * plugin loads (or is enabled); clean up everything in `deactivate`.
 */
export interface MixBridgePlugin {
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}

export type PluginFactory = () => MixBridgePlugin;
