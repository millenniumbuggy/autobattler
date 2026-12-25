// Balance-Messung. Aufruf: npm run balance -- [Feldzüge je Gegner] [Grad] [Befehle: keine|regel|konter] [Gegner, mit Komma]
// Rom plant wie ein mittlerer Spieler (4 Pläne). Befehle "konter": Schilde gegen seinen Sturm, danach selbst stürmen.
import { ROSTERS, UNITS, PACKS } from '../src/catalog.js';
import { LEVELS, createCampaign, planNow, prepareBattle, applyResult, nextBattle, commandArmy } from '../src/campaign.js';
import { createRandom, runBattle, giveOrder } from '../src/battle.js';

const [, , runs = '12', level = 'normal', orders = 'konter', only = 'all'] = process.argv;
const enemies = only === 'all' ? Object.keys(ROSTERS).slice(1) : only.split(',');
const units = {};

function counter(B) {
  const own = B.troops.filter((t) => t.side === 0 && !t.standard); const active = own.filter((t) => t.state === 'march' || t.state === 'fight');
  const engaged = active.filter((t) => t.engaged > 0.3).length / (active.length || 1); const foe = B.orders[1]; const storming = foe.key === 'storm' && B.time < foe.until;
  if (storming && B.time < foe.until - 3) giveOrder(B, 0, 'shields');
  else if (engaged > 0.4 && B.usedOrders[1].includes('storm') && !storming) giveOrder(B, 0, 'storm');
  if (own.filter((t) => t.state === 'flight' && t.alive).length >= 3) giveOrder(B, 0, 'rally');
}
const commander = { keine: () => {}, regel: (B) => commandArmy(B, 0), konter: counter }[orders];

console.log(`Grad ${LEVELS[level].name}, Befehle ${orders}, ${runs} Feldzüge je Gegner`);
for (const enemy of enemies) {
  let won = 0; let battles = 0; let wins = 0; let time = 0; let lead = 0; let limit = 0; const { samples, foresight } = LEVELS[level];
  for (let run = 0; run < +runs; run += 1) {
    const random = createRandom(run * 77 + 5);
    const state = createCampaign({ enemy, difficulty: level, pack: Object.keys(PACKS)[run % 3], seed: run + 1 });
    while (!state.over) {
      const mine = planNow(state, 0, { samples: 4, foresight: 1, random }); const theirs = planNow(state, 1, { samples, foresight, random });
      state.sides = [mine, theirs];
      const B = prepareBattle(state); runBattle(B, (x) => { commandArmy(x, 1); commander(x); });
      battles += 1; wins += B.winner === 0; time += B.time; limit += B.reason === 'time'; lead += B.survivors[0] / B.startValue[0] - B.survivors[1] / B.startValue[1];
      for (const t of applyResult(state, B).troops) { const u = (units[t.key] ??= { n: 0, dealt: 0, cost: 0 }); u.n += 1; u.dealt += t.dealt; u.cost += UNITS[t.key].cost; }
      nextBattle(state);
    }
    won += state.winner === 0;
  }
  console.log(`${enemy.padEnd(11)} Feldzüge ${won}/${runs}  Schlachten je Feldzug ${(battles / runs).toFixed(1)}  Siege ${Math.round((100 * wins) / battles)} %  Vorsprung ${Math.round((100 * lead) / battles)}  Dauer ${(time / battles).toFixed(1)} s  Zeitlimit ${limit}`);
}
console.log('\nSchaden je Denar und Schlacht');
for (const [key, u] of Object.entries(units).sort()) console.log(`${key.padEnd(24)} ${(u.dealt / u.cost).toFixed(0).padStart(4)}   Einsätze ${u.n}`);
