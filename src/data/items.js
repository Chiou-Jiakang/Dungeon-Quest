export const ITEMS = Object.freeze({
  potion: Object.freeze({
    id: 'potion',
    name: 'Health Potion',
    short: 'POT',
    type: 'consumable',
    maxStack: 5,
    healing: 30,
    attack: 0,
    defense: 0
  }),

  sword: Object.freeze({
    id: 'sword',
    name: 'Iron Sword',
    short: 'SW',
    type: 'equipment',
    slot: 'weapon',
    maxStack: 1,
    attack: 5,
    defense: 0
  }),

  armor: Object.freeze({
    id: 'armor',
    name: 'Leather Armor',
    short: 'AR',
    type: 'equipment',
    slot: 'armor',
    maxStack: 1,
    attack: 0,
    defense: 3
  })
});

export function getItem(id) {
  if (typeof id !== 'string' ||
      !Object.hasOwn(ITEMS, id)) {
    throw new RangeError('Unknown item.');
  }

  return ITEMS[id];
}
