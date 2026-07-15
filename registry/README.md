# MixBridge Extension Registry

The community extension index for [MixBridge](https://mixbridge.studio).
The app's **Settings → Extensions → Browse** reads `registry.json` from this
folder.

> **Maintainers:** this is the source of truth. CI mirrors it to the public
> `brazsound/mixbridge-releases` repo on every push to `main` — that's the copy
> the app actually fetches, since this repo is private. Never hand-edit the
> mirror; it gets overwritten.

## Listing requirements

Every listed extension must:

1. **Be free and public** - a public repository, free to users, and no selling.
2. **Declare honest permissions** — the manifest's `permissions` and
   `allowedDomains` must match what the code does. The registry entry mirrors
   them so users see capabilities before installing.
3. **Pin its files** — `files.manifest` and `files.main` should point at a
   tagged release or commit, not a moving branch, once your extension is
   stable.
4. **Match ids** — folder name, manifest `id`, and registry `id` must be
   identical (lowercase letters, digits, dashes).

## Submitting an extension

You don't need access to this repo — submit from the website:

1. Build against [`@mixbridge/plugin-api`](../plugin-api/). The fastest start is
   **Settings → Extensions → Developer → Create extension**, which scaffolds a
   working folder and live-reloads it as you save.
2. Publish it in a **public** GitHub repo with a license.
3. Go to **[mixbridge.studio/account/extensions](https://mixbridge.studio/account/extensions)**
   and paste the link to your `plugin.json`. It's validated on the spot and
   queued for review; you'll get an email either way.
4. Review checks: manifest validity, permission honesty (code matches
   declarations), no obfuscated code, free to users (not for sale). That's it —
   reviews are intentionally light; the sandbox and permission model do the
   heavy lifting.

## Updating your extension

Bump `version` in your manifest and resubmit the same way. The app compares the
registry version against what's installed and offers the update.

## Delisting (kill switch)

Extensions found to be malicious or broken get `"status": "delisted"` and are
hidden from the store; installed copies surface a warning in the app. Appeal by
fixing the issue and resubmitting.
