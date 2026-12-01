import { getItem } from '../data/items.js';
import {
  ITEM_COLORS,
  createItemIcon
} from './VisualTheme.js';

export default class InventoryView {
  #objects = [];
  #handlers = [];
  #slots = [];
  #icons = [];
  #count;
  #weapon;
  #armor;
  #previous = null;
  #destroyed = false;

  constructor(scene, onAction) {
    if (typeof onAction !== 'function') {
      throw new TypeError('Inventory action handler required.');
    }

    const x = scene.scale.width - 110;

    const rect = (cx, cy, w, h, fill, stroke) => {
      const item = scene.add
        .rectangle(cx, cy, w, h, fill)
        .setStrokeStyle(1, stroke);

      this.#objects.push(item);
      return item;
    };

    const text = (tx, ty, value, size = 13) => {
      const item = scene.add.text(tx, ty, value, {
        fontFamily: 'Arial',
        fontSize: `${size}px`,
        color: '#ead6ac'
      }).setOrigin(0, 0.5);

      this.#objects.push(item);
      return item;
    };

    rect(x, 268, 184, 336, 0x1c2028, 0x565044);

    text(x - 78, 122, 'INVENTORY', 16);
    this.#count = text(x - 78, 143, '');

    for (let i = 0; i < 12; i++) {
      const cx = x - 52 + (i % 3) * 52;
      const cy = 169 + Math.floor(i / 3) * 34;

      rect(cx, cy, 44, 28, 0x282c35, 0x424650);

      this.#icons.push(
        createItemIcon(scene, cx - 16, cy)
      );

      const label = text(cx + 5, cy, '-', 10)
        .setOrigin(0.5);

      this.#slots.push(label);
    }

    this.#weapon = text(x - 78, 294, '', 11);
    this.#armor = text(x - 78, 313, '', 11);

    const button = (y, label, id) => {
      const body = rect(
        x, y, 156, 27, 0x594326, 0xb2935a
      ).setInteractive({ useHandCursor: true });

      text(x, y, label, 12).setOrigin(0.5);

      const handler = () => {
        if (!this.#destroyed) onAction(id);
      };

      body.on('pointerup', handler);
      this.#handlers.push({ body, handler });
    };

    button(339, '1: USE POTION', 'potion');
    button(372, '2: TOGGLE SWORD', 'sword');
    button(405, '3: TOGGLE ARMOR', 'armor');
  }

  render(player) {
    if (this.#destroyed) return false;

    const bag = player.inventory;
    const slots = bag.slots;
    const equipment = player.equipment;

    const snapshot = JSON.stringify({
      slots, equipment
    });

    if (snapshot === this.#previous) return false;

    this.#count.setText(
      `Slots: ${bag.usedSlots} / ${bag.capacity}`
    );

    this.#slots.forEach((label, index) => {
      const slot = slots[index];

      this.#icons[index].render(slot?.id ?? null);

      label.setColor(
        slot
          ? ITEM_COLORS[slot.id] ?? '#ead6ac'
          : '#ead6ac'
      );

      label.setText(slot
        ? `${getItem(slot.id).short} x${slot.quantity}`
        : '-'
      );
    });

    this.#weapon.setText(
      'Weapon: ' + (equipment.weapon
        ? getItem(equipment.weapon).name
        : 'None')
    );

    this.#armor.setText(
      'Armor: ' + (equipment.armor
        ? getItem(equipment.armor).name
        : 'None')
    );

    this.#previous = snapshot;
    return true;
  }

  destroy() {
    if (this.#destroyed) return;

    this.#destroyed = true;

    for (const { body, handler } of this.#handlers) {
      body.off('pointerup', handler);
    }

    for (const item of this.#objects) {
      item.destroy();
    }

    for (const icon of this.#icons) {
      icon.destroy();
    }

    this.#icons = [];
    this.#handlers = [];
    this.#objects = [];
    this.#slots = [];
    this.#previous = null;
  }
}
