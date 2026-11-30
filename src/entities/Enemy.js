import EnemyStateMachine from '../systems/EnemyStateMachine.js';

function integer(n, label, min = 0) {
  if (!Number.isSafeInteger(n) || n < min) {
    throw new RangeError(label);
  }

  return n;
}

function position(p) {
  return {
    x: integer(p?.x, 'x'),
    y: integer(p?.y, 'y')
  };
}

const equal = (a, b) =>
  a.x === b.x && a.y === b.y;

const distance = (a, b) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export default class Enemy {
  #position;
  #hp;
  #route;
  #fsm = new EnemyStateMachine();

  constructor({
    id = 'enemy-01',
    name = 'Goblin',
    x = 8,
    y = 5,
    maxHp = 40,
    attack = 6,
    defense = 2,
    detectionRange = 4,
    patrolRoute = []
  } = {}) {
    if (typeof id !== 'string' || !id.trim() ||
        typeof name !== 'string' || !name.trim()) {
      throw new TypeError('Invalid enemy identity.');
    }

    this.id = id;
    this.name = name;
    this.#position = position({ x, y });

    this.maxHp = integer(maxHp, 'maxHp', 1);
    this.attack = integer(attack, 'attack');
    this.defense = integer(defense, 'defense');

    this.detectionRange =
      integer(detectionRange, 'detectionRange', 1);

    this.#hp = this.maxHp;

    if (!Array.isArray(patrolRoute)) {
      throw new TypeError('Invalid patrol route.');
    }

    this.#route = Array.from(patrolRoute, position);

    const route = this.#route;

    if (route.length &&
        (route.length < 2 ||
         !equal(route[0], this.#position) ||
         new Set(route.map(p => `${p.x},${p.y}`)).size !== route.length ||
         route.some((p, i) =>
           distance(p, route[(i + 1) % route.length]) !== 1))) {
      throw new RangeError(
        'Patrol must be a unique, closed cardinal route starting at spawn.'
      );
    }

    Object.freeze(this);
  }

  get x() { return this.#position.x; }
  get y() { return this.#position.y; }
  get hp() { return this.#hp; }
  get state() { return this.#fsm.state; }

  getPosition() {
    return { ...this.#position };
  }

  getPatrolRoute() {
    return this.#route.map(p => ({ ...p }));
  }

  isAlive() {
    return this.#hp > 0;
  }

  setPosition(x, y) {
    const next = position({ x, y });

    if (!this.isAlive()) {
      throw new Error('Dead enemy cannot move.');
    }

    this.#position = next;

    return this.getPosition();
  }

  evaluateState(playerAlive, distance) {
    return this.#fsm.update({
      alive: this.isAlive(),
      playerAlive,
      distance,
      detectionRange: this.detectionRange,
      hasPatrol: this.#route.length > 0
    });
  }

  takeDamage(amount) {
    integer(amount, 'damage');

    const applied = Math.min(amount, this.#hp);

    this.#hp -= applied;

    if (!this.isAlive()) {
      this.#fsm.update({ alive: false });
    }

    return applied;
  }

  heal(amount) {
    integer(amount, 'healing');

    if (!this.isAlive()) return 0;

    const applied = Math.min(
      amount,
      this.maxHp - this.#hp
    );

    this.#hp += applied;

    return applied;
  }
}
