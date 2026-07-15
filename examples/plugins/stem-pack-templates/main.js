/**
 * Stem Pack Templates — your standard deliverables, pre-typed.
 *
 * When Pro Tools opens a session and the MixBridge queue is empty, this
 * extension fills it with your named stem pack. Define "Mix, Instrumental,
 * Acapella, TV Mix" once and every new session starts ready to run.
 *
 * Demonstrates: queue:write — extensions that DRIVE the app, not just watch.
 */

const subs = [];

export default {
  activate(ctx) {
    subs.push(
      ctx.on('session.switched', async ({ session }) => {
        try {
          const [enabled, rawTemplate] = await Promise.all([
            ctx.settings.get('autoFill'),
            ctx.settings.get('template'),
          ]);
          if (enabled !== true) return;

          const names = String(rawTemplate || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          if (names.length === 0) return;

          // Respect existing work: only fill a completely empty queue.
          const queue = await ctx.queue.list();
          if (queue.length > 0) return;

          for (const name of names) {
            await ctx.queue.add({ type: 'bounce_normal', outputName: name });
          }
          ctx.ui.notify(
            'Stem pack loaded: ' + names.length + ' bounce' + (names.length === 1 ? '' : 's') +
            (session.name ? ' for "' + session.name + '"' : '')
          );
          ctx.log.info('Filled queue with template: ' + names.join(', '));
        } catch (e) {
          ctx.log.error('Template fill failed: ' + e.message);
        }
      })
    );

    ctx.log.info('Stem Pack Templates active');
  },

  deactivate() {
    for (const off of subs) off();
    subs.length = 0;
  },
};
