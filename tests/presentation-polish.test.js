
import test from 'node:test';
import assert from 'node:assert/strict';

import AudioEffects, {
  chooseCombatCue
} from '../src/systems/AudioEffects.js';

import {
  drawTileDetails,
  createActorTrim,
  createItemIcon
} from '../src/ui/VisualTheme.js';

function visualFixture() {
  const items = [];

  const scene = {
    add: {
      rectangle(x, y, width, height, fill) {
        const item = {
          x, y, width, height, fill,
          visible: true,
          destroyed: 0,

          setPosition(x, y) {
            this.x = x;
            this.y = y;
            return this;
          },

          setFillStyle(fill) {
            this.fill = fill;
            return this;
          },

          setVisible(visible) {
            this.visible = visible;
            return this;
          },

          destroy() {
            this.destroyed++;
          }
        };

        items.push(item);
        return item;
      }
    }
  };

  return { scene, items };
}

function fakeAudioContext() {
  const oscillators = [];
  const gains = [];

  return {
    state: 'running',
    currentTime: 1,
    destination: {},
    oscillators,
    gains,
    closeCalls: 0,

    createGain() {
      const node = {
        gain: {
          value: 0,
          setValueAtTime() {},
          exponentialRampToValueAtTime() {}
        },
        connect() {},
        disconnect() {}
      };

      gains.push(node);
      return node;
    },

    createOscillator() {
      const node = {
        frequency: { value: 0 },
        starts: [],
        stops: [],
        connect() {},
        disconnect() {},

        start(time) {
          this.starts.push(time);
        },

        stop(time) {
          this.stops.push(time);
        }
      };

      oscillators.push(node);
      return node;
    },

    resume() {
      this.state = 'running';
      return Promise.resolve();
    },

    close() {
      this.closeCalls++;
      this.state = 'closed';
      return Promise.resolve();
    }
  };
}

function audioFixture(context = fakeAudioContext()) {
  const preference = { enabled: true };

  const audio = new AudioEffects({
    contextFactory: () => context,
    preference
  });

  return { audio, context, preference };
}

test('M7-EF01: terrain decoration stays separate from path tiles', () => {
  const { scene } = visualFixture();

  const wall = drawTileDetails(
    scene, { x: 48, y: 48 }, 48, true, 0, 0
  );

  const floor = drawTileDetails(
    scene, { x: 96, y: 48 }, 48, false, 1, 0
  );

  assert.equal(wall.length, 3);
  assert.equal(floor.length, 2);

  assert.ok([...wall, ...floor].every(
    item => item.width < 46 && item.height < 46
  ));
});

test('M7-EF02: actor trim follows visibility and disposes once', () => {
  const { scene, items } = visualFixture();

  const trim = createActorTrim(scene, 0xa5d8ff, 10);

  trim.move(50, 60);

  assert.deepEqual(
    items.map(item => [item.x, item.y]),
    [[40, 50], [60, 50], [40, 70], [60, 70]]
  );

  trim.setVisible(false);

  assert.ok(items.every(item => !item.visible));

  trim.destroy();
  trim.destroy();

  assert.ok(items.every(item => item.destroyed === 1));
});

test('M7-EF03: item icon changes and clears without extra objects', () => {
  const { scene, items } = visualFixture();

  const icon = createItemIcon(scene, 100, 100);

  icon.render('potion');

  assert.equal(
    items.filter(item => item.visible).length, 9
  );

  icon.render('sword');

  assert.equal(
    items.filter(item => item.visible).length, 7
  );

  icon.render('armor');

  assert.equal(
    items.filter(item => item.visible).length, 7
  );

  icon.render(null);

  assert.equal(
    items.filter(item => item.visible).length, 0
  );

  assert.equal(items.length, 9);

  icon.destroy();
  icon.destroy();

  assert.ok(items.every(item => item.destroyed === 1));
});

