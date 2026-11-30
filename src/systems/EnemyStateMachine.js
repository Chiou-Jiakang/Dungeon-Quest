export const ENEMY_STATES = Object.freeze({
  IDLE: 'IDLE', PATROL: 'PATROL', CHASE: 'CHASE',
  ATTACK: 'ATTACK', DEAD: 'DEAD'
});

const S = ENEMY_STATES;

export default class EnemyStateMachine {
  #state = S.IDLE;

  get state() {
    return this.#state;
  }

  update({ alive, playerAlive, distance, detectionRange, hasPatrol }) {
    if (this.#state === S.DEAD) return S.DEAD;

    if (typeof alive !== 'boolean') {
      throw new TypeError('Invalid alive flag.');
    }

    if (!alive) return this.#state = S.DEAD;

    if (typeof playerAlive !== 'boolean' ||
        typeof hasPatrol !== 'boolean' ||
        !Number.isSafeInteger(detectionRange) ||
        detectionRange < 1 ||
        (playerAlive &&
          (!Number.isSafeInteger(distance) || distance < 0))) {
      throw new TypeError('Invalid FSM context.');
    }

    if (playerAlive && distance <= 1) {
      return this.#state = S.ATTACK;
    }

    if (playerAlive && distance <= detectionRange) {
      return this.#state = S.CHASE;
    }

    return this.#state = hasPatrol ? S.PATROL : S.IDLE;
  }
}
