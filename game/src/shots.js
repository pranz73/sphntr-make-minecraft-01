// The screenshot scenes behind ?shot=start|play|end|fall. Each starts a fresh island from the seed
// and builds the scene with the game's own rules (mining upward, placing the hanging stair, letting
// drifttuff drift), so the same seed always paints the same frame.
import { DRIFTTUFF, LOAM, SLATE, STEP, TILE, VIEW } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold the controls for a stretch of play. */
function play(game, seconds, controls) {
  for (let t = 0; t < seconds; t += STEP) {
    game.step(STEP, {
      move: 0,
      kick: false,
      slot: -1,
      dig: false,
      place: false,
      mouse: { x: VIEW.width / 2, y: VIEW.height / 2 },
      ...controls,
    });
  }
}

/** Stand the walker under the island's lowest block in column x. */
function standUnder(game, x) {
  const b = game.player.body;
  b.x = x + 0.5 - 0.4;
  b.y = game.world.undersideAt(x) + 1;
  b.vx = 0;
  b.vy = 0;
  b.onCeiling = true;
}

/**
 * Mine the nearest solid block above the walker that is in reach (a sky-gem included) and wait for
 * the sky to lift the walker into the gap.
 */
function mineUp(game) {
  const b = game.player.body;
  const cx = Math.floor(b.x + 0.4);
  for (let cy = Math.floor(b.y - 0.01); cy >= Math.floor(b.y - 3.4); cy -= 1) {
    if (!game.world.solid(cx, cy) || !game.player.reaches(cx, cy)) continue;
    if (game.digAt(cx, cy)) {
      play(game, 0.55, {});
      return true;
    }
  }
  for (const gem of game.world.state.gems) {
    if (gem.found || !game.player.reaches(gem.x, gem.y)) continue;
    if (game.digAt(gem.x, gem.y)) {
      play(game, 0.4, {});
      return true;
    }
  }
  return false;
}

/** Carve a shaft up from under column x until the gem in that column is in the pack. */
function shaftToGem(game, gem) {
  standUnder(game, gem.x);
  game.follow(1);
  for (let i = 0; i < 14 && !gem.found; i += 1) {
    if (game.player.reaches(gem.x, gem.y)) {
      game.digAt(gem.x, gem.y);
      break;
    }
    if (!mineUp(game)) break;
  }
  play(game, 0.25, {});
}

/** A short hanging stair of placed blocks, two wide, stepping down and to the right. */
function buildStair(game, startX, startY, steps) {
  let placed = 0;
  let y = startY;
  for (let i = 0; i < steps; i += 1) {
    const id = i % 2 === 0 ? SLATE : LOAM;
    if (game.world.place(startX + i, y, id)) placed += 1;
    if (game.world.place(startX + i + 1, y, id)) placed += 1;
    y += 1;
  }
  game.run.placed += placed;
  return { endX: startX + steps, endY: y };
}

/**
 * Set `game` to the named scene, returning the mouse position the frame should show. Any other
 * name stages the title.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end' && name !== 'fall') {
    game.run.mode = MODE_TITLE;
    game.run.time = 1.35;
    standUnder(game, 9);
    // Frame the island's left end, the walker below it, and open sky behind the card.
    game.camera.x = 0;
    game.camera.y = 120;
    return { x: VIEW.width / 2 + 30, y: VIEW.height / 2 };
  }

  game.run.mode = MODE_PLAY;
  play(game, 0.35, {});

  const islandGems = game.world.state.gems.slice(0, 3);
  shaftToGem(game, islandGems[0]);
  shaftToGem(game, islandGems[1]);

  // Build a hanging stair below the island's left third, toward the first shard.
  const stairColumns = [26, 27, 28, 29, 30, 31];
  const startY = Math.max(...stairColumns.map((x) => game.world.undersideAt(x))) + 1;
  const stair = buildStair(game, 26, startY, 5);
  const underX = stair.endX - 1;
  const b = game.player.body;
  b.x = underX + 0.5 - 0.4;
  b.y = stair.endY;
  b.vx = 0;
  b.vy = 0;
  b.onCeiling = true;
  game.run.slot = 1;

  // Loose drifttuff left at the bottom of the mined shaft climbs it, showing the twist.
  const gemColumn = islandGems[0].x;
  const shaftFloor = game.world.undersideAt(gemColumn);
  game.world.set(gemColumn, shaftFloor, DRIFTTUFF);
  game.world.set(gemColumn, shaftFloor - 1, DRIFTTUFF);
  game.world.set(gemColumn, shaftFloor - 2, DRIFTTUFF);
  play(game, 1.35, {});

  game.run.time = 151.4;
  game.run.message = `Sky-gem ${game.run.gems} of 6`;
  game.follow(1);

  // Frame the island ceiling, the mined shaft, the stair and the first shard together.
  const maxX = game.world.width * TILE - VIEW.width;
  const maxY = game.world.height * TILE - VIEW.height;
  game.camera.x = 0;
  game.camera.y = Math.max(0, Math.min(maxY, 150));

  const target = {
    x: stair.endX * TILE - game.camera.x + TILE / 2,
    y: (stair.endY - 1) * TILE - game.camera.y + TILE / 2,
  };

  if (name === 'end') {
    game.run.gems = 6;
    game.run.time = 211;
    game.run.dug = 54;
    game.run.placed = 21;
    game.run.mode = MODE_WON;
    game.run.message = 'All six sky-gems gathered';
  } else if (name === 'fall') {
    game.run.mode = MODE_LOST;
    game.run.gems = 2;
    game.run.time = 97.6;
    game.run.message = 'Lost to the high sky';
    const body = game.player.body;
    body.x = game.world.width - 2.2;
    body.y = 12.5;
    body.vx = 0;
    body.vy = -6;
    game.camera.x = maxX;
    game.camera.y = 0;
    return { x: VIEW.width / 2, y: VIEW.height / 2 };
  }
  return target;
}
