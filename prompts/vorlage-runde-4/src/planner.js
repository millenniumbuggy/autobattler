// Lässt den Computer in kleinen Zeitscheiben planen, während der Spieler sein Heer aufstellt.
import { planSide, LEVELS } from './campaign.js';
import { createRandom } from './battle.js';

export function createPlanner(state, side) {
  const random = createRandom(state.seed * 977 + state.battle * 31 + side);
  const run = planSide(JSON.parse(JSON.stringify(state)), side, { ...LEVELS[state.difficulty], random });
  let best = null; let done = false; let timer = 0;
  const work = (budget) => {
    const end = performance.now() + budget;
    while (!done && performance.now() < end) {
      const step = run.next();
      if (step.value) best = step.value;
      done = step.done;
    }
  };
  const loop = () => { work(7); if (!done) timer = setTimeout(loop, 9); };
  timer = setTimeout(loop, 60);
  return {
    // Liefert den bisher besten Plan. Ist noch keiner fertig, wird kurz zu Ende gerechnet.
    finish() { clearTimeout(timer); while (!best && !done) work(50); return best; },
    cancel() { clearTimeout(timer); }
  };
}
