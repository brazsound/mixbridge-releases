/**
 * Hello MixBridge — the example extension.
 *
 * Shows the three things almost every extension needs:
 *   1. Reacting to lifecycle events        (ctx.on)
 *   2. Talking to the user                 (ctx.ui.notify)
 *   3. Remembering things between launches (ctx.storage)
 *
 * Install: copy this folder into the MixBridge extensions folder
 * (Settings → Extensions → "Open extensions folder"), hit Rescan, enable it.
 */

const subscriptions = [];

export default {
  async activate(ctx) {
    ctx.log.info('Hello MixBridge activated on app v' + ctx.appVersion);

    // Count completed bounces across sessions, forever.
    subscriptions.push(
      ctx.on('bounce.completed', async ({ item }) => {
        const count = ((await ctx.storage.get('bounceCount')) || 0) + 1;
        await ctx.storage.set('bounceCount', count);
        ctx.log.info('Bounce #' + count + ': ' + item.outputName);
      })
    );

    // Celebrate finished runs with a queue summary.
    subscriptions.push(
      ctx.on('run.completed', async ({ itemCount }) => {
        const total = (await ctx.storage.get('bounceCount')) || 0;
        ctx.ui.notify(
          'Run done — ' + itemCount + ' bounce' + (itemCount === 1 ? '' : 's') +
          ' (' + total + ' all-time)'
        );
      })
    );

    // Say hi when a session shows up.
    subscriptions.push(
      ctx.on('session.switched', ({ session }) => {
        ctx.log.info('Session opened: ' + session.name);
      })
    );
  },

  deactivate() {
    for (const off of subscriptions) off();
    subscriptions.length = 0;
  },
};
