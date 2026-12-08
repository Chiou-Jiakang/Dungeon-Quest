const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '..');
const SAVE = 'dungeon-quest.checkpoint.v1';
const OUT = path.join(ROOT, '.qa-results');
fs.mkdirSync(OUT, { recursive: true });

const directions = [
  [1, 0, 'ArrowRight'],
  [-1, 0, 'ArrowLeft'],
  [0, 1, 'ArrowDown'],
  [0, -1, 'ArrowUp']
];

const results = [];

function pass(id, message) {
  results.push({ id, message, status: 'PASS' });
  console.log(`[PASS] ${id}: ${message}`);
}

function server(dir) {
  const base = path.resolve(ROOT, dir);

  const app = http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const name = decodeURIComponent(url.pathname)
        .replace(/^\/+/, '') || 'index.html';

      const target = path.resolve(base, name);
      const relative = path.relative(base, target);

      if (relative.startsWith('..') ||
          path.isAbsolute(relative)) {
        res.writeHead(403).end();
        return;
      }

      const mime = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.md': 'text/plain',
        '.json': 'application/json',
        '.png': 'image/png'
      };

      if (!fs.existsSync(target) ||
          !fs.statSync(target).isFile()) {
        res.writeHead(404).end();
        return;
      }

      res.writeHead(200, {
        'Content-Type':
          mime[path.extname(target)] ||
          'application/octet-stream'
      });

      fs.createReadStream(target).pipe(res);
    } catch {
      res.writeHead(500).end();
    }
  });

  return new Promise(resolve => {
    app.listen(0, '127.0.0.1', () => {
      resolve({
        app,
        url: `http://127.0.0.1:${app.address().port}/`
      });
    });
  });
}

async function click(page, x, y) {
  const box = await page.locator('canvas')
    .first().boundingBox();

  assert.ok(box, 'Canvas missing');

  await page.mouse.click(
    box.x + x * box.width / 960,
    box.y + y * box.height / 640
  );
}

async function key(page, name) {
  await page.keyboard.press(name);
  await page.waitForTimeout(190);
}

async function state(page) {
  return page.evaluate(() => window.__DQ_QA_READ__());
}

async function saved(page) {
  return page.evaluate(k => localStorage.getItem(k), SAVE);
}

async function floor(page, n) {
  await page.waitForFunction(
    number => {
      const s = window.__DQ_QA_READ__?.();
      return s?.scene === 'dungeon' &&
        s.floor === number;
    },
    n,
    { timeout: 15000 }
  );

  await page.waitForTimeout(250);
  return state(page);
}

function contains(s, text) {
  return s.texts.some(t => t.includes(text));
}

function route(s, goal, blockEnemies = true) {
  const p = s.player;
  const queue = [{ x: p.x, y: p.y, keys: [] }];
  const seen = new Set([`${p.x},${p.y}`]);

  while (queue.length) {
    const current = queue.shift();

    if (current.x === goal.x &&
        current.y === goal.y) {
      return current.keys;
    }

    for (const [dx, dy, name] of directions) {
      const x = current.x + dx;
      const y = current.y + dy;
      const id = `${x},${y}`;

      if (seen.has(id) || s.map[y]?.[x] !== 0) {
        continue;
      }

      const occupied = s.enemies.some(e =>
        e.alive && e.x === x && e.y === y
      );

      if (blockEnemies && occupied &&
          (x !== goal.x || y !== goal.y)) {
        continue;
      }

      seen.add(id);

      queue.push({
        x, y,
        keys: [...current.keys, name]
      });
    }
  }

  return null;
}

async function healIfNeeded(page, s) {
  if (s.player.hp <= 60 &&
      s.player.maxHp - s.player.hp >= 25 &&
      s.player.potions > 0) {

    const count = s.player.potions;
    await key(page, '1');
    const after = await state(page);

    assert.equal(after.player.potions, count - 1);
    return true;
  }
  return false;
}

async function walkTo(page, goal) {
  for (let i = 0; i < 80; i++) {
    const s = await state(page);
    assert.ok(!s.dead, 'Player died while walking');

    if (s.player.x === goal.x &&
        s.player.y === goal.y) {
      return s;
    }

    if (await healIfNeeded(page, s)) continue;

    const moves = route(s, goal);
    assert.ok(moves?.length, 'No route to target');

    await key(page, moves[0]);
  }

  throw new Error('Walking action limit exceeded');
}

async function collectChest(page) {
  const s = await state(page);
  if (!s.chest) return;

  await walkTo(page, s.chest);

  const before = await state(page);
  await key(page, 'c');
  const after = await state(page);

  assert.equal(
    after.player.potions,
    before.player.potions + 2
  );
}

let phaseTwoSeen = false;
let potionUsed = false;

