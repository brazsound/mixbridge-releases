# MixBridge — releases & extensions

Public distribution for [MixBridge](https://mixbridge.studio), the Pro
Tools bounce automation app.

- **[Releases](../../releases)** — signed, notarized builds. The app
  updates itself from here; you don't need to download anything
  manually.
- **`registry/registry.json`** — the extension store index the app
  reads (Settings → Extensions → Browse).
- **`plugin-api/`** — the MIT-licensed extension SDK (types + docs).
- **`examples/plugins/`** — first-party example extensions (MIT). Copy
  one to start your own.

The MixBridge app itself is proprietary and free to use; its source is
not published here.

## Building an extension

Start in the app: **Settings → Extensions → Developer → Create
extension** scaffolds a working folder and live-reloads it as you
save. Then read [`plugin-api/`](plugin-api/) for the full API, and
submit yours at
[mixbridge.studio/account/extensions](https://mixbridge.studio/account/extensions).

Extensions must be free, with public source. You keep your copyright.

## Bugs and feedback

Open an issue here, or email
[support@mixbridge.studio](mailto:support@mixbridge.studio).
