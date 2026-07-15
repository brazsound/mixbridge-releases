/**
 * Studio Log — a quiet diary of your bounce life.
 *
 * Tracks total bounces, per-day counts, daily streaks, and your personal
 * record day. Celebrates milestones without ever interrupting a run.
 *
 * Demonstrates: persistent per-plugin storage. Everything stays local.
 */

const subs = [];
const MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];

function today() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function yesterday() {
  const d = new Date(Date.now() - 86400000);
  return d.toISOString().slice(0, 10);
}

export default {
  activate(ctx) {
    subs.push(
      ctx.on('bounce.completed', async () => {
        try {
          const day = today();
          const stats = (await ctx.storage.get('stats')) || {
            total: 0,
            days: {},
            record: { day: '', count: 0 },
            streak: 0,
            lastDay: '',
          };

          stats.total += 1;
          stats.days[day] = (stats.days[day] || 0) + 1;

          // Streak: consecutive days with at least one bounce.
          if (stats.lastDay !== day) {
            stats.streak = stats.lastDay === yesterday() ? stats.streak + 1 : 1;
            stats.lastDay = day;
          }

          const celebrate = (await ctx.settings.get('celebrations')) !== false;
          let toast = null;

          if (stats.days[day] > stats.record.count) {
            const isNewRecord = stats.record.count > 0 && stats.record.day !== day;
            stats.record = { day: day, count: stats.days[day] };
            if (celebrate && isNewRecord) {
              toast = 'New record day: ' + stats.days[day] + ' bounces! 🏆';
            }
          }

          if (celebrate && MILESTONES.includes(stats.total)) {
            toast = stats.total + ' bounces all-time — Studio Log salutes you 🎛️';
          }

          // Trim old days so storage stays tiny (~1 year).
          const keys = Object.keys(stats.days).sort();
          while (keys.length > 366) delete stats.days[keys.shift()];

          await ctx.storage.set('stats', stats);
          if (toast) ctx.ui.notify(toast);
        } catch (e) {
          ctx.log.error('Studio Log: ' + e.message);
        }
      })
    );

    subs.push(
      ctx.on('run.completed', async ({ itemCount }) => {
        try {
          const stats = (await ctx.storage.get('stats')) || { total: 0, days: {}, streak: 0 };
          const day = stats.days ? stats.days[today()] || 0 : 0;
          ctx.log.info(
            'Run of ' + itemCount + ' done — today: ' + day +
            ', all-time: ' + stats.total + ', streak: ' + stats.streak + ' day(s)'
          );
        } catch (e) {
          ctx.log.error('Studio Log: ' + e.message);
        }
      })
    );

    ctx.log.info('Studio Log active — check the support log for your stats');
  },

  deactivate() {
    for (const off of subs) off();
    subs.length = 0;
  },
};
