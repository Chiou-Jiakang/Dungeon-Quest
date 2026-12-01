import { getItem } from '../data/items.js';

function requireQuantity(quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new RangeError('Invalid item quantity.');
  }
}

export default class Inventory {
  #capacity;
  #slots = [];

  constructor(capacity = 12) {
    if (!Number.isSafeInteger(capacity) ||
        capacity < 1 || capacity > 1000) {
      throw new RangeError('Invalid inventory capacity.');
    }

    this.#capacity = capacity;
  }

  get capacity() {
    return this.#capacity;
  }

  get usedSlots() {
    return this.#slots.length;
  }

  get slots() {
    return Object.freeze(
      this.#slots.map(slot =>
        Object.freeze({ ...slot })
      )
    );
  }

  count(id) {
    getItem(id);

    return this.#slots.reduce(
      (sum, slot) =>
        sum + (slot.id === id ? slot.quantity : 0),
      0
    );
  }

  add(id, quantity = 1) {
    const item = getItem(id);
    requireQuantity(quantity);

    const next = this.#slots.map(slot => ({ ...slot }));

    let remaining = quantity;

    for (const slot of next) {
      if (slot.id !== id) continue;

      const added = Math.min(
        remaining,
        item.maxStack - slot.quantity
      );

      slot.quantity += added;
      remaining -= added;

      if (remaining === 0) break;
    }

    while (remaining > 0 && next.length < this.#capacity) {
      const added = Math.min(
        remaining, item.maxStack
      );

      next.push({ id, quantity: added });
      remaining -= added;
    }

    // All-or-nothing insertion.
    if (remaining !== 0) return false;

    this.#slots = next;
    return true;
  }

  remove(id, quantity = 1) {
    getItem(id);
    requireQuantity(quantity);

    if (this.count(id) < quantity) return false;

    const next = this.#slots.map(slot => ({ ...slot }));

    let remaining = quantity;

    for (const slot of next) {
      if (slot.id !== id) continue;

      const removed = Math.min(
        remaining, slot.quantity
      );

      slot.quantity -= removed;
      remaining -= removed;

      if (remaining === 0) break;
    }

    this.#slots = next.filter(
      slot => slot.quantity > 0
    );

    return true;
  }


  static fromSlots(slots, capacity = 12) {
    const inventory = new Inventory(capacity);

    if (!Array.isArray(slots) ||
        slots.length > capacity) {
      throw new RangeError('Invalid saved inventory.');
    }

    inventory.#slots = slots.map(slot => {
      if (!slot || typeof slot !== 'object') {
        throw new TypeError('Invalid saved slot.');
      }

      const item = getItem(slot.id);
      requireQuantity(slot.quantity);

      if (slot.quantity > item.maxStack) {
        throw new RangeError('Invalid saved stack.');
      }

      return {
        id: item.id,
        quantity: slot.quantity
      };
    });

    return inventory;
  }
}
