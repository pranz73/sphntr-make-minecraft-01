// The block grid of Upfall Isle: the hanging island's crown, its rolling mossy underside, the
// loose drifttuff pockets, the sky-gems, and the floating shards far below. Generation is seeded;
// mining, placing and the twist's upward drift all live here too.
import {
  AIR, BLOCKS, DRIFT_EVERY, DRIFTTUFF, GEMS, ISLAND_GEMS, LOAM, MOSSLOAM, SKYGEM, SKYROOT, SLATE, WORLD,
} from './config.js';
import { createRandom } from './random.js';

export function createWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  let random = createRandom(seed);
  const state = {
    cells,
    gems: [],
    underside: new Int16Array(w),
    driftClock: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  /** The lowest solid row of column x, counting the island and any placed build below it. */
  function topAt(x) {
    for (let y = h - 1; y >= 0; y -= 1) if (solid(x, y)) return y;
    return -1;
  }

  /** The lowest solid row of the island itself in column x (never a shard or a hanging build). */
  function undersideAt(x) {
    for (let y = WORLD.surfaceMax + 3; y >= WORLD.crown; y -= 1) if (solid(x, y)) return y;
    return -1;
  }

  function carveRollingUnderside() {
    let ground = WORLD.surfaceBase;
    for (let x = 0; x < w; x += 1) {
      const roll = random();
      if (roll < 0.27) ground -= 1;
      else if (roll > 0.73) ground += 1;
      ground = Math.max(WORLD.surfaceMin, Math.min(WORLD.surfaceMax, ground));
      state.underside[x] = ground;
    }
    // Round the island's two ends: the underside rises toward each edge, so it tapers.
    const taper = 6;
    for (let i = 0; i < taper; i += 1) {
      const lift = taper - i;
      state.underside[WORLD.islandLeft + i] = Math.max(WORLD.crown + 4, state.underside[WORLD.islandLeft + i] - lift);
      state.underside[WORLD.islandRight - i] = Math.max(WORLD.crown + 4, state.underside[WORLD.islandRight - i] - lift);
    }
  }

  function fillIsland() {
    for (let x = WORLD.islandLeft; x <= WORLD.islandRight; x += 1) {
      const ground = state.underside[x];
      for (let y = 0; y <= ground; y += 1) {
        if (y <= WORLD.crown + 1) set(x, y, SKYROOT);
        else if (y === ground) set(x, y, MOSSLOAM);
        else if (y >= ground - 2) set(x, y, LOAM);
        else set(x, y, random() < 0.82 ? SLATE : LOAM);
      }
    }
  }

  /** Pockets of loose drifttuff inside the island, where mining can set it adrift. */
  function seedDriftPockets() {
    for (let pocket = 0; pocket < 18; pocket += 1) {
      const cx = WORLD.islandLeft + 4 + Math.floor(random() * (WORLD.islandRight - WORLD.islandLeft - 8));
      const cy = state.underside[cx] - 2 - Math.floor(random() * 5);
      const size = 1 + Math.floor(random() * 2);
      for (let dy = -size; dy <= size; dy += 1) {
        for (let dx = -size - 1; dx <= size + 1; dx += 1) {
          if (Math.abs(dx) + Math.abs(dy) > size + 1) continue;
          if (get(cx + dx, cy + dy) === LOAM || get(cx + dx, cy + dy) === SLATE) set(cx + dx, cy + dy, DRIFTTUFF);
        }
      }
    }
  }

  function buryIslandGems() {
    const span = WORLD.islandRight - WORLD.islandLeft;
    for (let i = 0; i < ISLAND_GEMS; i += 1) {
      const x = WORLD.islandLeft + Math.round(((i + 0.5) / ISLAND_GEMS) * span + (random() - 0.5) * 8);
      const y = state.underside[x] - 3 - Math.floor(random() * 3);
      set(x, y, SKYGEM);
      state.gems.push({ x, y, found: false });
    }
  }

  /** A small floating shard: a lens of slate and loam with a mossy underside and one gem in it. */
  function growShard(cx, cy, halfW, thick) {
    const bottom = cy + thick;
    for (let dx = -halfW; dx <= halfW; dx += 1) {
      const x = cx + dx;
      if (x < 1 || x >= w - 1) continue;
      const lift = Math.round((Math.abs(dx) / halfW) * 2);
      const top = cy + lift;
      const low = bottom - lift;
      for (let y = top; y <= low; y += 1) {
        if (y <= top) set(x, y, SLATE);
        else if (y === low) set(x, y, MOSSLOAM);
        else set(x, y, y > low - 2 ? LOAM : SLATE);
      }
    }
    const gemX = cx;
    const gemY = bottom;
    set(gemX, gemY, SKYGEM);
    state.gems.push({ x: gemX, y: gemY, found: false });
  }

  function seedShards() {
    const shards = [
      { cx: Math.round(w * 0.2), cy: 26, halfW: 4, thick: 4 },
      { cx: Math.round(w * 0.52), cy: 46, halfW: 5, thick: 5 },
      { cx: Math.round(w * 0.82), cy: 57, halfW: 4, thick: 4 },
    ];
    for (const shard of shards) {
      growShard(shard.cx, shard.cy, shard.halfW, shard.thick);
      // A little drifttuff caught in some shards, for trouble.
      if (random() < 0.8) set(shard.cx - 1, shard.cy + 1, DRIFTTUFF);
    }
  }

  function generate() {
    random = createRandom(seed);
    cells.fill(AIR);
    state.gems.length = 0;
    state.driftClock = 0;
    carveRollingUnderside();
    fillIsland();
    seedDriftPockets();
    buryIslandGems();
    seedShards();
    if (state.gems.length !== GEMS) throw new Error(`world made ${state.gems.length} gems, wanted ${GEMS}`);
  }

  /** Mine a cell; returns the block that was there, or AIR when the cell cannot be mined. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || !BLOCKS[id].mine) return AIR;
    set(x, y, AIR);
    if (id === SKYGEM) {
      const gem = state.gems.find((g) => g.x === x && g.y === y && !g.found);
      if (gem) gem.found = true;
    }
    return BLOCKS[id].drop;
  }

  /** Place a block in an open cell; true when it fit. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The twist: loose drifttuff with open sky above it rises one tile, in steps of DRIFT_EVERY
   * seconds. `blockedBy` lets the walker's body stay in the way. Returns how many tiles drifted.
   */
  function drift(dt, blockedBy) {
    state.driftClock += dt;
    if (state.driftClock < DRIFT_EVERY) return 0;
    state.driftClock -= DRIFT_EVERY;
    let moved = 0;
    for (let y = 1; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (get(x, y) !== DRIFTTUFF) continue;
        if (y - 1 < 0) {
          // It has drifted off the top of the sky: gone.
          set(x, y, AIR);
          moved += 1;
          continue;
        }
        if (get(x, y - 1) !== AIR) continue;
        if (blockedBy && blockedBy(x, y - 1)) continue;
        set(x, y - 1, DRIFTTUFF);
        set(x, y, AIR);
        moved += 1;
      }
    }
    return moved;
  }

  generate();
  return { state, get, set, solid, dig, place, drift, topAt, undersideAt, generate, width: w, height: h };
}
