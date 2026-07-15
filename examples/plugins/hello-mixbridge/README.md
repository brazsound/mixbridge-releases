# Hello MixBridge

The "hello world" of MixBridge extensions — install it to see how extensions
feel before you rely on one, or copy the folder to start writing your own.
It watches your session, counts every bounce you've ever finished, and pops a
small summary toast when a run completes.

## Example

You open **MORNING DEW** and a toast says *"Session ready: MORNING DEW"*. You
run 4 stems; when the run finishes: *"Run done — 4 bounces (132 all-time)"*.
That all-time number survives restarts — it's stored with the extension's own
storage, not in your session.

## Settings

None. Enable it and it works.

## Try it in 2 minutes

1. Settings → Extensions → enable **Hello MixBridge**.
2. Switch to (or reconnect) any Pro Tools session → expect the greeting toast.
3. Bounce one short item → when the run completes, expect the summary toast
   with a running all-time total.
4. Quit and reopen MixBridge, bounce again → the total continued counting.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To know when sessions switch and bounces finish. |
| `queue:read` | Used by the run summary. |

It never touches your files, network, or Pro Tools.
