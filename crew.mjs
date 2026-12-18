import { nearest, range } from './public/field.mjs';
// A provider can suggest a bounded task. Only the simulation changes resources.
export function advisor(env = process.env, request = fetch) {
  const { CREW_URL: url, CREW_MODEL: model, CREW_KEY: key } = env;
  const limit = Number(env.CREW_CALLS_PER_HOUR);
  if (
    !url ||
    !model ||
    !key ||
    !url.startsWith('https://') ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 1000
  )
    return null;
  let windowStart = 0,
    calls = 0,
    busy = false;
  return async function talk(w, p, message) {
    const a = nearest(w.agents, p);
    if (p.mode !== 'foot' || range(a, p) > 5) return 'Approach a crew member on foot';
    if (typeof message !== 'string' || !message.trim() || message.length > 240)
      return 'Enter a short question';
    if (Date.now() - windowStart >= 3600000) {
      calls = 0;
      windowStart = Date.now();
    }
    if (busy || calls >= limit) return 'Crew channel busy or hourly limit reached';
    busy = true;
    calls++;
    try {
      const context = {
        name: a.name,
        job: a.job,
        goal: a.goal,
        trust: a.trust,
        energy: a.energy,
        food: w.food,
        ore: w.ore,
        science: w.science,
        shift: w.cycles,
      };
      const response = await request(url, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          max_tokens: 160,
          messages: [
            {
              role: 'system',
              content:
                'Play a fictional planetary crew member. Respond in the user language. Output JSON only with reply (short text) and task (Survey, Study, Harvest or Rest). Never claim real scientific findings. Simulation state ' +
                JSON.stringify(context),
            },
            { role: 'user', content: message },
          ],
        }),
      });
      if (!response.ok) throw Error();
      const { reply, task } = JSON.parse((await response.json()).choices[0].message.content);
      if (typeof reply !== 'string' || !['Survey', 'Study', 'Harvest', 'Rest'].includes(task)) throw Error();
      if (range(a, p) > 5 || p.mode !== 'foot') return 'Crew out of range';
      a.assignment = { task, until: w.cycles + 2 };
      return a.name + ' / AI · ' + reply.slice(0, 480);
    } catch {
      return 'AI provider unavailable or response invalid';
    } finally {
      busy = false;
    }
  };
}
