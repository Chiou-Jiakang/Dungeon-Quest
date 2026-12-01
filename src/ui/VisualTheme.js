
export const VISUAL_COLORS = Object.freeze({
  wall: 0x4b515b,
  floor: 0x282c35,
  player: 0x386d98,
  playerTrim: 0xa5d8ff,
  enemyTrim: 0xf0b0a0,
  bossTrim: 0xffd36c
});

export const ITEM_COLORS = Object.freeze({
  potion: '#ed9c9c',
  sword: '#c2dbed',
  armor: '#e5bf80'
});

const PIXELS = Object.freeze({
  potion: [
    [0, -2, 0xcbd5e1],
    [0, -1, 0xcbd5e1],
    [-1, 0, 0xe87979],
    [0, 0, 0xf5a3a3],
    [1, 0, 0xe87979],
    [-1, 1, 0xe87979],
    [0, 1, 0xf5a3a3],
    [1, 1, 0xe87979],
    [0, 2, 0xc75b5b]
  ],
  sword: [
    [2, -2, 0xdcebf7],
    [1, -1, 0xdcebf7],
    [0, 0, 0xa5c7df],
    [-1, -1, 0xc6a15b],
    [1, 1, 0xc6a15b],
    [-1, 1, 0xb89455],
    [-2, 2, 0x9a7844]
  ],
  armor: [
    [-1, -1, 0xd8b37b],
    [0, -1, 0xe5bf80],
    [1, -1, 0xd8b37b],
    [-1, 0, 0xb28a55],
    [0, 0, 0xe5bf80],
    [1, 0, 0xb28a55],
    [0, 1, 0xb28a55]
  ]
});

export function drawTileDetails(scene, world, size, wall, x, y) {
  const left = world.x - size / 2;
  const top = world.y - size / 2;

  const rect = (px, py, w, h, color) =>
    scene.add.rectangle(
      left + px, top + py, w, h, color
    );

  if (wall) {
    return [
      rect(size / 2, 4, size - 8, 2, 0x656b74),
      rect(size / 2, size / 2, size - 6, 1, 0x333840),
      rect(
        (x + y) % 2 === 0 ? size / 3 : size * 2 / 3,
        size / 4 + 2,
        1, size / 2 - 4, 0x333840
      )
    ];
  }

  return [
    rect(6, size - 6, 5, 1, 0x3a4049),
    rect(size - 6, 6, 4, 1, 0x3a4049)
  ];
}

export function createActorTrim(scene, color, radius = 11) {
  const offsets = [
    [-radius, -radius],
    [radius, -radius],
    [-radius, radius],
    [radius, radius]
  ];

  const parts = offsets.map(() =>
    scene.add.rectangle(0, 0, 3, 3, color)
  );

  let disposed = false;

  return {
    move(x, y) {
      if (disposed) return;

      parts.forEach((part, index) => {
        const [dx, dy] = offsets[index];
        part.setPosition(x + dx, y + dy);
      });
    },

    setVisible(visible) {
      if (disposed) return;

      parts.forEach(part => part.setVisible(visible));
    },

    destroy() {
      if (disposed) return;
      disposed = true;

      parts.forEach(part => part.destroy());
    }
  };
}

export function createItemIcon(scene, x, y) {
  const parts = Array.from({ length: 9 }, () =>
    scene.add.rectangle(x, y, 2, 2, 0xffffff)
      .setVisible(false)
  );

  let disposed = false;
  let previous = null;

  return {
    render(id) {
      if (disposed || previous === id) return;
      previous = id;

      const pattern = Object.hasOwn(PIXELS, id)
        ? PIXELS[id]
        : [];

      parts.forEach((part, index) => {
        const pixel = pattern[index];

        if (!pixel) {
          part.setVisible(false);
          return;
        }

        const [dx, dy, color] = pixel;

        part.setPosition(x + dx * 2, y + dy * 2);
        part.setFillStyle(color);
        part.setVisible(true);
      });
    },

    destroy() {
      if (disposed) return;
      disposed = true;

      parts.forEach(part => part.destroy());
    }
  };
}
