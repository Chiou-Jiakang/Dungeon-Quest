
export default class FloorLoot {
  #entries = new Map();
  #rewarded = new Set();

  constructor(floor) {
    if (floor.chest) {
      this.#entries.set('chest', {
        id: 'chest',
        kind: 'chest',
        x: floor.chest.x,
        y: floor.chest.y,
        itemId: 'potion',
        quantity: 2
      });
    }
  }

  get entries() {
    return Array.from(
      this.#entries.values(),
      entry => Object.freeze({ ...entry })
    );
  }

  record(result, enemies) {
    let added = 0;

    for (const hit of result?.combatEvents ?? []) {
      if (hit.attackerId !== 'player' ||
          !hit.killed ||
          this.#rewarded.has(hit.defenderId)) {
        continue;
      }

      const enemy = enemies.find(
        actor => actor.id === hit.defenderId
      );

      if (!enemy || enemy.isAlive() ||
          enemy.id === 'boss-01') {
        continue;
      }

      const position = enemy.getPosition();
      const id = 'drop:' + enemy.id;

      this.#rewarded.add(enemy.id);

      this.#entries.set(id, {
        id,
        kind: 'drop',
        ...position,
        itemId: 'potion',
        quantity: 1
      });

      added++;
    }

    return added;
  }

  collect(player) {
    if (!player.isAlive()) {
      return { ok: false, reason: 'dead' };
    }

    const entry = this.entries.find(item =>
      item.x === player.x && item.y === player.y
    );

    if (!entry) {
      return { ok: false, reason: 'nothing-here' };
    }

    if (!player.inventory.add(
      entry.itemId, entry.quantity
    )) {
      return { ok: false, reason: 'inventory-full' };
    }

    this.#entries.delete(entry.id);

    return {
      ok: true,
      kind: entry.kind,
      itemId: entry.itemId,
      quantity: entry.quantity
    };
  }
}
