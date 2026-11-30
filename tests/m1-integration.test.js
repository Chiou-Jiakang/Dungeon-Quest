import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';

import { FLOOR_01 } from '../src/data/levels.js';
import GridMap from '../src/systems/GridMap.js';
import Player from '../src/entities/Player.js';
import MovementSystem, {
  MOVE_REASONS
} from '../src/systems/MovementSystem.js';

const DIRECTIONS = [
  [0, -1], [1, 0], [0, 1], [-1, 0]
];

const sceneUrl = new URL(
  '../src/scenes/DungeonScene.js',
  import.meta.url
);

// Load actual scene logic with a minimal Phaser test substitute.
// Only module resolution and the Vite DEV flag are adapted.
async function loadScene(dev) {
  let source = await readFile(sceneUrl, 'utf8');

  const phaserImport =
    /^import Phaser from ["']phaser["'];/m;

  assert.match(source, phaserImport);

  source = source.replace(
    phaserImport,
    'const Phaser = { Scene: class {} };'
  );

  source = source.replace(
    /from (["'])(\.\.?\/[^"']+)\1/g,
    (_, quote, path) =>
      'from ' + JSON.stringify(new URL(path, sceneUrl).href)
  );

  assert.equal(
    (source.match(/import\.meta\.env\.DEV/g) ?? []).length,
    2
  );

  source = source.replaceAll(
    'import.meta.env.DEV',
    String(dev)
  );

  const module = await import(
    'data:text/javascript;charset=utf-8,' +
    encodeURIComponent(source)
  );

  return module.default;
}

const DevScene = await loadScene(true);
const ProdScene = await loadScene(false);

class DisplayObject extends EventEmitter {
  constructor(data) {
    super();
    Object.assign(this, data);
    this.destroyCount = 0;
  }

  setOrigin() { return this; }
  setStrokeStyle() { return this; }
  setInteractive() { return this; }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  setText(text) {
    this.text = text;
    return this;
  }

  setScale(x, y) {
    this.scale = [x, y];
    return this;
  }

  setFillStyle(fill) {
    this.fill = fill;
    return this;
  }

  setVisible(visible) {
    this.visible = visible;
    return this;
  }

  setColor(color) {
    this.color = color;
    return this;
  }

  destroy() {
    this.destroyCount++;
  }
}

function fixture(t, Scene = DevScene) {
  const scene = new Scene();
  const keyboard = new EventEmitter();

  const oldWindow = Object.getOwnPropertyDescriptor(
    globalThis, 'window'
  );

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      addEventListener: (name, fn) =>
        keyboard.on(name, fn),
      removeEventListener: (name, fn) =>
        keyboard.off(name, fn)
    }
  });

  t.after(() => {
    try {
      scene.events.emit('shutdown');
    } finally {
      if (oldWindow) {
        Object.defineProperty(
          globalThis, 'window', oldWindow
        );
      } else {
        delete globalThis.window;
      }
    }
  });

  scene.scale = { width: 960, height: 640 };
  scene.events = new EventEmitter();
  scene.items = [];

  scene.cameras = {
    main: { setBackgroundColor() {} }
  };

  scene.add = {
    text(x, y, text, style) {
      const item = new DisplayObject({
        x, y, text, style
      });
      scene.items.push(item);
      return item;
    },

    rectangle(x, y, width, height, fill) {
      const item = new DisplayObject({
        x, y, width, height, fill
      });
      scene.items.push(item);
      return item;
    }
  };

  const transitions = [];

  scene.scene = {
    start(name) {
      transitions.push(name);
      scene.events.emit('shutdown');
    }
  };

  let now = 0;

  function create() {
    scene.items = [];
    scene.create();

    const original =
      scene.inputSystem.handleKey.bind(scene.inputSystem);

    scene.inputSystem.handleKey = key =>
      original(key, now);
  }

  create();

  function key(value, time = 0, extra = {}) {
    now = time;

    const event = {
      key: value,
      repeat: false,
      prevented: false,
      preventDefault() {
        this.prevented = true;
      },
      ...extra
    };

    keyboard.emit('keydown', event);
    return event;
  }

  function text(prefix) {
    const item = scene.items.find(
      i => typeof i.text === 'string' &&
        i.text.startsWith(prefix)
    );
    assert.ok(item, `Missing text: ${prefix}`);
    return item;
  }

  function bar() {
    const item = scene.items.find(
      i => i.height === 12 &&
        Array.isArray(i.scale)
    );
    assert.ok(item, 'Missing HP bar');
    return item;
  }

  return {
    scene, keyboard, transitions,
    create, key, text, bar
  };
}

