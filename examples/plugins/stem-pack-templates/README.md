# Stem Pack Templates

Type your standard deliverables once, never again. When Pro Tools opens a
session and your MixBridge queue is empty, this extension fills it with your
named stem pack automatically — every session starts ready to run.

## Example

Your studio ships the same four files for every mix: **Mix, Instrumental,
Acapella, TV Mix**. You set that as your template and switch Auto-fill on.
Now every time you open a session, the queue is already populated with those
four bounces (named through your Naming settings) — you check the range,
hit Run, done. Open a session where you've already built a queue? It stays
untouched: the template only fills a *completely empty* queue.

## Settings

| Setting | Example | What it does |
| --- | --- | --- |
| Stem pack | `Mix, Instrumental, Acapella, TV Mix` | Comma-separated bounce names added to every empty queue. |
| Fill automatically on session open | on | Master switch — nothing happens while this is off. |

## Try it in 2 minutes

1. Enable **Stem Pack Templates**, set the pack to `Mix, Instrumental`,
   turn Auto-fill on.
2. Clear your queue, then switch Pro Tools sessions (or close/reopen one) →
   the queue fills itself and a toast confirms *"Stem pack loaded: 2 bounces"*.
3. Add any item manually and switch sessions again → the queue is left alone.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To know when a session opens. |
| `queue:read` | To check the queue is empty before touching it. |
| `queue:write` | To add the template items. |

It writes to the queue only — never to files, the network, or Pro Tools.
