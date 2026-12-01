import Player from '../entities/Player.js';
import Enemy from '../entities/Enemy.js';
import { effectiveCombatAttack } from '../data/bossRules.js';

export function calculateDamage(attack, defense) {
  if (!Number.isSafeInteger(attack) || attack < 0 ||
      !Number.isSafeInteger(defense) || defense < 0) {
    throw new RangeError('Invalid combat attributes.');
  }

  return Math.max(1, attack - defense);
}

const actorId = actor =>
  actor instanceof Player ? 'player' : actor.id;

export default class CombatSystem {
  attack(attacker, defender) {
    const opposingActors =
      (attacker instanceof Player &&
       defender instanceof Enemy) ||
      (attacker instanceof Enemy &&
       defender instanceof Player);

    if (!opposingActors) {
      throw new TypeError('Opposing actors required.');
    }

    if (!attacker.isAlive() || !defender.isAlive()) {
      throw new Error('Dead actors cannot participate.');
    }

    const from = attacker.getPosition();
    const to = defender.getPosition();

    const distance =
      Math.abs(from.x - to.x) +
      Math.abs(from.y - to.y);

    if (distance !== 1) {
      throw new RangeError('Target must be adjacent.');
    }

    const hpBefore = defender.hp;

    const rawDamage = calculateDamage(
      effectiveCombatAttack(attacker),
      defender.defense
    );

    const damage = defender.takeDamage(rawDamage);

    return Object.freeze({
      type: 'attack',
      attackerId: actorId(attacker),
      defenderId: actorId(defender),
      rawDamage,
      damage,
      hpBefore,
      hpAfter: defender.hp,
      killed: hpBefore > 0 && !defender.isAlive()
    });
  }
}
