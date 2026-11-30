import GridMap from './GridMap.js';
import MovementSystem from './MovementSystem.js';
import EnemyAI from './EnemyAI.js';
import Enemy from '../entities/Enemy.js';
import Player from '../entities/Player.js';

const same = (a, b) =>
  a.x === b.x && a.y === b.y;

const key = p => `${p.x},${p.y}`;

export default class EnemyTurnSystem {
  #grid;
  #player;
  #enemies;
  #movement;
  #ai;
  #turn = 0;

  constructor(grid, player, enemies) {
    if (!(grid instanceof GridMap) ||
        !(player instanceof Player) ||
        !Array.isArray(enemies) ||
        Array.from(enemies).some(e => !(e instanceof Enemy))) {
      throw new TypeError('Invalid turn dependencies.');
    }

    this.#grid = grid;
    this.#player = player;
    this.#enemies = [...enemies];
    this.#movement = new MovementSystem(grid);
    this.#ai = new EnemyAI(grid);

    const ids = new Set();

    for (const enemy of this.#enemies) {
      if (ids.has(enemy.id)) {
        throw new RangeError('Duplicate enemy ID.');
      }

      ids.add(enemy.id);

      if (enemy.getPatrolRoute().some(
        p => !grid.isWalkable(p.x, p.y)
      )) {
        throw new RangeError('Invalid patrol terrain.');
      }
    }

    this.#validatePositions();

    const p = player.getPosition();

    for (const enemy of this.#enemies) {
      const e = enemy.getPosition();

      enemy.evaluateState(
        player.isAlive(),
        Math.abs(e.x - p.x) + Math.abs(e.y - p.y)
      );
    }
  }

  get turn() {
    return this.#turn;
  }

  get enemies() {
    return [...this.#enemies];
  }

  get movementSystem() {
    return this.#movement;
  }

  #validatePositions() {
    const player = this.#player.getPosition();
    const grid = this.#grid;

    if (!grid.isWalkable(player.x, player.y)) {
      throw new RangeError('Invalid player position.');
    }

    const occupied = new Set([key(player)]);

    for (const enemy of this.#enemies) {
      if (!enemy.isAlive()) continue;

      const p = enemy.getPosition();

      if (!grid.isWalkable(p.x, p.y) ||
          occupied.has(key(p))) {
        throw new RangeError('Invalid enemy occupancy.');
      }

      occupied.add(key(p));
    }
  }

  isEnemyOccupied(position, except = null) {
    return this.#enemies.some(enemy =>
      enemy !== except &&
      enemy.isAlive() &&
      same(enemy.getPosition(), position)
    );
  }

  tryPlayerMove(dx, dy) {
    this.#validatePositions();

    const player = this.#player;
    const from = player.getPosition();

    if (!this.#movement.canMove(player, dx, dy)) {
      return {
        ...this.#movement.tryMove(player, dx, dy),
        turn: this.#turn,
        enemyActions: []
      };
    }

    const next = {
      x: from.x + dx,
      y: from.y + dy
    };

    if (this.isEnemyOccupied(next)) {
      return {
        moved: false,
        reason: 'enemy-occupied',
        from,
        to: { ...from },
        turn: this.#turn,
        enemyActions: []
      };
    }

    const result = this.#movement.tryMove(
      player, dx, dy
    );

    this.#turn++;

    const enemyActions = [];

    for (const enemy of this.#enemies) {
      const action = this.#ai.tick(enemy, player, {
        isOccupied: p =>
          this.isEnemyOccupied(p, enemy)
      });

      enemyActions.push({
        id: enemy.id,
        ...action
      });
    }

    this.#validatePositions();

    return {
      ...result,
      turn: this.#turn,
      enemyActions
    };
  }
}