test('M7-EF04: combat cue selection distinguishes outcomes', () => {
  const attack = {
    attackerId: 'player',
    defenderId: 'enemy'
  };

  const hurt = {
    attackerId: 'enemy',
    defenderId: 'player'
  };

  assert.equal(chooseCombatCue(null), null);

  assert.equal(
    chooseCombatCue({ combatEvents: [] }), null
  );

  assert.equal(
    chooseCombatCue({ combatEvents: [attack] }),
    'attack'
  );

  assert.equal(
    chooseCombatCue({ combatEvents: [hurt] }),
    'hurt'
  );

  assert.equal(
    chooseCombatCue({ combatEvents: [attack, hurt] }),
    'clash'
  );

  assert.equal(
    chooseCombatCue({
      combatEvents: [attack],
      progression: { levelsGained: 1 }
    }),
    'level'
  );
});

test('M7-EF05: audio context is lazy and optional', () => {
  let calls = 0;

  const audio = new AudioEffects({
    preference: { enabled: true },
    contextFactory: () => {
      calls++;
      return null;
    }
  });

  assert.equal(calls, 0);

  assert.equal(audio.play('unknown'), false);
  assert.equal(calls, 0);

  assert.equal(audio.play('attack'), false);
  assert.equal(calls, 1);

  audio.dispose();
});

test('M7-EF06: sound notes are bounded and scheduled in order', () => {
  const { audio, context } = audioFixture();

  assert.equal(audio.play('clash'), true);

  assert.equal(context.oscillators.length, 2);

  const [first, second] = context.oscillators;

  assert.equal(first.frequency.value, 220);
  assert.equal(second.frequency.value, 125);

  assert.ok(
    second.starts[0] > first.stops[0]
  );

  for (let i = 0; i < 50; i++) {
    audio.play('victory');
  }

  assert.ok(context.oscillators.length <= 24);

  audio.dispose();
});

test('M7-EF07: mute suppresses sound and shares preference', () => {
  const { audio, context, preference } = audioFixture();

  assert.equal(audio.play('attack'), true);
  assert.equal(audio.toggle(), false);

  assert.equal(context.gains[0].gain.value, 0);

  const before = context.oscillators.length;

  assert.equal(audio.play('attack'), false);

  assert.equal(context.oscillators.length, before);

  const next = new AudioEffects({
    preference,
    contextFactory: () => null
  });

  assert.equal(next.enabled, false);
  assert.equal(audio.toggle(), true);

  assert.equal(next.enabled, true);

  audio.dispose();
  next.dispose();
});

test('M7-EF08: delayed audio resume cannot play after mute', async () => {
  const context = fakeAudioContext();

  context.state = 'suspended';

  let release;

  context.resume = () => new Promise(resolve => {
    release = () => {
      context.state = 'running';
      resolve();
    };
  });

  const { audio } = audioFixture(context);

  assert.equal(audio.play('attack'), true);

  audio.toggle();
  release();

  await Promise.resolve();
  await Promise.resolve();

  assert.equal(context.oscillators.length, 0);

  audio.dispose();
});

test('M7-EF09: unavailable or rejected audio fails safely', async () => {
  const bad = new AudioEffects({
    preference: { enabled: true },
    contextFactory: () => {
      throw new Error('Audio unavailable');
    }
  });

  assert.equal(bad.play('attack'), false);
  bad.dispose();

  const context = fakeAudioContext();

  context.state = 'suspended';

  context.resume = () =>
    Promise.reject(new Error('Audio blocked'));

  const { audio } = audioFixture(context);

  assert.equal(audio.play('attack'), true);

  await Promise.resolve();
  await Promise.resolve();

  assert.equal(context.oscillators.length, 0);

  audio.dispose();
});

test('M7-EF10: audio disposal is idempotent and prevents replay', () => {
  const { audio, context } = audioFixture();

  assert.equal(audio.play('loot'), true);

  audio.dispose();
  audio.dispose();

  assert.equal(context.closeCalls, 1);
  assert.equal(audio.play('loot'), false);

  assert.equal(context.oscillators.length, 2);
});

test('M8-A01: mute cancels scheduled audio before unmute', () => {
  const { audio, context } = audioFixture();

  assert.equal(audio.play('victory'), true);
  assert.equal(context.oscillators.length, 4);

  assert.equal(audio.toggle(), false);

  for (const oscillator of context.oscillators) {
    assert.equal(
      oscillator.stops.at(-1), context.currentTime
    );
    assert.equal(oscillator.stops.length, 2);
  }

  assert.equal(audio.toggle(), true);
  assert.equal(context.oscillators.length, 4);

  audio.dispose();
});
