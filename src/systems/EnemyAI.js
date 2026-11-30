import GridMap from './GridMap.js';
import Enemy from '../entities/Enemy.js';
import Player from '../entities/Player.js';
import PathfindingSystem from './PathfindingSystem.js';

import {
  ENEMY_STATES as S
} from './EnemyStateMachine.js';

const same = (a, b) =>
  a.x === b.x && a.y === b.y;

const distance = (a, b) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export default class EnemyAI {
  #grid;
  #finder;

  constructor(grid) {
    if (!(grid instanceof GridMap)) {
      throw new TypeError('GridMap required.');
    }

    this.#grid = grid;
    this.#finder = new PathfindingSystem(grid);
  }

  tick(enemy, player, {
    isOccupied = () => false
  } = {}) {
    if (!(enemy instanceof Enemy) ||
        !(player instanceof Player) ||
        typeof isOccupied !== 'function') {
      throw new TypeError('Invalid AI dependencies.');
    }

    const from = enemy.getPosition();

    const result = action => ({
      state: enemy.state,
      action,
      from: { ...from },
      to: enemy.getPosition()
    });

    if (!enemy.isAlive()) {
      return result('dead');
    }

    const target = player.getPosition();
    const route = enemy.getPatrolRoute();

    const walkable = p =>
      this.#grid.isWalkable(p.x, p.y);

    if (!walkable(from) ||
        !walkable(target) ||
        route.some(p => !walkable(p))) {
      throw new RangeError('Invalid actor terrain.');
    }

    if (player.isAlive() && same(from, target)) {
      throw new RangeError('Overlapping living actors.');
    }

    if (isOccupied(from)) {
      throw new RangeError('Overlapping enemies.');
    }

    const blocked = p =>
      same(p, target) || isOccupied(p);

    const move = (next, action) => {
      if (!next ||
          !walkable(next) ||
          blocked(next) ||
          distance(from, next) !== 1) {
        return result('movement-blocked');
      }

      enemy.setPosition(next.x, next.y);

      enemy.evaluateState(
        player.isAlive(),
        distance(next, target)
      );

      return result(action);
    };

    const state = enemy.evaluateState(
      player.isAlive(),
      distance(from, target)
    );

    if (state === S.IDLE) {
      return result('idle');
    }

    if (state === S.ATTACK) {
      return result('attack-ready');
    }

    if (state === S.CHASE) {
      const path = this.#finder.findPath(
        from,
        target,
        { isBlocked: isOccupied }
      );

      if (!path || path.length < 2) {
        return result('chase-blocked');
      }

      return move(path[1], 'chase-moved');
    }

    const index = route.findIndex(
      p => same(p, from)
    );

    if (index >= 0) {
      const next = route[(index + 1) % route.length];

      if (blocked(next)) {
        return result('patrol-blocked');
      }

      return move(next, 'patrol-moved');
    }

    // Find the shortest reachable patrol reentry point.
    let best = null;

    for (const goal of route) {
      const path = this.#finder.findPath(
        from,
        goal,
        { isBlocked: blocked }
      );

      if (path && path.length > 1 &&
          (!best || path.length < best.length)) {
        best = path;
      }
    }

    if (!best) {
      return result('patrol-return-blocked');
    }

    return move(best[1], 'patrol-return-moved');
  }
}
