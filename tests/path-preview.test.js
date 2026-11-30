import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';

import GridMap from '../src/systems/GridMap.js';
import Player from '../src/entities/Player.js';
import PathPreview, {
  PATH_COLORS
} from '../src/ui/PathPreview.js';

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


function tileAt(scene, x, y) {
  const world = scene.gridMap.toWorldPosition(x, y);

  const tile = scene.items.find(
    item =>
      item.x === world.x &&
      item.y === world.y &&
      item.width === scene.gridMap.tileSize - 2 &&
      item.height === scene.gridMap.tileSize - 2
  );

  assert.ok(tile, `Missing tile (${x}, ${y})`);
  return tile;
}

function click(scene, x, y, button = 0) {
  tileAt(scene, x, y).emit('pointerdown', { button });
}

function painted(scene, color) {
  return scene.items.filter(
    item =>
      item.width === scene.gridMap.tileSize - 2 &&
      item.height === scene.gridMap.tileSize - 2 &&
      item.fill === color
  );
}

test('M2-CD01: scene initializes path selection', t => {
  const { scene, text } = fixture(t, ProdScene);

  assert.ok(scene.pathPreview instanceof PathPreview);
  assert.equal(text('Path:').text, 'Path: click a floor tile.');

  let count = 0;

  for (let y = 0; y < scene.gridMap.height; y++) {
    for (let x = 0; x < scene.gridMap.width; x++) {
      assert.equal(
        tileAt(scene, x, y).listenerCount('pointerdown'),
        1
      );

      count++;
    }
  }

  assert.equal(count, 77);
  assert.equal(painted(scene, PATH_COLORS.PATH).length, 0);
});

test('M2-CD02: target selection renders a shortest path', t => {
  const { scene, text } = fixture(t, ProdScene);

  click(scene, 4, 2);

  assert.equal(
    text('Path:').text,
    'Path: (4, 2) | 4 steps'
  );

  for (const x of [2, 3, 4]) {
    assert.equal(
      tileAt(scene, x, 1).fill,
      PATH_COLORS.PATH
    );
  }

  assert.equal(
    tileAt(scene, 4, 2).fill,
    PATH_COLORS.GOAL
  );

  assert.equal(painted(scene, PATH_COLORS.PATH).length, 3);

  verifyPosition(scene, 1, 1);
});

test('M2-CD03: replacing a goal clears old highlights', t => {
  const { scene, text } = fixture(t);

  click(scene, 4, 2);
  click(scene, 1, 3);

  assert.equal(
    tileAt(scene, 4, 2).fill,
    PATH_COLORS.FLOOR
  );

  assert.equal(
    tileAt(scene, 2, 1).fill,
    PATH_COLORS.FLOOR
  );

  assert.equal(
    tileAt(scene, 1, 2).fill,
    PATH_COLORS.PATH
  );

  assert.equal(
    tileAt(scene, 1, 3).fill,
    PATH_COLORS.GOAL
  );

  assert.equal(text('Path:').text, 'Path: (1, 3) | 2 steps');
  assert.equal(painted(scene, PATH_COLORS.GOAL).length, 1);
});

test('M2-CD04: invalid targets clear the path safely', t => {
  const { scene, text } = fixture(t);

  click(scene, 4, 2);

  const wall = tileAt(scene, 2, 2);
  const original = wall.fill;

  click(scene, 2, 2);

  assert.equal(wall.fill, original);
  assert.equal(text('Path:').text, 'Path: blocked target.');
  assert.equal(painted(scene, PATH_COLORS.PATH).length, 0);
  assert.equal(painted(scene, PATH_COLORS.GOAL).length, 0);

  scene.pathPreview.select(-1, 0);
  assert.equal(text('Path:').text, 'Path: blocked target.');

  verifyPosition(scene, 1, 1);
});

test('M2-CD05: keyboard movement refreshes the route and HUD', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  click(scene, 4, 1);
  key('d', 0);

  verifyPosition(scene, 2, 1);

  assert.equal(text('Path:').text, 'Path: (4, 1) | 2 steps');
  assert.equal(text('Position:').text, 'Position: (2, 1) | ALIVE');

  assert.equal(
    tileAt(scene, 2, 1).fill,
    PATH_COLORS.FLOOR
  );

  assert.equal(
    tileAt(scene, 3, 1).fill,
    PATH_COLORS.PATH
  );
});

test('M2-CD06: idle updates and blocked moves avoid redraws', t => {
  const { scene, key, text } = fixture(t);

  click(scene, 4, 1);

  const status = text('Path:');
  const original = status.setText.bind(status);
  let writes = 0;

  status.setText = value => {
    writes++;
    return original(value);
  };

  for (let i = 0; i < 20; i++) {
    scene.update();
  }

  click(scene, 4, 1);
  key('w', 0);
  scene.update();

  assert.equal(writes, 0);
  verifyPosition(scene, 1, 1);
});