function verifyPosition(scene, x, y) {
  assert.deepEqual(
    scene.player.getPosition(), { x, y }
  );

  const world = scene.gridMap.toWorldPosition(x, y);

  for (const item of [
    scene.playerSprite,
    scene.playerLabel
  ]) {
    assert.deepEqual(
      { x: item.x, y: item.y },
      world
    );
  }
}

test('M1-G01: every floor tile respects all cardinal moves', () => {
  const grid = new GridMap(FLOOR_01);
  const movement = new MovementSystem(grid);
  let checked = 0;

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      if (FLOOR_01.map[y][x] !== 0) continue;

      for (const [dx, dy] of DIRECTIONS) {
        const player = new Player({ x, y });

        const allowed =
          FLOOR_01.map[y + dy]?.[x + dx] === 0;

        assert.equal(
          movement.canMove(player, dx, dy),
          allowed
        );

        assert.deepEqual(
          player.getPosition(), { x, y }
        );

        const result =
          movement.tryMove(player, dx, dy);

        assert.equal(result.moved, allowed);

        assert.deepEqual(
          player.getPosition(),
          allowed
            ? { x: x + dx, y: y + dy }
            : { x, y }
        );

        assert.equal(
          result.reason,
          allowed
            ? MOVE_REASONS.MOVED
            : MOVE_REASONS.BLOCKED
        );

        assert.equal(player.hp, 100);
        checked++;
      }
    }
  }

  assert.equal(checked, 152);
});

test('M1-G02: every floor tile is reachable from spawn', () => {
  const grid = new GridMap(FLOOR_01);
  const movement = new MovementSystem(grid);

  const start = FLOOR_01.playerStart;
  const queue = [start];
  const visited = new Set([`${start.x},${start.y}`]);

  for (let i = 0; i < queue.length; i++) {
    const from = queue[i];

    for (const [dx, dy] of DIRECTIONS) {
      const p = new Player(from);
      const result = movement.tryMove(p, dx, dy);

      if (!result.moved) continue;

      const next = p.getPosition();
      const id = `${next.x},${next.y}`;

      if (!visited.has(id)) {
        visited.add(id);
        queue.push(next);
      }
    }
  }

  const floorCount =
    FLOOR_01.map.flat().filter(v => v === 0).length;

  assert.equal(floorCount, 38);
  assert.equal(visited.size, floorCount);
});

test('M1-G03: scene initializes player grid HUD and input', t => {
  const { scene, keyboard, text, bar } = fixture(t);

  verifyPosition(scene, 1, 1);

  assert.equal(scene.gridMap.width, 11);
  assert.equal(scene.gridMap.height, 7);
  assert.equal(scene.inputSystem.cooldownMs, 150);
  assert.equal(scene.player.hp, 100);

  assert.equal(text('HP ').text, 'HP 100 / 100');
  assert.equal(
    text('Position:').text,
    'Position: (1, 1) | ALIVE'
  );

  assert.deepEqual(bar().scale, [1, 1]);
  assert.equal(keyboard.listenerCount('keydown'), 1);
});

test('M1-G04: keyboard movement synchronizes sprite and HUD', t => {
  const { scene, key, text } = fixture(t);

  assert.equal(key('d', 0).prevented, true);
  verifyPosition(scene, 2, 1);

  key('ArrowRight', 150);
  verifyPosition(scene, 3, 1);

  assert.equal(
    text('Position:').text,
    'Position: (3, 1) | ALIVE'
  );
});

test('M1-G05: blocked moves preserve state and consume cooldown', t => {
  const { scene, key, text } = fixture(t);

  key('w', 0);
  verifyPosition(scene, 1, 1);

  assert.equal(
    scene.movementText.text,
    'Blocked: blocked'
  );

  key('d', 149);
  verifyPosition(scene, 1, 1);

  key('d', 150);
  verifyPosition(scene, 2, 1);

  assert.equal(
    text('Position:').text,
    'Position: (2, 1) | ALIVE'
  );
});

test('M1-G06: modified keys and editable targets are ignored', t => {
  const { scene, key } = fixture(t);

  const ignored = [
    { ctrlKey: true },
    { altKey: true },
    { metaKey: true },
    { isComposing: true },
    { target: { isContentEditable: true } },
    { target: { closest: () => ({}) } }
  ];

  for (const extra of ignored) {
    assert.equal(
      key('d', 0, extra).prevented,
      false
    );

    verifyPosition(scene, 1, 1);
  }

  assert.equal(key('q', 0).prevented, false);

  key('d', 0);
  verifyPosition(scene, 2, 1);
});

