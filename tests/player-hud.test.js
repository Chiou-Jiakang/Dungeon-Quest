import test from 'node:test';
import assert from 'node:assert/strict';
import Player from '../src/entities/Player.js';
import PlayerHUD from '../src/ui/PlayerHUD.js';

function fixture(options) {
  const texts = [], rects = [];

  const make = (data) => ({
    ...data,
    calls: 0,
    destroyed: 0,

    setOrigin(x, y) {
      this.origin = [x, y];
      return this;
    },

    setText(value) {
      this.text = value;
      this.calls++;
      return this;
    },

    setScale(x, y) {
      this.scale = [x, y];
      this.calls++;
      return this;
    },

    setFillStyle(color) {
      this.fill = color;
      this.calls++;
      return this;
    },

    setVisible(visible) {
      this.visible = visible;
      this.calls++;
      return this;
    },

    setColor(color) {
      this.color = color;
      this.calls++;
      return this;
    },

    destroy() {
      this.destroyed++;
    }
  });

  const scene = {
    add: {
      text(x, y, text, style) {
        const item = make({ x, y, text, style });
        texts.push(item);
        return item;
      },

      rectangle(x, y, width, height, fill) {
        const item = make({ x, y, width, height, fill });
        rects.push(item);
        return item;
      }
    }
  };

  const hud = new PlayerHUD(scene, options);

  return { hud, texts, rects, scene, player: new Player() };
}

test('M1-F13: initial HUD renders all player fields', () => {
  const { hud, texts, rects, player } = fixture();

  assert.equal(hud.render(player), true);

  assert.deepEqual(texts.map(t => t.text), [
    'PLAYER STATUS | LV 1',
    'HP 100 / 100',
    'ATK 10 | DEF 5 | EXP 0',
    'Position: (1, 1) | ALIVE'
  ]);

  assert.deepEqual(rects[1].scale, [1, 1]);
  assert.equal(rects[1].visible, true);
});

test('M1-F14: layout anchors the bar on the left', () => {
  const { rects } = fixture({ x: 20, y: 30, width: 300 });

  for (const r of rects) {
    assert.equal(r.x, 20);
    assert.equal(r.y, 66);
    assert.equal(r.width, 300);
    assert.deepEqual(r.origin, [0, 0.5]);
  }
});

test('M1-F15: unchanged snapshots skip display updates', () => {
  const { hud, texts, rects, player } = fixture();

  hud.render(player);

  const items = [...texts, ...rects];
  const before = items.map(i => i.calls);

  assert.equal(hud.render(player), false);
  assert.deepEqual(items.map(i => i.calls), before);
});

test('M1-F16: damage updates HP and bar length', () => {
  const { hud, texts, rects, player } = fixture();

  hud.render(player);
  player.takeDamage(20);

  assert.equal(hud.render(player), true);
  assert.equal(texts[1].text, 'HP 80 / 100');
  assert.deepEqual(rects[1].scale, [0.8, 1]);
});

test('M1-F17: health colors follow exact thresholds', () => {
  const { hud, rects, player } = fixture();

  hud.render(player);
  assert.equal(rects[1].fill, 0x50965d);

  player.takeDamage(50);
  hud.render(player);
  assert.equal(rects[1].fill, 0xc39848);

  player.takeDamage(25);
  hud.render(player);
  assert.equal(rects[1].fill, 0xb64e4e);

  player.heal(50);
  hud.render(player);
  assert.equal(rects[1].fill, 0x50965d);
});

test('M1-F18: death hides the bar and changes status', () => {
  const { hud, texts, rects, player } = fixture();

  player.takeDamage(100);
  hud.render(player);

  assert.equal(rects[1].visible, false);
  assert.equal(texts[1].text, 'HP 0 / 100');
  assert.equal(texts[3].text, 'Position: (1, 1) | DEAD');
  assert.equal(texts[3].color, '#f87171');

  player.heal(50);
  assert.equal(hud.render(player), false);
});

test('M1-F19: custom attributes and movement appear without mutating player', () => {
  const { hud, texts, rects } = fixture();

  const p = new Player({
    maxHp: 80,
    attack: 17,
    defense: 8,
    level: 2,
    exp: 19
  });

  p.takeDamage(20);
  p.setPosition(4, 5);
  hud.render(p);

  assert.equal(texts[0].text, 'PLAYER STATUS | LV 2');
  assert.equal(texts[1].text, 'HP 60 / 80');
  assert.equal(texts[2].text, 'ATK 17 | DEF 8 | EXP 19');
  assert.equal(texts[3].text, 'Position: (4, 5) | ALIVE');
  assert.deepEqual(rects[1].scale, [0.75, 1]);

  assert.equal(p.hp, 60);
  assert.deepEqual(p.getPosition(), { x: 4, y: 5 });
});

test('M1-F20: HUD instances are independent', () => {
  const a = fixture();
  const b = fixture();

  a.player.takeDamage(60);

  a.hud.render(a.player);
  b.hud.render(b.player);

  assert.equal(a.texts[1].text, 'HP 40 / 100');
  assert.equal(b.texts[1].text, 'HP 100 / 100');
});

test('M1-F21: invalid inputs are rejected', () => {
  assert.throws(() => new PlayerHUD(null), TypeError);

  const { scene, hud } = fixture();

  assert.throws(
    () => new PlayerHUD(scene, { width: 0 }),
    RangeError
  );

  assert.throws(() => hud.render({}), TypeError);
});

test('M1-F22: destroy releases objects once and prevents further updates', () => {
  const { hud, texts, rects, player } = fixture();

  hud.render(player);
  hud.destroy();
  hud.destroy();

  assert.ok(
    [...texts, ...rects].every(i => i.destroyed === 1)
  );

  assert.equal(hud.render(player), false);
});