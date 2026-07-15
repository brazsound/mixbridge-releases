/**
 * Delivery Checker — validates the bounce queue against your delivery spec.
 *
 * The moment a run starts, it checks that every required stem is in the queue
 * and that no two items share a name. A missing "Instrumental" gets caught at
 * second zero instead of after a 40-minute batch.
 *
 * Demonstrates: queue:read + manifest settings + lifecycle events.
 */

const subs = [];
let lastWarnAt = 0;

async function validate(ctx) {
  const [rawRequired, warnDupes, queue] = await Promise.all([
    ctx.settings.get('requiredStems'),
    ctx.settings.get('warnOnDuplicates'),
    ctx.queue.list(),
  ]);

  const names = queue.map((item) => item.outputName);
  const lower = names.map((n) => n.toLowerCase());
  const problems = [];

  // Required stems: each must appear in at least one queue item name.
  const required = String(rawRequired || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const missing = required.filter(
    (req) => !lower.some((name) => name.includes(req.toLowerCase()))
  );
  if (missing.length > 0) {
    problems.push('Missing: ' + missing.join(', '));
  }

  // Duplicate output names overwrite each other on disk.
  if (warnDupes !== false) {
    const seen = new Set();
    const dupes = new Set();
    for (const name of lower) {
      if (seen.has(name)) dupes.add(name);
      seen.add(name);
    }
    if (dupes.size > 0) {
      problems.push('Duplicates: ' + Array.from(dupes).join(', '));
    }
  }

  return problems;
}

export default {
  activate(ctx) {
    subs.push(
      // Fires as the first item of a run begins — early enough to hit Stop.
      ctx.on('bounce.starting', async () => {
        // One check per run, not one per queue item.
        if (Date.now() - lastWarnAt < 15000) return;
        lastWarnAt = Date.now();
        try {
          const problems = await validate(ctx);
          if (problems.length > 0) {
            ctx.ui.notify('Delivery spec: ' + problems.join(' · '), 'warning');
            ctx.log.warn('Spec check failed: ' + problems.join(' | '));
          } else {
            ctx.log.info('Delivery spec check passed');
          }
        } catch (e) {
          ctx.log.error('Spec check error: ' + e.message);
        }
      })
    );

    ctx.log.info('Delivery Checker active');
  },

  deactivate() {
    for (const off of subs) off();
    subs.length = 0;
  },
};