test('M2-CD07: arrival and departure update remaining steps', t => {
  const { scene, key, text } = fixture(t);

  click(scene, 2, 1);
  key('d', 0);

  verifyPosition(scene, 2, 1);

  assert.equal(
    text('Path:').text,
    'Path: (2, 1) | 0 steps (arrived)'
  );

  assert.equal(painted(scene, PATH_COLORS.PATH).length, 0);

  key('a', 150);

  verifyPosition(scene, 1, 1);
  assert.equal(text('Path:').text, 'Path: (2, 1) | 1 steps');
});

test('M2-CD08: non-primary mouse buttons are ignored', t => {
  const { scene, text } = fixture(t);

  click(scene, 4, 1);
  click(scene, 1, 3, 2);

  assert.equal(text('Path:').text, 'Path: (4, 1) | 3 steps');
  assert.equal(tileAt(scene, 4, 1).fill, PATH_COLORS.GOAL);
});

test('M2-CD09: dead players cannot select new paths', t => {
  const { scene, key, text } = fixture(t);

  click(scene, 4, 1);

  for (let i = 0; i < 4; i++) {
    key('k', i);
  }

  assert.equal(scene.player.hp, 0);
  assert.equal(text('Path:').text, 'Path: player defeated.');
  assert.equal(painted(scene, PATH_COLORS.PATH).length, 0);
  assert.equal(painted(scene, PATH_COLORS.GOAL).length, 0);

  click(scene, 1, 3);

  assert.equal(text('Path:').text, 'Path: player defeated.');
  verifyPosition(scene, 1, 1);
});

test('M2-CD10: scene reentry resets path selection and listeners', t => {
  const f = fixture(t);
  const { scene, keyboard, text } = f;

  const oldTile = tileAt(scene, 4, 1);
  const oldPreview = scene.pathPreview;

  click(scene, 4, 1);

  const back = scene.items.find(
    item => item.listenerCount('pointerup') === 1
  );

  assert.ok(back);
  back.emit('pointerup');

  assert.deepEqual(f.transitions, ['MenuScene']);
  assert.equal(oldTile.listenerCount('pointerdown'), 0);
  assert.equal(keyboard.listenerCount('keydown'), 0);
  assert.equal(scene.pathPreview, null);

  f.create();

  assert.notEqual(scene.pathPreview, oldPreview);
  assert.equal(text('Path:').text, 'Path: click a floor tile.');

  oldTile.emit('pointerdown', { button: 0 });
  assert.equal(text('Path:').text, 'Path: click a floor tile.');

  click(scene, 2, 1);
  assert.equal(text('Path:').text, 'Path: (2, 1) | 1 steps');

  assert.equal(
    tileAt(scene, 2, 1).listenerCount('pointerdown'),
    1
  );
});

test('M2-CD11: scene destruction is idempotent', t => {
  const { scene, keyboard } = fixture(t);

  const preview = scene.pathPreview;
  const tile = tileAt(scene, 4, 1);

  scene.events.emit('destroy');
  scene.events.emit('shutdown');

  assert.equal(scene.pathPreview, null);
  assert.equal(tile.listenerCount('pointerdown'), 0);
  assert.equal(keyboard.listenerCount('keydown'), 0);

  assert.doesNotThrow(() => preview.destroy());
  assert.doesNotThrow(() => preview.select(4, 1));
  assert.doesNotThrow(() => preview.sync());
  assert.doesNotThrow(() => scene.update());
});

test('M2-CD12: unreachable goals display a no-route status', () => {
  const grid = new GridMap({
    map: [[0, 1, 0]],
    tileSize: 48
  });

  const player = new Player({ x: 0, y: 0 });

  const tiles = [[
    new DisplayObject({ fill: PATH_COLORS.FLOOR }),
    new DisplayObject({ fill: 0x525661 }),
    new DisplayObject({ fill: PATH_COLORS.FLOOR })
  ]];

  const status = new DisplayObject({ text: '' });

  const preview = new PathPreview(
    grid, player, tiles, status
  );

  try {
    preview.select(2, 0);

    assert.equal(status.text, 'Path: no route found.');
    assert.equal(tiles[0][1].fill, 0x525661);
    assert.equal(tiles[0][2].fill, PATH_COLORS.GOAL);

    assert.deepEqual(
      player.getPosition(),
      { x: 0, y: 0 }
    );
  } finally {
    preview.destroy();
  }

  for (const tile of tiles[0]) {
    assert.equal(tile.listenerCount('pointerdown'), 0);
  }
});
