# Delivery Checker

Your delivery spec, enforced at second zero. The moment a run starts, it
checks the queue against the stems your client expects — and warns you about
anything missing or duplicated *before* Pro Tools spends 40 minutes bouncing
the wrong package.

## Example

A label wants every song delivered as **Mix, Instrumental, Acapella, TV Mix**.
You set exactly that in the extension's settings. Weeks later you're rushing a
Friday delivery, you rebuild the queue by hand, and you forget the TV Mix.
You hit Run — instantly: *"Delivery check — Missing: TV Mix"*. You cancel, add
it, run again. The client never knows.

The match is case-insensitive and partial, so a queue item named
`TV Mix - SONG - 44.1 kHz 24bit` satisfies a required stem called `TV Mix`.

## Settings

| Setting | Example | What it does |
| --- | --- | --- |
| Required stems | `Mix, Instrumental, Acapella, TV Mix` | Comma-separated names that must each appear in at least one queue item. |
| Warn on duplicate names | on | Also warns when two queue items share an output name. |

## Try it in 2 minutes

1. Enable **Delivery Checker**, set Required stems to `Mix, Instrumental`.
2. Queue only a `Mix` item and start a (short) run → expect a warning toast
   naming `Instrumental`.
3. Add an `Instrumental` item, run again → no warning.
4. Rename both items to the same name → run → duplicate-name warning.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To know when a run starts. |
| `queue:read` | To read the output names it validates. |

It only *reads* — it never changes your queue, files, or session.
