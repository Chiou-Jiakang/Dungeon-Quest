import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const qa = mode === 'qa';

  return {
    plugins: qa ? [{
      name: 'dungeon-quest-qa-observer',
      apply: 'build',
      enforce: 'post',

      transform(code, id) {
        const path = id.replace(/\\/g, '/').split('?')[0];

        if (!path.endsWith('/src/main.js')) return;

        return code + `
window.__DQ_QA_READ__ = () => {
  if (!game.scene.isActive('DungeonScene')) {
    return {
      scene: game.scene.isActive('MenuScene')
        ? 'menu' : 'boot'
    };
  }

  const s = game.scene.getScene('DungeonScene');

  if (!s.player || !s.enemyTurnSystem) {
    return { scene: 'transition' };
  }

  const p = s.player;
  const grid = s.gridMap;

  const copyPosition = value => value
    ? { x: value.x, y: value.y }
    : null;

  const chest = s.floorLoot?.entries.find(
    entry => entry.kind === 'chest'
  );

  return {
    scene: 'dungeon',
    floor: s.dungeonFloor.number,
    turn: s.enemyTurnSystem.turn,
    dead: !p.isAlive(),
    won: s.runWon,
    sound: s.soundEffects?.enabled,

    player: {
      x: p.x,
      y: p.y,
      hp: p.hp,
      maxHp: p.maxHp,
      attack: p.attack,
      defense: p.defense,
      level: p.level,
      exp: p.exp,
      potions: p.inventory.count('potion'),
      equipment: { ...p.equipment }
    },

    enemies: s.enemyTurnSystem.enemies.map(e => ({
      x: e.x,
      y: e.y,
      hp: e.hp,
      alive: e.isAlive(),
      state: e.state
    })),

    map: Array.from(
      { length: grid.height },
      (_, y) => Array.from(
        { length: grid.width },
        (_, x) => grid.getTile(x, y)
      )
    ),

    exit: copyPosition(s.dungeonFloor.exit),
    chest: copyPosition(chest),

    texts: s.children.list
      .filter(obj => typeof obj.text === 'string')
      .map(obj => obj.text)
  };
};
`;
      }
    }] : [],

    build: {
      outDir: qa ? 'dist-qa' : 'dist',
      emptyOutDir: true,

      license: {
        fileName: 'THIRD_PARTY_LICENSES.md'
      },

      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{
              name: 'vendor',
              test: /[\\/]node_modules[\\/]/
            }]
          }
        }
      }
    }
  };
});
