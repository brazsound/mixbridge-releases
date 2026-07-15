# Session Notes

A notepad that lives inside MixBridge and follows your Pro Tools session.
Revision notes, client feedback, printed-stem checklists — each session gets
its own page, saved automatically, right where you bounce. It's also the
reference extension for **panel UI**: a floating window whose content is
built by the extension itself.

## Example

The label calls with changes for **AURORA (MIX 5)**. You pop open the Notes
panel (puzzle-piece button, top right), type "vox +0.5 dB in bridge, print TV
mix again", and get back to work. Every bounce that finishes logs itself into
the notes with a timestamp — so the page becomes a little delivery receipt.
Next week you open a different song; the panel switches to that session's
notes by itself. Right-click any queue item → **Add to session notes** to jot
down what still needs printing.

## Settings

None. Notes are saved per session name, automatically, to the extension's
private storage on your machine.

## Try it in 2 minutes

1. Enable **Session Notes** → a puzzle-piece button appears top-right.
2. Click it → the panel opens. Type something; "Saved" flashes in the corner.
3. Close and reopen the panel — the note is still there. Drag the title bar,
   resize from the corner; it remembers its spot.
4. Switch Pro Tools sessions → the panel title and contents follow.
5. Bounce one item → a "✓ printed …" line appends itself.
6. Right-click a queue item → **Add to session notes**.

## Permissions it asks for

| Permission | Why |
| --- | --- |
| `events` | To follow session switches and log finished bounces. |
| `ui:panels` | The floating notes window itself. |
| `ui:menus` | The "Add to session notes" right-click action. |

The panel is fully sandboxed — it renders its own document and can't see or
touch the rest of the app beyond these permissions.