async function clearEnemies(page) {
  for (let i = 0; i < 240; i++) {
    const s = await state(page);

    assert.ok(!s.dead,
      `Unexpected death on floor ${s.floor}`);

    if (contains(s, 'P2 ')) {
      phaseTwoSeen = true;
    }

    const living = s.enemies.filter(e => e.alive);

    if (!living.length) return s;

    if (await healIfNeeded(page, s)) {
      potionUsed = true;
      continue;
    }

    const targets = living.map(e => ({
      e,
      moves: route(s, e)
    }))
      .filter(t => t.moves?.length)
      .sort((a, b) => a.moves.length - b.moves.length);

    assert.ok(targets.length, 'No reachable enemy');

    await key(page, targets[0].moves[0]);
  }

  throw new Error('Combat action limit exceeded');
}

async function descend(page, number) {
  const before = await state(page);

  assert.ok(before.enemies.every(e => !e.alive));
  await walkTo(page, before.exit);

  const atExit = await state(page);
  await key(page, 'e');

  const next = await floor(page, number);

  for (const name of [
    'hp', 'maxHp', 'attack', 'defense',
    'level', 'exp', 'potions'
  ]) {
    assert.equal(
      next.player[name],
      atExit.player[name],
      `Floor transition changed ${name}`
    );
  }

  assert.deepEqual(
    next.player.equipment,
    atExit.player.equipment
  );

  assert.equal(JSON.parse(await saved(page)).floor, number);
  return next;
}