test('M1-G07: repeated keyboard input respects shared cooldown', t => {
  const { scene, key } = fixture(t);

  key('D', 0);
  verifyPosition(scene, 2, 1);

  key('d', 50, { repeat: true });
  key('ArrowRight', 149, { repeat: true });

  verifyPosition(scene, 2, 1);

  key('ArrowRight', 150, { repeat: true });
  verifyPosition(scene, 3, 1);

  key('ArrowLeft', 300);
  verifyPosition(scene, 2, 1);
});

test('M1-G08: development damage healing and HUD stay synchronized', t => {
  const { scene, key, text, bar } = fixture(t);

  key('k', 0);
  assert.equal(scene.player.hp, 75);
  assert.deepEqual(bar().scale, [0.75, 1]);

  key('k', 1, { repeat: true });
  assert.equal(scene.player.hp, 75);

  key('K', 2);
  assert.equal(scene.player.hp, 50);
  assert.equal(bar().fill, 0xc39848);

  key('k', 3);
  assert.equal(scene.player.hp, 25);
  assert.equal(bar().fill, 0xb64e4e);

  key('h', 4);
  assert.equal(scene.player.hp, 50);
  assert.equal(text('HP ').text, 'HP 50 / 100');

  key('h', 5);
  key('h', 6);
  key('h', 7);

  assert.equal(scene.player.hp, 100);
  assert.deepEqual(bar().scale, [1, 1]);
});

test('M1-G09: dead player cannot move or revive through normal healing', t => {
  const { scene, key, text, bar } = fixture(t);

  key('d', 0);
  verifyPosition(scene, 2, 1);

  for (let i = 0; i < 4; i++) {
    key('k', i + 1);
  }

  assert.equal(scene.player.hp, 0);
  assert.equal(scene.player.isAlive(), false);
  assert.equal(bar().visible, false);

  key('d', 150);
  verifyPosition(scene, 2, 1);

  assert.equal(
    scene.movementText.text,
    'Blocked: dead'
  );

  key('h', 300);
  assert.equal(scene.player.hp, 0);

  assert.equal(
    text('Position:').text,
    'Position: (2, 1) | DEAD'
  );
});

test('M1-G10: production mode disables development controls', t => {
  const { scene, key, text } =
    fixture(t, ProdScene);

  assert.equal(
    scene.movementHint,
    'Move with WASD / Arrow Keys.'
  );

  assert.equal(key('k', 0).prevented, false);
  assert.equal(scene.player.hp, 100);

  scene.player.takeDamage(25);
  scene.update();

  assert.equal(key('h', 1).prevented, false);
  assert.equal(scene.player.hp, 75);
  assert.equal(text('HP ').text, 'HP 75 / 100');

  key('d', 0);
  verifyPosition(scene, 2, 1);
});

test('M1-G11: menu exit and reentry release listeners and reset state', t => {
  const f = fixture(t);
  const { scene, keyboard, key } = f;

  key('d', 0);
  key('k', 1);

  const oldPlayer = scene.player;
  const oldHud = scene.playerHUD;

  const hudItems = scene.items.filter(
    item => item.height === 12 ||
      ['PLAYER STATUS', 'HP ', 'ATK ', 'Position:']
        .some(prefix =>
          item.text?.startsWith(prefix)
        )
  );

  assert.equal(hudItems.length, 6);

  const back = scene.items.find(
    item => item.listenerCount('pointerup') === 1
  );

  assert.ok(back);
  back.emit('pointerup');

  assert.deepEqual(f.transitions, ['MenuScene']);
  assert.equal(keyboard.listenerCount('keydown'), 0);
  assert.equal(scene.playerHUD, null);

  assert.ok(
    hudItems.every(item => item.destroyCount === 1)
  );

  key('d', 300);
  assert.deepEqual(
    oldPlayer.getPosition(), { x: 2, y: 1 }
  );

  assert.equal(oldHud.render(oldPlayer), false);

  f.create();

  assert.notEqual(scene.player, oldPlayer);
  assert.equal(keyboard.listenerCount('keydown'), 1);
  assert.equal(scene.player.hp, 100);

  verifyPosition(scene, 1, 1);

  key('d', 0);
  verifyPosition(scene, 2, 1);
});

test('M1-G12: destroy removes input and cleanup is idempotent', t => {
  const { scene, keyboard, key, bar } = fixture(t);

  const hpBar = bar();

  scene.events.emit('destroy');
  scene.events.emit('shutdown');
  scene.events.emit('destroy');

  assert.equal(keyboard.listenerCount('keydown'), 0);
  assert.equal(scene.events.listenerCount('shutdown'), 0);
  assert.equal(scene.events.listenerCount('destroy'), 0);
  assert.equal(scene.playerHUD, null);
  assert.equal(hpBar.destroyCount, 1);

  key('d', 500);
  verifyPosition(scene, 1, 1);

  assert.doesNotThrow(() => scene.update());
});
