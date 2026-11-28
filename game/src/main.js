// Boot and the one loop of Upfall Isle: input is read each frame, the world advances in fixed
// 1/60 s steps and the renderer paints it. Title, play, pause, win and lost screens.
//
// ?seed=N fixes the island. ?shot=start|play|end|fall (with &seed=N) stages that scene instead of
// running the loop, paints it twice, and sets window.__shotReady for a screenshot.
import { BEST_KEY, DEFAULT_SEED, STEP, VIEW } from './config.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const game = createGame(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const mouse = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, 0, game.run.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  const memory = { best: readBest() };
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;

  function unlock() {
    audio.unlock();
  }
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('pointerdown', unlock, { once: true });

  function beginRun() {
    game.reset();
    game.run.mode = MODE_PLAY;
    input.takeActions();
    input.mouse.dig = false;
    input.mouse.place = false;
    audio.play('start');
  }

  function finish() {
    if (game.run.mode !== MODE_WON) return;
    if (memory.best === 0 || game.run.time < memory.best) {
      memory.best = Math.floor(game.run.time);
      try {
        window.localStorage.setItem(BEST_KEY, String(memory.best));
      } catch {
        // Storage may be off: the best time then lasts this visit only.
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock = now / 1000;

    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_RESTART) {
      if (run.mode === MODE_TITLE) beginRun();
      else {
        game.reset();
        game.run.mode = MODE_PLAY;
      }
    } else if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      beginRun();
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) {
      run.mode = MODE_PAUSED;
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) {
      run.mode = MODE_PLAY;
    }

    while (accumulator >= STEP) {
      const before = game.run.mode;
      game.step(STEP, {
        move: input.move(),
        kick: input.kick(),
        slot: input.takeSlot(),
        dig: input.mouse.dig,
        place: input.mouse.place,
        mouse: input.mouse,
      });
      for (const event of game.takeEvents()) audio.play(event);
      if (before === MODE_PLAY && game.run.mode !== MODE_PLAY && game.run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, memory.best, clock);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
