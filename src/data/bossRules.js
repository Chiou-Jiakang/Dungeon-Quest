
export const BOSS_ID = 'boss-01';

export function isBoss(actor) {
  return actor?.id === BOSS_ID;
}

export function bossPhase(actor) {
  if (!isBoss(actor)) return null;
  if (!actor.isAlive()) return 0;

  return actor.hp <= actor.maxHp / 2 ? 2 : 1;
}

export function effectiveCombatAttack(actor) {
  return actor.attack + (bossPhase(actor) === 2 ? 4 : 0);
}
