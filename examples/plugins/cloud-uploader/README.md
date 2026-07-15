# Cloud Uploader

Finished bounces, already in the cloud. When a run completes, this extension
reads the files MixBridge just bounced and uploads them to **Dropbox**,
**Box**, or **Samply** — your client link is ready before you've taken your
headphones off.

## Example

You mix for a producer who reviews everything in Dropbox. You set the
provider to `dropbox`, paste an access token, and set the destination to
`/Clients/AURORA/Stems`. From then on, every run's WAVs land in that folder
by themselves seconds after the bounce finishes — no Finder, no drag-and-drop,
no "did I upload the latest version?" Files over ~60 MB are skipped (API
limit); for long masters, flip on **Upload MP3s only** and it ships just the
MP3 copies, which are always under the limit.

## Setup per provider

| Provider | Access token | Destination |
| --- | --- | --- |
| `dropbox` | App token with `files.content.write` ([App Console](https://www.dropbox.com/developers/apps)) | Folder path, e.g. `/MixBridge` |
| `box` | Developer token ([Dev Console](https://app.box.com/developers/console)) | Folder id (`0` = root) |
| `samply` | API token from your Samply account | Project id |

## Settings

| Setting | Example | What it does |
| --- | --- | --- |
| Provider | `dropbox` | `dropbox`, `box`, or `samply`. |
| Access token | *(masked)* | Never leaves your machine except to that provider. |
| Destination | `/Clients/AURORA/Stems` | Where uploads land (see table above). |
| Upload MP3s only | off | Skip WAV/AIFF masters; upload just MP3 copies. |

## Try it in 2 minutes

1. Easiest test: Dropbox → create an app (scoped, `files.content.write`) →
   Generate access token.
2. Enable **Cloud Uploader**; provider `dropbox`, paste token, destination
   `/MixBridge-Test`.
3. Bounce one short item → after the run completes, a toast reports the
   upload and the file appears in Dropbox under `/MixBridge-Test`.
4. Check Settings → Extensions → log if anything looks off — every skipped
   or failed file is explained there.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To know when bounces finish and where they landed. |
| `files:read` | To read the bounced files — only inside folders MixBridge itself just bounced into. |
| `network` | To upload — limited to the Dropbox/Box/Samply API hosts listed in the manifest. |

It can only read files from this session's bounce folders and can only talk
to the three providers' APIs — nothing else on your disk or network.