(async () => {
  let browser;
  let production;
  let qa;
  let page;

  const errors = [];

  try {
    production = await server('dist');
    qa = await server('dist-qa');

    browser = await chromium.launch({
      channel: 'msedge',
      headless: true
    });

    const prodContext = await browser.newContext({
      viewport: { width: 1280, height: 900 }
    });

    page = await prodContext.newPage();
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(production.url);
    await page.locator('canvas').first().waitFor();
    await page.waitForTimeout(1500);

    assert.equal(
      await page.evaluate(() =>
        typeof window.__DQ_QA_READ__),
      'undefined'
    );

    await click(page, 480, 260);

    await page.waitForFunction(
      k => localStorage.getItem(k) !== null,
      SAVE
    );

    assert.equal(
      JSON.parse(await saved(page)).floor, 1
    );

    await page.screenshot({
      path: path.join(OUT, 'production-floor01.png')
    });

    assert.equal(errors.length, 0);
    pass('E2E01', 'Production startup and new game');

    await prodContext.close();

    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 }
    });

    await context.addInitScript(() => {
      window.__DQ_AUDIO_STARTS__ = 0;

      if (window.OscillatorNode) {
        const original = OscillatorNode.prototype.start;

        OscillatorNode.prototype.start = function (...args) {
          const result = original.apply(this, args);
          window.__DQ_AUDIO_STARTS__++;
          return result;
        };
      }
    });

    page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(qa.url);

    await page.waitForFunction(
      () => window.__DQ_QA_READ__?.().scene === 'menu'
    );

    await page.waitForTimeout(1000);
    await click(page, 480, 260);

    let s = await floor(page, 1);

    assert.equal(s.player.hp, 100);
    assert.equal(s.player.attack, 10);
    assert.equal(s.player.defense, 5);
    assert.equal(s.player.potions, 3);
    assert.equal(s.turn, 0);
    assert.ok(contains(s, 'HP 100 / 100'));
    pass('E2E02', 'Starter state and HUD');

    await click(page, 216 + 4.5 * 48, 100 + 1.5 * 48);

    s = await state(page);
    assert.ok(contains(s, 'Path: (4, 1) | 3 steps'));

    await click(page, 240, 124);
    s = await state(page);
    assert.ok(contains(s, 'Path: blocked target'));

    await key(page, 'ArrowLeft');
    s = await state(page);
    assert.equal(s.player.x, 1);
    assert.equal(s.turn, 0);

    pass('E2E03', 'Path preview and wall collision');

    await click(page, 850, 372);
    await key(page, '3');

    s = await state(page);
    assert.equal(s.player.attack, 15);
    assert.equal(s.player.defense, 8);
    assert.ok(contains(s, 'ATK 15 | DEF 8'));

    pass('E2E04', 'Mouse and keyboard equipment controls');

    await page.waitForTimeout(300);

    const audioBefore = await page.evaluate(
      () => window.__DQ_AUDIO_STARTS__
    );

    assert.ok(audioBefore > 0,
      'Native Web Audio oscillator was not started');

    await key(page, 'm');
    assert.equal((await state(page)).sound, false);

    await key(page, '2');

    assert.equal(
      await page.evaluate(() => window.__DQ_AUDIO_STARTS__),
      audioBefore
    );

    await key(page, 'm');
    assert.equal((await state(page)).sound, true);

    await key(page, '2');
    await page.waitForTimeout(300);

    assert.ok(
      await page.evaluate(() => window.__DQ_AUDIO_STARTS__) >
      audioBefore
    );

    pass('E2E05', 'Mute and native audio scheduling');

    await collectChest(page);

    await clearEnemies(page);
    s = await descend(page, 2);

    pass('E2E07', 'Floor one combat and transition');

    const checkpoint2 = await saved(page);
    const expected = JSON.parse(checkpoint2);

    await page.reload();

    await page.waitForFunction(
      () => window.__DQ_QA_READ__?.().scene === 'menu'
    );

    await page.waitForTimeout(1000);
    await click(page, 480, 321);

    s = await floor(page, 2);

    assert.equal(s.player.hp, expected.player.hp);
    assert.equal(s.player.level, expected.player.level);
    assert.equal(s.player.exp, expected.player.exp);
    assert.deepEqual(
      s.player.equipment,
      expected.player.equipment
    );

    assert.equal(await saved(page), checkpoint2);

    pass('E2E08', 'Reload and checkpoint recovery');

    await collectChest(page);
    await clearEnemies(page);
    await descend(page, 3);

    const checkpoint3 = await saved(page);

    pass('E2E09', 'Floor two combat and transition');

    await collectChest(page);

    s = await clearEnemies(page);

    assert.equal(s.floor, 3);
    assert.equal(s.won, true);
    assert.equal(s.dead, false);
    assert.ok(phaseTwoSeen, 'Boss phase two not observed');
    assert.ok(contains(s, 'VICTORY'));

    await page.screenshot({
      path: path.join(OUT, 'victory.png')
    });

    pass('E2E10', 'Boss phases and victory');

    if (potionUsed) {
      pass('E2E06', 'Chest rewards and potion use');
    } else {
      console.log('[REVIEW] Potion use not observed in run.');
    }

    assert.equal(await saved(page), null);

    await click(page, 480, 315);
    s = await floor(page, 1);

    assert.equal(s.player.level, 1);
    assert.equal(s.player.potions, 3);
    assert.equal(s.player.hp, 100);
    assert.equal(s.turn, 0);

    pass('E2E11', 'Victory clears save and restart resets run');

    // Separate low-HP fixture for the death scenario.
    // The full victory run above uses no state injection.
    const fixture = JSON.parse(checkpoint3);
    fixture.player.hp = 1;

    await page.evaluate(({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
    }, { key: SAVE, value: fixture });

    await page.reload();
    await page.waitForTimeout(1500);
    await click(page, 480, 321);
    await floor(page, 3);

    for (let i = 0; i < 50; i++) {
      s = await state(page);
      if (s.dead) break;

      const target = s.enemies.find(e => e.alive);
      assert.ok(target, 'Death fixture unexpectedly won');

      const moves = route(s, target);
      assert.ok(moves?.length);
      await key(page, moves[0]);
    }

    s = await state(page);
    assert.equal(s.dead, true);
    assert.equal(s.won, false);
    assert.ok(contains(s, 'GAME OVER'));

    const turn = s.turn;
    await key(page, 'ArrowRight');

    assert.equal((await state(page)).turn, turn);

    await page.screenshot({
      path: path.join(OUT, 'game-over.png')
    });

    await page.evaluate(k => {
      localStorage.setItem(k, '{invalid-json');
    }, SAVE);

    await page.reload();
    await page.waitForTimeout(1500);
    await click(page, 480, 321);
    await page.waitForTimeout(500);

    assert.equal((await state(page)).scene, 'menu');

    await click(page, 480, 382);
    await click(page, 480, 382);

    assert.equal(await saved(page), null);

    pass('E2E12', 'Death, corrupt save rejection and clearing');

    assert.deepEqual(errors, []);

    fs.writeFileSync(
      path.join(OUT, 'browser-qa-result.json'),
      JSON.stringify({
        results,
        errors,
        status: results.length === 12
          ? 'PASS' : 'REVIEW'
      }, null, 2)
    );

    console.log('\n========== M8-B SUMMARY ==========');
    console.log(`Browser cases: ${results.length}/12`);
    console.log('Complete dungeon victory: PASS');
    console.log('Page errors: 0');
    console.log('Native audio scheduling: PASS');
    console.log('Physical audio listening: NOT VERIFIED');

    if (results.length !== 12) {
      throw new Error('Remaining browser case requires review');
    }

    console.log('RESULT: M8-B BROWSER CHECKS PASSED');
  } catch (e) {
    console.error(e);

    if (page && !page.isClosed()) {
      await page.screenshot({
        path: path.join(OUT, 'browser-failure.png')
      }).catch(() => {});
    }

    fs.writeFileSync(
      path.join(OUT, 'browser-qa-result.json'),
      JSON.stringify({
        results,
        errors,
        failure: e.message,
        status: 'FAIL'
      }, null, 2)
    );

    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    if (production) production.app.close();
    if (qa) qa.app.close();
  }
})();
