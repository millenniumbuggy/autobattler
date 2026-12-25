const NAMES = {
  heavy: ['Pullos Männer', 'Vorenus\' Männer', 'Die Sechste Kohorte', 'Scaevas Kohorte'],
  light: ['Balventius\' Schar', 'Die Frühaufsteher', 'Petronius\' Schar'],
  archer: ['Kydons Schützen', 'Aristions Schützen', 'Die Falkenaugen'],
  cavalry: ['Volusenus\' Reiter', 'Varus\' Reiter', 'Die Staubwolke']
};
const RANK = { easy: 0, normal: 1, hard: 2 };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function veteranSlots(progress) {
  const won = Object.values(progress).filter((entry) => entry?.won > 0).length;
  return won >= 3 ? 2 : won >= 1 ? 1 : 0;
}

export function veteranCandidates(state) {
  const seen = new Set();
  return [...state.sides[0].troops]
    .sort((a, b) => b.kills - a.kills || a.id - b.id)
    .filter((troop) => {
      if (seen.has(troop.key)) return false;
      seen.add(troop.key);
      return true;
    })
    .slice(0, 3);
}

export function veteranName(type, veterans) {
  const names = NAMES[type] ?? [];
  const used = new Set(veterans.map((veteran) => veteran.name));
  const free = names.find((name) => !used.has(name));
  if (free) return free;
  for (let index = 2; index < ROMAN.length; index += 1) {
    const candidate = `${names[0]} ${ROMAN[index]}`;
    if (!used.has(candidate)) return candidate;
  }
  let index = ROMAN.length;
  while (used.has(`${names[0]} ${index}`)) index += 1;
  return `${names[0]} ${index}`;
}

export function foeVeterans(difficulty, count) {
  if (difficulty === 'easy') return 0;
  return difficulty === 'hard' ? count + 1 : count;
}

export function recordCampaign(progress, state) {
  if (!state.over) return progress;
  const entry = progress[state.enemy] ??= { won: 0, lost: 0, best: null };
  entry.won ??= 0; entry.lost ??= 0; entry.best ??= null;
  if (state.winner === 0) {
    entry.won += 1;
    const candidate = { difficulty: state.difficulty, battles: state.battle };
    if (!entry.best || RANK[state.difficulty] > RANK[entry.best.difficulty] || (RANK[state.difficulty] === RANK[entry.best.difficulty] && state.battle < entry.best.battles)) entry.best = candidate;
  } else {
    entry.lost += 1;
  }
  return progress;
}
