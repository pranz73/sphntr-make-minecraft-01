// The rules of an Upfall Isle run: the hanging world, the walker, the pack, the six sky-gems, the
// clock, and how a run ends (every gem brought home, or the walker drifting up into the open sky).
// One step advances the twist's upward drift, the walker, and the mine or place under the cursor.
import { AIR, BLOCKS, DRIFTTUFF, GEMS, HOTBAR, LOAM, PLAYER, SKYGEM, SLATE, TILE, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const DIG_EVERY = 0.13;
const PLACE_EVERY = 0.16;

export function createGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  const moteRng = createRandom((seed ^ 0x51ed270b) | 0);
  const run = {
    mode: MODE_TITLE,
    seed,
    time: 0,
    gems: 0,
    slot: 0,
    carried: { [LOAM]: 12, [SLATE]: 6, [DRIFTTUFF]: 4 },
    dug: 0,
    placed: 0,
    message: '',
    spent: 0,
  };
  const camera = { x: 0, y: 0, shake: 0 };
  const particles = [];
  const events = [];
  let digClock = 0;
  let placeClock = 0;

  function reset() {
    world.generate();
    player.spawn(Math.round((world.width - 1) / 2));
    Object.assign(run, {
      time: 0,
      gems: 0,
      slot: 0,
      carried: { [LOAM]: 12, [SLATE]: 6, [DRIFTTUFF]: 4 },
      dug: 0,
      placed: 0,
      message: '',
      spent: 0,
    });
    particles.length = 0;
    events.length = 0;
    digClock = 0;
    placeClock = 0;
    follow(1);
  }

  /** Ease the camera toward the walker, kept inside the world's edges. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function spawnBurst(cx, cy, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = moteRng() * Math.PI * 2;
      const speed = 0.8 + moteRng() * 2.6;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        life: 0.35 + moteRng() * 0.35,
        max: 0.7,
        size: 1.4 + moteRng() * 2.6,
        color,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 1.6 * dt;
    }
    camera.shake = Math.max(0, camera.shake - dt * 3);
  }

  function setMessage(text) {
    run.message = text;
  }

  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.get(cx, cy);
    const block = BLOCKS[id];
    if (!block.mine) return false;
    world.dig(cx, cy);
    run.dug += 1;
    spawnBurst(cx + 0.5, cy + 0.5, id === SKYGEM ? '#ff9be4' : block.fleck, id === SKYGEM ? 16 : 8);
    camera.shake = Math.min(camera.shake + 0.35, 1);
    if (id === SKYGEM) {
      run.gems += 1;
      events.push('gem');
      setMessage(run.gems >= GEMS ? 'The last sky-gem!' : `Sky-gem ${run.gems} of ${GEMS}`);
      if (run.gems >= GEMS) {
        run.mode = MODE_WON;
        setMessage('All six sky-gems gathered');
        events.push('win');
      }
    } else {
      events.push('mine');
      if (id in run.carried) run.carried[id] += 1;
      else if (block.drop in run.carried) run.carried[block.drop] += 1;
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if ((run.carried[id] ?? 0) <= 0) return false;
    if (!player.reaches(cx, cy) || player.overlapsCell(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    spawnBurst(cx + 0.5, cy + 0.5, BLOCKS[id].fleck, 6);
    events.push('place');
    return true;
  }

  function lose(message) {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_LOST;
    setMessage(message);
    events.push('lose');
  }

  /** One fixed step of play under the given controls. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt * 1;
    world.drift(dt, player.overlapsCell);
    player.update(dt, controls.move, controls.kick);

    // The hazard: a walker past the edge keeps rising until the sky takes them.
    if (player.body.y + PLAYER.height < 0.1) lose('Lost to the high sky');

    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    digClock -= dt;
    placeClock -= dt;
    if (controls.dig && digClock <= 0) {
      if (digAt(cell.x, cell.y)) digClock = DIG_EVERY;
      else digClock = 0.05;
    }
    if (controls.place && placeClock <= 0) {
      if (placeAt(cell.x, cell.y)) placeClock = PLACE_EVERY;
      else placeClock = 0.08;
    }

    updateParticles(dt);
    follow(0.16);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    particles,
    reset,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    lose,
    takeEvents() {
      const taken = events.slice();
      events.length = 0;
      return taken;
    },
    blockName: (id) => BLOCKS[id].name,
    blockColor: (id) => BLOCKS[id].fleck,
  };
}
