# Webhook Notifier

Get pinged the moment your stems are done. Posts a message to a Slack or
Discord webhook when a run completes — and, optionally, the instant any
bounce fails — so you can start a long batch and walk away from the desk.

## Example

You queue 40 stems for an album delivery, start the run, and go make dinner.
Your phone buzzes from the studio's Slack channel: *"MixBridge: run complete —
40 bounces for ALBUM MASTER."* If bounce 12 had failed instead, you'd have
known at bounce 12 — not at midnight when you came back to check.

Works with any Slack *incoming webhook* or Discord *channel webhook* URL (the
message is sent in both formats, so either service just works).

## Settings

| Setting | Example | What it does |
| --- | --- | --- |
| Webhook URL | `https://hooks.slack.com/services/…` | Slack incoming webhook or Discord webhook URL. Stored masked. |
| Also notify on failed bounces | on | One extra message per failed bounce, with the error. |

## Try it in 2 minutes

1. Create a webhook: Slack → your channel → Integrations → *Incoming
   webhooks*; or Discord → channel settings → Integrations → *Webhooks* →
   copy URL.
2. Enable **Webhook Notifier**, paste the URL.
3. Bounce one short item → when the run completes, the message appears in
   your channel.
4. Optional: unplug the failure path by starting a run with Pro Tools in a
   state that fails (e.g. no output path) and confirm the failure message.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To know when runs finish and bounces fail. |
| `network` | To POST to the webhook — limited to `hooks.slack.com` and `discord.com` only. |

It sends only the run/bounce summary text. It cannot read your files and
cannot contact any other host.
