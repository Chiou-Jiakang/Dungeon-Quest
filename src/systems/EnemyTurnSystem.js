import GridMap from './GridMap.js';
import MovementSystem from './MovementSystem.js';
import EnemyAI from './EnemyAI.js';
import CombatSystem from './CombatSystem.js';
import Enemy from '../entities/Enemy.js';
import Player from '../entities/Player.js';

const same = (a, b) =>
  a.x === b.x && a.y === b.y;

const key = p => `${p.x},${p.y}`;

const ENEMY_EXP_REWARD = 50;

export default class EnemyTurnSystem {
  #grid;
  #player;
  #enemies;
  #movement;
  #ai;
  #combat = new CombatSystem();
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
        playerAction: 'invalid',
        turn: this.#turn,
        enemyActions: [],
        combatEvents: [],
        progression: null
      };
    }

    const next = {
      x: from.x + dx,
      y: from.y + dy
    };

    const target = this.#enemies.find(enemy =>
      enemy.isAlive() &&
      same(enemy.getPosition(), next)
    );

    const combatEvents = [];
    const enemyActions = [];

    let result;
    let playerAction;
    let progression = null;

    if (target) {
      const hit = this.#combat.attack(player, target);
      combatEvents.push(hit);

      if (hit.killed) {
        progression = player.gainExperience(ENEMY_EXP_REWARD);
      }

      playerAction = 'attack';

      result = {
        moved: false,
        reason: 'attack',
        from,
        to: { ...from }
      };
    } else {
      result = this.#movement.tryMove(
        player, dx, dy
      );

      playerAction = 'move';
    }

    return this.#finishTurn(
      result, playerAction, progression,
      combatEvents, enemyActions
    );
  }

  tryInventoryAction(id) {
    this.#validatePositions();

    const player = this.#player;
    const from = player.getPosition();
    const inventoryAction = player.useItem(id);

    const result = {
      moved: false,
      reason: inventoryAction.ok
        ? inventoryAction.action
        : inventoryAction.reason,
      from,
      to: { ...from }
    };

    if (!inventoryAction.ok) {
      return {
        ...result,
        playerAction: 'invalid',
        turn: this.#turn,
        enemyActions: [],
        combatEvents: [],
        progression: null,
        inventoryAction
      };
    }

    return this.#finishTurn(
      result, 'item', null,
      [], [], inventoryAction
    );
  }

  #finishTurn(
    result, playerAction, progression,
    combatEvents, enemyActions,
    inventoryAction = null
  ) {
    const player = this.#player;
    this.#turn++;

    for (const enemy of this.#enemies) {
      if (!player.isAlive()) break;
      if (!enemy.isAlive()) continue;

      const action = this.#ai.tick(enemy, player, {
        isOccupied: p =>
          this.isEnemyOccupied(p, enemy)
      });

      if (action.action === 'attack-ready') {
        const hit = this.#combat.attack(enemy, player);

        combatEvents.push(hit);

        enemyActions.push({
          id: enemy.id,
          ...action,
          action: 'attack',
          combatEvent: hit
        });
      } else {
        enemyActions.push({
          id: enemy.id,
          ...action
        });
      }
    }

    if (!player.isAlive()) {
      for (const enemy of this.#enemies) {
        enemy.evaluateState(false, 0);
      }
    }

    this.#validatePositions();

    return {
      ...result,
      playerAction,
      turn: this.#turn,
      enemyActions,
      combatEvents,
      progression,
      ...(inventoryAction ? { inventoryAction } : {})
    };
  }
}
