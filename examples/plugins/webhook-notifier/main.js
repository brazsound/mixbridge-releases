/**
 * Webhook Notifier — real-world example extension.
 *
 * Demonstrates the full v0 API working together:
 *   - manifest-declared settings  (ctx.settings.get)
 *   - lifecycle events            (ctx.on)
 *   - allowlisted network access  (ctx.fetch — only the domains in
 *                                  plugin.json's allowedDomains work)
 *
 * Works with Slack incoming webhooks and Discord webhooks: both accept a
 * simple JSON POST. Configure the URL in Settings → Extensions.
 */

const subs = [];

async function post(ctx, text) {
  const url = await ctx.settings.get('webhookUrl');
  if (!url || typeof url !== 'string' || !url.startsWith('https://')) {
    ctx.log.warn('No webhook URL configured — set one in Settings → Extensions');
    return;
  }
  // Slack expects {text}; Discord expects {content}. Send both — each service
  // ignores the field it doesn't know.
  const res = await ctx.fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, content: text }),
  });
  if (!res.ok) {
    ctx.log.error('Webhook returned ' + res.status + ' ' + res.statusText);
    ctx.ui.notify('Webhook failed (' + res.status + ')', 'warning');
  }
}

export default {
  activate(ctx) {
    subs.push(
      ctx.on('run.completed', ({ session, itemCount }) => {
        const name = session.name || 'session';
        post(ctx, '✅ MixBridge: ' + itemCount + ' bounce' + (itemCount === 1 ? '' : 's') +
          ' finished in "' + name + '"').catch((e) => ctx.log.error(e.message));
      })
    );

    subs.push(
      ctx.on('batch.completed', ({ sessionCount }) => {
        post(ctx, '🏁 MixBridge: batch of ' + sessionCount + ' session' +
          (sessionCount === 1 ? '' : 's') + ' complete').catch((e) => ctx.log.error(e.message));
      })
    );

    subs.push(
      ctx.on('bounce.failed', async ({ session, item, error }) => {
        const enabled = await ctx.settings.get('notifyOnFailure');
        if (enabled !== true) return;
        post(ctx, '❌ MixBridge: "' + item.outputName + '" failed in "' +
          (session.name || 'session') + '" — ' + error).catch((e) => ctx.log.error(e.message));
      })
    );

    ctx.log.info('Webhook Notifier active');
  },

  deactivate() {
    for (const off of subs) off();
    subs.length = 0;
  },
};
