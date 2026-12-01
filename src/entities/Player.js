import Inventory from '../systems/Inventory.js';
import { getItem } from '../data/items.js';
/**
 * Dungeon Quest - Player (M1-C)
 * 玩家資料與基本狀態，不依賴 Phaser。
 * 地圖邊界與碰撞由後續 MovementSystem 負責。
 */
function requireInteger(value, name, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new RangeError(`${name} must be a safe integer >= ${minimum}.`);
  }
  return value;
}

export default class Player {
  #x;
  #y;
  #hp;
  #maxHp;
  #attack;
  #defense;
  #level;
  #exp;
  #inventory = new Inventory(12);
  #equipment = {
    weapon: null,
    armor: null
  };

  constructor({
    x = 1,
    y = 1,
    maxHp = 100,
    attack = 10,
    defense = 5,
    level = 1,
    exp = 0,
  } = {}) {
    this.#x = requireInteger(x, "x");
    this.#y = requireInteger(y, "y");
    this.#maxHp = requireInteger(maxHp, "maxHp", 1);
    this.#hp = this.#maxHp;
    this.#attack = requireInteger(attack, "attack");
    this.#defense = requireInteger(defense, "defense");
    this.#level = requireInteger(level, "level", 1);
    this.#exp = requireInteger(exp, "exp");
  }

  get x() {
    return this.#x;
  }
  get y() {
    return this.#y;
  }
  get hp() {
    return this.#hp;
  }
  get maxHp() {
    return this.#maxHp;
  }
  get attack() {
    return this.#attack +
      (this.#equipment.weapon
        ? getItem(this.#equipment.weapon).attack : 0);
  }
  get defense() {
    return this.#defense +
      (this.#equipment.armor
        ? getItem(this.#equipment.armor).defense : 0);
  }

  get inventory() {
    return this.#inventory;
  }

  get equipment() {
    return Object.freeze({ ...this.#equipment });
  }

  useItem(id) {
    const item = getItem(id);

    const fail = reason => Object.freeze({
      ok: false,
      reason,
      id
    });

    const success = (action, extra = {}) => Object.freeze({
      ok: true,
      action,
      id,
      ...extra
    });

    if (!this.isAlive()) return fail('dead');

    if (item.type === 'consumable') {
      if (this.#inventory.count(id) === 0) {
        return fail('missing-item');
      }

      if (this.#hp === this.#maxHp) {
        return fail('full-hp');
      }

      if (!this.#inventory.remove(id)) {
        return fail('missing-item');
      }

      return success('used', {
        healed: this.heal(item.healing)
      });
    }

    const slot = item.slot;

    if (this.#equipment[slot] === id) {
      if (!this.#inventory.add(id)) {
        return fail('inventory-full');
      }

      this.#equipment[slot] = null;
      return success('unequipped');
    }

    if (this.#equipment[slot] !== null) {
      return fail('slot-occupied');
    }

    if (this.#inventory.count(id) === 0) {
      return fail('missing-item');
    }

    requireInteger(
      this.#attack + item.attack,
      'effective attack'
    );

    requireInteger(
      this.#defense + item.defense,
      'effective defense'
    );

    if (!this.#inventory.remove(id)) {
      return fail('missing-item');
    }

    this.#equipment[slot] = id;
    return success('equipped');
  }
  get level() {
    return this.#level;
  }
  get exp() {
    return this.#exp;
  }

  // EXP required for the current level.
  get experienceRequired() {
    const required = 100n + 50n * (BigInt(this.#level) - 1n);
    return requireInteger(Number(required), "experienceRequired", 1);
  }

  // EXP is carried forward after level-up.
  // Calculate all new attributes before mutating player state.
  gainExperience(amount) {
    requireInteger(amount, "experience");

    if (!this.isAlive() || amount === 0) {
      return Object.freeze({
        gained: 0,
        levelsGained: 0,
        level: this.#level,
        exp: this.#exp
      });
    }

    const total = BigInt(this.#exp) + BigInt(amount);
    const threshold = 100n + 50n * (BigInt(this.#level) - 1n);

    // Cost of advancing n levels is an arithmetic series.
    const cost = n =>
      n * threshold + 25n * n * (n - 1n);

    // Binary search avoids one iteration per level.
    let low = 0n;
    let high = total / threshold;

    while (low < high) {
      const mid = (low + high + 1n) / 2n;

      if (cost(mid) <= total) {
        low = mid;
      } else {
        high = mid - 1n;
      }
    }

    const levels = low;

    const level = requireInteger(
      Number(BigInt(this.#level) + levels),
      "level", 1
    );

    const exp = requireInteger(
      Number(total - cost(levels)),
      "exp"
    );

    const maxHp = requireInteger(
      Number(BigInt(this.#maxHp) + 20n * levels),
      "maxHp", 1
    );

    const attack = requireInteger(
      Number(BigInt(this.#attack) + 3n * levels),
      "attack"
    );

    const defense = requireInteger(
      Number(BigInt(this.#defense) + 2n * levels),
      "defense"
    );

    // Preserve safe effective stats after level-up.
    requireInteger(
      attack + (this.attack - this.#attack),
      'effective attack'
    );

    requireInteger(
      defense + (this.defense - this.#defense),
      'effective defense'
    );

    this.#level = level;
    this.#exp = exp;
    this.#maxHp = maxHp;
    this.#attack = attack;
    this.#defense = defense;

    if (levels > 0n) {
      this.#hp = maxHp;
    }

    return Object.freeze({
      gained: amount,
      levelsGained: Number(levels),
      level,
      exp
    });
  }

  // 回傳獨立座標物件，避免外部直接修改內部狀態。
  getPosition() {
    return { x: this.#x, y: this.#y };
  }

  // 僅驗證座標格式；呼叫端須先確認格子可通行。
  setPosition(x, y) {
    requireInteger(x, "x");
    requireInteger(y, "y");
    this.#x = x;
    this.#y = y;
    return this.getPosition();
  }

  isAlive() {
    return this.#hp > 0;
  }

  // amount 為已計算完成的傷害，不在此處扣除防禦力。
  // 回傳實際減少的生命值。
  takeDamage(amount) {
    requireInteger(amount, "damage");
    const applied = Math.min(this.#hp, amount);
    this.#hp -= applied;
    return applied;
  }

  // 回傳實際恢復量；不允許超過上限或直接復活。
  heal(amount) {
    requireInteger(amount, "healing");
    if (!this.isAlive()) return 0;
    const applied = Math.min(this.#maxHp - this.#hp, amount);
    this.#hp += applied;
    return applied;
  }


  toSaveData() {
    return {
      x: this.#x,
      y: this.#y,
      hp: this.#hp,
      maxHp: this.#maxHp,
      attack: this.#attack,
      defense: this.#defense,
      level: this.#level,
      exp: this.#exp,
      inventory: this.#inventory.slots.map(
        slot => ({ ...slot })
      ),
      equipment: { ...this.#equipment }
    };
  }

  static fromSaveData(data) {
    if (!data || typeof data !== 'object' ||
        Array.isArray(data)) {
      throw new TypeError('Invalid saved player.');
    }

    for (const key of [
      'x', 'y', 'hp', 'maxHp',
      'attack', 'defense', 'level', 'exp'
    ]) {
      requireInteger(data[key], key);
    }

    const player = new Player({
      x: data.x,
      y: data.y,
      maxHp: data.maxHp,
      attack: data.attack,
      defense: data.defense,
      level: data.level,
      exp: data.exp
    });

    if (data.hp > player.maxHp) {
      throw new RangeError('Saved HP exceeds maximum.');
    }

    const threshold =
      100n + 50n * (BigInt(player.level) - 1n);

    if (BigInt(player.exp) >= threshold) {
      throw new RangeError('Invalid saved experience.');
    }

    player.#inventory = Inventory.fromSlots(
      data.inventory, 12
    );

    if (!data.equipment ||
        typeof data.equipment !== 'object' ||
        Array.isArray(data.equipment)) {
      throw new TypeError('Invalid saved equipment.');
    }

    for (const slot of ['weapon', 'armor']) {
      const id = data.equipment[slot];

      if (id === null) continue;

      const item = getItem(id);

      if (item.type !== 'equipment' ||
          item.slot !== slot) {
        throw new RangeError('Invalid equipment slot.');
      }

      player.#equipment[slot] = id;
    }

    requireInteger(player.attack, 'effective attack');
    requireInteger(player.defense, 'effective defense');

    player.#hp = data.hp;

    return player;
  }
}
