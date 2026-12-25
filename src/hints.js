import { canLevel } from './campaign.js';

export const HINTS = Object.freeze({
  place: 'Tippe eine Einheit an und dann ein Feld in deiner Zone. Mit der Maus kannst du sie auch ziehen.',
  flank: 'Reiter dürfen links und rechts weiter vorn stehen. Bist du fertig, geht es mit "Zum Angriff!" los.',
  shields: 'Er stürmt! Schilde hoch halbiert jetzt seinen Schaden.',
  storm: 'Jetzt lohnt sich dein Sturm.',
  rally: 'Sammeln holt fliehende Trupps zurück.',
  grow: 'Sein altes Heer bleibt stehen, wo es war. Wirb an, was dagegen stark ist.',
  level: 'Der grüne Pfeil zeigt: Dieser Trupp hat genug Erfahrung für die nächste Stufe.'
});

export function nextHint({ phase, state, scene, settings, recruited = false }) {
  if (!settings?.hints || !state) return null;
  const seen = new Set(settings.seen ?? []);
  const fresh = (key) => !seen.has(key);
  if (phase === 'plan') {
    if (state.battle === 1 && !recruited && fresh('place')) return 'place';
    if (state.battle === 1 && recruited && fresh('flank')) return 'flank';
    if (state.battle === 2 && state.sides[0].offers?.length) return null;
    if (state.battle === 2 && fresh('grow')) return 'grow';
    if (fresh('level') && state.sides[0].troops.some((troop) => canLevel(state, 0, troop))) return 'level';
    return null;
  }
  if (phase !== 'fight' || !scene) return null;
  const enemyStorm = scene.orders?.[1];
  const ownUsed = scene.usedOrders?.[0] ?? [];
  const enemyUsed = scene.usedOrders?.[1] ?? [];
  if (enemyStorm?.key === 'storm' && scene.time < enemyStorm.until && !ownUsed.includes('shields') && fresh('shields')) return 'shields';
  const own = (scene.troops ?? []).filter((troop) => troop.side === 0 && !troop.standard);
  if (state.battle === 1 && enemyUsed.includes('storm') && own.length && own.filter((troop) => troop.state === 'fight').length / own.length > 0.4 && fresh('storm')) return 'storm';
  if (own.filter((troop) => troop.state === 'flight').length >= 3 && fresh('rally')) return 'rally';
  return null;
}

export function reportTroops(outcome) {
  return [0, 1].map((side) => (outcome.troops ?? [])
    .filter((troop) => troop.side === side)
    .sort((a, b) => b.dealt - a.dealt || a.id - b.id)
    .slice(0, 6));
}
