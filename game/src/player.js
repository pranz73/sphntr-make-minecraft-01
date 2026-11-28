// The walker: a small box that hangs from the island's underside, kicks off downward and is
// carried back up by the sky's pull, sliding along solid blocks on each axis in turn. Also the
// reach and overlap tests the mining and placing rules use.
import { PLAYER } from './config.js';

const SKIN = 1e-4;

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onCeiling: false, facing: 1, moving: false };

  /** Put the walker's feet against the lowest solid row of column x (head under the block). */
  function spawn(x) {
    const isle = world.undersideAt(x);
    const ground = isle >= 0 ? isle : world.topAt(x);
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = ground + 1;
    body.vx = 0;
    body.vy = 0;
    body.onCeiling = true;
    body.facing = 1;
  }

  /** Whether the walker's box at (x, y) overlaps a solid cell. */
  function blocked(x, y) {
    const x0 = Math.floor(x + SKIN);
    const x1 = Math.floor(x + PLAYER.width - SKIN);
    const y0 = Math.floor(y + SKIN);
    const y1 = Math.floor(y + PLAYER.height - SKIN);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        if (world.solid(cx, cy)) return true;
      }
    }
    return false;
  }

  /**
   * Advance one fixed step. Positive `vy` travels down the screen. Gravity pulls up (−y), so an
   * unpinned walker rises; a kick shoves away from the ceiling and gravity carries it back.
   */
  function update(dt, move, kick) {
    body.moving = move !== 0;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;

    if (kick && body.onCeiling) body.vy = PLAYER.kick;
    body.vy -= PLAYER.gravity * dt;
    body.vy = Math.max(-PLAYER.maxRise, Math.min(PLAYER.kick, body.vy));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onCeiling = false;
    if (!blocked(body.x, ny)) {
      body.y = ny;
    } else if (body.vy < 0) {
      // Head meets a ceiling while rising: rest against its underside.
      body.y = Math.floor(ny) + 1;
      body.vy = 0;
      body.onCeiling = true;
    } else {
      // Feet meet a block while dropping (a shard's top): sit on it for the instant.
      body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      body.vy = 0;
    }

    // Standing under a block counts as pinned even between exact contact steps.
    if (!body.onCeiling && blocked(body.x, body.y - 0.05)) body.onCeiling = true;

    // A drifting block may have risen into the walker: nudge out of it.
    let guard = 0;
    while (blocked(body.x, body.y) && guard < 8) {
      body.y += 1;
      guard += 1;
    }
  }

  /** Whether a cell is within the walker's reach from the middle of the body. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the walker's box (never build a block inside yourself). */
  function overlapsCell(cx, cy) {
    return cx + 1 > body.x + SKIN && cx < body.x + PLAYER.width - SKIN
      && cy + 1 > body.y + SKIN && cy < body.y + PLAYER.height - SKIN;
  }

  return { body, spawn, update, reaches, overlapsCell };
}
