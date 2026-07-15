/**
 * Session Notes — the reference extension for panel UI (ui:panels).
 *
 * A per-session notepad rendered in the extension's own sandboxed document.
 * Demonstrates:
 *   - Building panel UI with plain DOM (MixBridge theme tokens come free)
 *   - ctx.ui.panel: title, size, visibility
 *   - Following the session via events
 *   - ctx.ui.addQueueItemMenuAction (append a queue item's name to the notes)
 *   - Debounced persistence with ctx.storage
 */

const subs = [];
let currentSession = '';
let saveTimer = null;
let textarea = null;
let statusEl = null;
let headerEl = null;

function keyFor(session) {
  return 'notes:' + (session || '(no session)');
}

function buildUi(ctx) {
  document.body.innerHTML = '';

  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-direction:column;height:100vh;padding:12px;box-sizing:border-box;gap:8px';

  headerEl = document.createElement('div');
  headerEl.style.cssText = 'font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:8px';
  const sessionLabel = document.createElement('span');
  sessionLabel.textContent = 'No session';
  sessionLabel.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  statusEl = document.createElement('span');
  statusEl.textContent = '';
  statusEl.style.flexShrink = '0';
  headerEl.appendChild(sessionLabel);
  headerEl.appendChild(statusEl);
  headerEl._sessionLabel = sessionLabel;

  textarea = document.createElement('textarea');
  textarea.placeholder = 'Notes for this session — revisions, client feedback, what still needs printing…';
  textarea.style.cssText =
    'flex:1;resize:none;background:var(--surface);color:var(--text);border:1px solid var(--border);' +
    'border-radius:var(--radius);padding:10px;font:inherit;line-height:1.6;outline:none;min-height:0';
  textarea.addEventListener('focus', function () { textarea.style.borderColor = 'var(--accent)'; });
  textarea.addEventListener('blur', function () { textarea.style.borderColor = 'var(--border)'; });
  textarea.addEventListener('input', function () { scheduleSave(ctx); });

  root.appendChild(headerEl);
  root.appendChild(textarea);
  document.body.appendChild(root);
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function scheduleSave(ctx) {
  setStatus('…');
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(function () {
    ctx.storage.set(keyFor(currentSession), textarea.value).then(function () {
      setStatus('Saved');
      setTimeout(function () { setStatus(''); }, 1200);
    }).catch(function () { setStatus('Save failed'); });
  }, 400);
}

async function loadSession(ctx, name) {
  currentSession = name || '';
  if (headerEl && headerEl._sessionLabel) {
    headerEl._sessionLabel.textContent = currentSession ? currentSession : 'No session';
  }
  const saved = await ctx.storage.get(keyFor(currentSession));
  if (textarea) textarea.value = typeof saved === 'string' ? saved : '';
  await ctx.ui.panel.setTitle(currentSession ? 'Notes — ' + currentSession : 'Session Notes');
}

function appendLine(ctx, line) {
  if (!textarea) return;
  textarea.value = (textarea.value ? textarea.value.replace(/\s+$/, '') + '\n' : '') + line;
  scheduleSave(ctx);
}

export default {
  async activate(ctx) {
    buildUi(ctx);
    await ctx.ui.panel.setSize({ width: 400, height: 480 });
    await loadSession(ctx, '');

    // Follow the Pro Tools session.
    subs.push(ctx.on('session.switched', function (payload) {
      loadSession(ctx, payload && payload.session ? payload.session.name : '').catch(function () {});
    }));

    // Log finished bounces into the notes automatically.
    subs.push(ctx.on('bounce.completed', function (payload) {
      const name = payload && payload.item ? payload.item.outputName : '';
      if (name) appendLine(ctx, '✓ printed ' + name + ' — ' + new Date().toLocaleTimeString());
    }));

    // Right-click any queue item → jot it into the notes.
    subs.push(ctx.ui.addQueueItemMenuAction('Add to session notes', function (item) {
      appendLine(ctx, '• ' + item.outputName);
      ctx.ui.panel.open().catch(function () {});
    }));
  },

  deactivate() {
    if (saveTimer) clearTimeout(saveTimer);
    for (const off of subs) {
      try { off(); } catch (e) { /* ignore */ }
    }
    subs.length = 0;
  },
};
