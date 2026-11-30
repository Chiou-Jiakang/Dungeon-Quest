import GridMap from './GridMap.js';
import Enemy from '../entities/Enemy.js';
import Player from '../entities/Player.js';

import {
  ENEMY_STATES as S
} from './EnemyStateMachine.js';

const same = (a, b) =>
  a.x === b.x && a.y === b.y;

export default class EnemyAI {
  #grid;

  constructor(grid) {
    if (!(grid instanceof GridMap)) {
      throw new TypeError('GridMap required.');
    }

    this.#grid = grid;
  }

  tick(enemy, player) {
    if (!(enemy instanceof Enemy) ||
        !(player instanceof Player)) {
      throw new TypeError('Enemy and Player required.');
    }

    const from = enemy.getPosition();

    const result = action => ({
      state: enemy.state,
      action,
      from: { ...from },
      to: enemy.getPosition()
    });

    if (!enemy.isAlive()) return result('dead');

    const target = player.getPosition();
    const route = enemy.getPatrolRoute();

    const walkable = p =>
      this.#grid.isWalkable(p.x, p.y);

    if (!walkable(from) ||
        !walkable(target) ||
        route.some(p => !walkable(p))) {
      throw new RangeError(
        'Invalid enemy, player or patrol terrain.'
      );
    }

    if (player.isAlive() && same(from, target)) {
      throw new RangeError('Overlapping living actors.');
    }

    const distance =
      Math.abs(from.x - target.x) +
      Math.abs(from.y - target.y);

    const state = enemy.evaluateState(
      player.isAlive(),
      distance
    );

    if (state === S.IDLE) {
      return result('idle');
    }

    if (state === S.CHASE) {
      return result('chase-pending');
    }

    if (state === S.ATTACK) {
      return result('attack-ready');
    }

    const index = route.findIndex(
      p => same(p, from)
    );

    if (index < 0) {
      return result('patrol-rejoin-pending');
    }

    const next = route[(index + 1) % route.length];

    if (same(next, target)) {
      return result('patrol-blocked');
    }

    enemy.setPosition(next.x, next.y);

    return result('patrol-moved');
  }
}
