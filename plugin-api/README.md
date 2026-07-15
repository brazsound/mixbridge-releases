# @mixbridge/plugin-api

Type definitions for building **MixBridge extensions** — add-ons that extend
[MixBridge](https://mixbridge.studio), the Pro Tools bounce automation app.

> **Status: v0.** Everything documented here works as of MixBridge 0.7.0:
> lifecycle events, queue read/write, notifications, storage, logging,
> allowlisted network, file reads *and writes* in bounce folders, manifest
> settings, custom naming tokens, **Pro Tools access via `ctx.pt`**, **panel
> windows via `ctx.ui.panel`**, and **queue menu actions**. Until 1.0,
> breaking changes are possible and will be announced.

## Panel UI (`ui:panels`)

Your extension runs in its own sandboxed document — with `ui:panels` that
document becomes visible in a floating, draggable window inside MixBridge.
Build the UI with plain DOM; the app injects its theme as CSS variables so
default elements already look native. See `examples/plugins/session-notes`
for a complete panel extension.

```js
export default {
  async activate(ctx) {
    document.body.innerHTML = '<h3 style="margin:12px">Hi!</h3>';
    await ctx.ui.panel.setTitle('My Panel');
    await ctx.ui.panel.setSize({ width: 360, height: 300 });
    // Users open it from the puzzle-piece button — or:
    await ctx.ui.panel.open();
  },
};
```

## What a plugin looks like

A plugin is a folder in `~/Library/Application Support/MixBridge/plugins/`:

```
my-plugin/
  plugin.json   ← manifest: id, version, permissions
  main.js       ← entry point
```

```json
{
  "id": "stem-uploader",
  "name": "Stem Uploader",
  "version": "1.0.0",
  "description": "Uploads finished stems to your cloud folder",
  "author": "Your Name",
  "repository": "https://github.com/you/stem-uploader",
  "license": "MIT",
  "minAppVersion": "0.7.0",
  "permissions": ["events", "files:read", "network"],
  "allowedDomains": ["api.dropboxapi.com"]
}
```

```js
// main.js
export default {
  activate(ctx) {
    this.off = ctx.on('bounce.completed', async ({ item, outputFolder }) => {
      ctx.ui.notify(`Uploading ${item.outputName}…`);
      // ... upload via ctx.fetch and ctx.files.read
    });
  },
  deactivate() {
    this.off?.();
  },
};
```

## Pro Tools access (`ctx.pt`)

Since MixBridge 0.7.0 extensions can talk to Pro Tools through MixBridge's
mediated PTSL bridge. Declare the permission(s) you need:

| Permission | Unlocks |
| --- | --- |
| `pt:read` | `ctx.pt.session.info/systemDelay/infoText/transcription`, `ctx.pt.tracks.list/getMainOutputs`, `ctx.pt.markers.list`, `ctx.pt.timeline.selection`, `ctx.pt.time.convert`, `ctx.pt.transport.state`, `ctx.pt.colors.palette` |
| `pt:tracks` | `ctx.pt.tracks.setSolo/setMute/setFrozen/setColor/setMainOutputs` |
| `pt:markers` | `ctx.pt.markers.create/select` |
| `pt:transport` | `ctx.pt.transport.play/stop` |

```js
// Drop a marker and freeze heavy tracks before every run
export default {
  activate(ctx) {
    this.off = ctx.on('bounce.starting', async () => {
      const { text } = await ctx.pt.session.infoText({ includePluginList: true });
      if (/HEAVY-SYNTH/.test(text)) {
        await ctx.pt.tracks.setFrozen(['HEAVY-SYNTH'], true);
      }
      await ctx.pt.markers.create({ name: 'STEM RUN', comments: 'MixBridge automated run' });
    });
  },
  deactivate() { this.off?.(); },
};
```

Two rules keep this safe: extensions can only invoke the documented,
argument-validated operations (never raw PTSL commands), and every mutating
call is rejected while a bounce run is active so nothing can corrupt a run.

## Principles

- **Permissions are explicit.** Everything a plugin can do is declared in the
  manifest and shown to the user at install time.
- **No raw Pro Tools access.** Plugins act through MixBridge's mediated APIs so
  a plugin can never corrupt a session mid-bounce.
- **Free and public.** Community-listed extensions must have a public
  repository and must be free to users (no selling). You keep your copyright and
  can license your own code however you like.
- **Crash isolation.** A throwing plugin gets disabled, never takes the app
  down, and MixBridge can always start in safe mode (plugins off).

## No JavaScript? Use automation hooks

If a shell command is all you need, skip the SDK: **Settings → Automation**
attaches commands to lifecycle events (`bounce.completed`, `bounce.failed`,
`run.completed`, `batch.completed`, `session.switched`) with event data passed
as `MB_*` environment variables.

## Building one

**Settings → Extensions → Developer** scaffolds a working starter folder,
live-reloads it every time you save, and streams your `ctx.log` output to a
console — no packaging step.

## License

The plugin SDK is MIT, so you're free to license your own extensions however
you like. The MixBridge app itself is proprietary and free to use (see the
LICENSE file). Published extensions must be free to users; selling them is not
allowed.
