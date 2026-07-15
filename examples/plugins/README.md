# Example MixBridge extensions

Working extensions you can copy into the MixBridge extensions folder
(Settings → Extensions → "Open extensions folder") and use as starting points.
**Each folder has a README** with a plain-language description, a real-world
example, settings, and a 2-minute test recipe; the full testing checklist is
in [`docs/EXTENSIONS-TESTING.md`](../../docs/EXTENSIONS-TESTING.md).

- **hello-mixbridge** — the minimal extension: events, notifications, storage.
- **webhook-notifier** — manifest settings + allowlisted network. Pings
  Slack/Discord when runs finish or bounces fail.
- **delivery-checker** — `queue:read` in anger: validates the queue against a
  delivery spec (required stems, duplicate names) as a run starts.
- **stem-pack-templates** — `queue:write`: auto-fills an empty queue with your
  standard stem pack when a session opens.
- **studio-log** — persistent storage: bounce counts, streaks, record days,
  milestone toasts. A complete extension with a single permission.
- **cloud-uploader** — the full stack: `files:read` + binary uploads over the
  network. Sends finished bounces to Dropbox, Box, or Samply automatically.
- **session-notes** — the panel UI reference: a per-session notepad in a
  floating window (`ui:panels`), with a queue right-click action (`ui:menus`).

## Anatomy

```
<extension-id>/
  plugin.json   manifest — id must match the folder name
  main.js       ES module that default-exports { activate, deactivate }
```

Type definitions for the full API live in `plugin-api/index.d.ts`
(`@mixbridge/plugin-api`). Extensions run sandboxed: only the capabilities
declared under `permissions` are available, and everything is mediated by the
app — extensions can never talk to Pro Tools directly.

## Capabilities available today (v0 runtime)

| API | Permission |
| --- | --- |
| `ctx.on(event, handler)` — bounce.starting/completed/failed, run.completed, batch.completed, session.switched | `events` |
| `ctx.queue.list()` | `queue:read` |
| `ctx.queue.add({ type: 'bounce_normal', outputName })`, `rename`, `remove` | `queue:write` |
| `ctx.fetch(url, init?)` — hosts limited to manifest `allowedDomains`; 30 s timeout, 5 MB responses | `network` |
| `ctx.files.read(path)` / `ctx.files.list(folder)` — only inside output folders seen in this session's bounce events; 64 MB cap | `files:read` |
| `ctx.files.write(path, data)` — write into this session's bounce folders; 64 MB cap | `files:write` |
| `ctx.naming.registerToken('client', () => 'AURORA')` — users type `{client}` into any naming part (e.g. the Prefix chip); re-resolved on session switches | `naming` |
| `ctx.pt.session.info()` / `.systemDelay()` / `.infoText(options?)` (full session-info text report: track EDLs, clip + plugin lists) / `.transcription()` | `pt:read` |
| `ctx.pt.tracks.list()` / `.getMainOutputs()`, `ctx.pt.markers.list()`, `ctx.pt.timeline.selection()`, `ctx.pt.time.convert()`, `ctx.pt.transport.state()`, `ctx.pt.colors.palette()` | `pt:read` |
| `ctx.pt.tracks.setSolo/setMute/setFrozen/setColor/setMainOutputs` | `pt:tracks` |
| `ctx.pt.markers.create({ name, … })` / `ctx.pt.markers.select(number)` | `pt:markers` |
| `ctx.pt.transport.play()` / `.stop()` | `pt:transport` |
| `ctx.ui.panel.open/close/setTitle/setSize/onVisibility` — a floating window rendering your extension's own sandboxed document (MixBridge theme tokens injected; users launch it from the puzzle-piece header button) | `ui:panels` |
| `ctx.ui.addQueueItemMenuAction(label, onClick)` — actions in every queue item's right-click menu (max 5) | `ui:menus` |
| `ctx.settings.get(key)` — values of manifest-declared `settings`, edited by users in the Extensions tab | — |
| `ctx.ui.notify(message, variant?)` | — |
| `ctx.storage.get/set/delete` | — |
| `ctx.log.info/warn/error` | — |

`ctx.pt` mutations are rejected while a bounce run is active, so an extension
can never disturb a run in progress. Building your own? Settings → Extensions
→ **Developer** gives you a starter scaffold, live reload on save, and a
console streaming every extension's logs.
