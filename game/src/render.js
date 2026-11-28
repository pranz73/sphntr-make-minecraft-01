// Drawing for Upfall Isle: the cold sky and its ringed moon, the hanging island and its mossy
// underside, drifting motes, the six glowing sky-gems, the upside-down walker, the HUD, and the
// title, pause, win and lost screens. Flat colours only, no image files.
import {
  AIR, BLOCKS, DRIFTTUFF, GEMS, HOTBAR, MOSSLOAM, PALETTE, PLAYER, SKYGEM, SKYROOT, SLATE, TILE, VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** A stable pseudo-random number from three integers, so every speck is the same every frame. */
function hash3(x, y, salt) {
  const s = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(g, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

function diamond(g, x, y, size) {
  g.beginPath();
  g.moveTo(x, y - size);
  g.lineTo(x + size * 0.72, y);
  g.lineTo(x, y + size);
  g.lineTo(x - size * 0.72, y);
  g.closePath();
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: hash3(i, 1, 3) * (VIEW.width + 80) - 40,
      y: hash3(i, 2, 9) * (VIEW.height + 80) - 40,
      z: 0.04 + hash3(i, 3, 11) * 0.3,
      size: 0.6 + hash3(i, 4, 5) * 1.7,
      phase: hash3(i, 5, 7) * Math.PI * 2,
    });
  }

  const motes = [];
  for (let i = 0; i < 54; i += 1) {
    motes.push({
      x: hash3(i, 6, 13) * (VIEW.width + 60) - 30,
      y: hash3(i, 7, 17) * (VIEW.height + 90),
      speed: 9 + hash3(i, 8, 19) * 22,
      size: 0.8 + hash3(i, 9, 23) * 1.5,
      alpha: 0.12 + hash3(i, 10, 29) * 0.24,
    });
  }

  const farShards = [];
  for (let i = 0; i < 7; i += 1) {
    farShards.push({
      x: hash3(i, 11, 31) * 2200,
      y: 260 + hash3(i, 12, 37) * 1180,
      w: 80 + hash3(i, 13, 41) * 190,
      h: 20 + hash3(i, 14, 43) * 46,
    });
  }

  function drawBackdrop(camera, clock) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.52, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const glow = g.createRadialGradient(VIEW.width * 0.5, VIEW.height * 1.12, 60, VIEW.width * 0.5, VIEW.height * 1.12, 620);
    glow.addColorStop(0, 'rgba(64, 164, 160, 0.28)');
    glow.addColorStop(1, 'rgba(64, 164, 160, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // The ringed moon, a slow companion in the upper sky.
    const mx = VIEW.width * 0.81 - camera.x * 0.03;
    const my = 118 - camera.y * 0.05;
    g.save();
    g.globalAlpha = 0.9;
    g.fillStyle = 'rgba(242, 231, 196, 0.08)';
    g.beginPath();
    g.arc(mx, my, 96, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PALETTE.moon;
    g.beginPath();
    g.arc(mx, my, 52, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PALETTE.moonShade;
    g.beginPath();
    g.arc(mx - 16, my + 12, 10, 0, Math.PI * 2);
    g.arc(mx + 18, my - 14, 7, 0, Math.PI * 2);
    g.arc(mx + 8, my + 26, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(159, 183, 201, 0.75)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(mx, my, 102, 26, -0.38, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    for (const star of stars) {
      const x = ((star.x - camera.x * star.z) % (VIEW.width + 80) + VIEW.width + 80) % (VIEW.width + 80) - 40;
      const y = ((star.y - camera.y * star.z) % (VIEW.height + 80) + VIEW.height + 80) % (VIEW.height + 80) - 40;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(clock * 1.4 + star.phase));
      g.globalAlpha = 0.25 + star.z * 1.9 * twinkle;
      g.fillStyle = PALETTE.star;
      g.fillRect(x, y, star.size, star.size);
    }
    g.globalAlpha = 1;

    // Far-off shards, barely there, to give the sky depth.
    for (const shard of farShards) {
      const x = shard.x - camera.x * 0.24;
      const y = shard.y - camera.y * 0.24;
      g.fillStyle = 'rgba(10, 33, 48, 0.85)';
      g.beginPath();
      g.ellipse(x + shard.w / 2, y, shard.w / 2, shard.h / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(46, 92, 104, 0.35)';
      g.beginPath();
      g.ellipse(x + shard.w / 2, y + shard.h * 0.28, shard.w * 0.44, shard.h * 0.2, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Motes rising upward, the way everything loose goes here.
    for (const mote of motes) {
      const x = mote.x - camera.x * 0.5;
      const y = (((mote.y - clock * mote.speed - camera.y * 0.5) % (VIEW.height + 90)) + VIEW.height + 90) % (VIEW.height + 90) - 30;
      g.globalAlpha = mote.alpha;
      g.fillStyle = PALETTE.star;
      g.fillRect(x, y, mote.size, mote.size * 2.4);
    }
    g.globalAlpha = 1;
  }

  function drawVine(x, y, len, seed) {
    g.strokeStyle = 'rgba(96, 176, 138, 0.85)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (seed - 0.5) * 6, y + len * 0.6, x + (seed - 0.5) * 10, y + len);
    g.stroke();
    g.fillStyle = 'rgba(120, 205, 158, 0.8)';
    g.fillRect(x + (seed - 0.5) * 10 - 1.4, y + len, 3, 2);
  }

  function drawBlock(id, x, y) {
    const sx = Math.round(x * TILE - 0);
    const sy = Math.round(y * TILE - 0);
    const block = BLOCKS[id];
    g.fillStyle = block.base;
    g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = 'rgba(0, 0, 0, 0.22)';
    g.fillRect(sx, sy, TILE, 2);
    g.fillRect(sx, sy, 2, TILE);
    g.fillStyle = 'rgba(255, 255, 255, 0.10)';
    g.fillRect(sx, sy + TILE - 2, TILE, 2);
    g.fillRect(sx + TILE - 2, sy, 2, TILE);

    const flecks = id === SKYROOT ? 2 : 3;
    g.fillStyle = block.fleck;
    for (let i = 0; i < flecks; i += 1) {
      const fx = sx + 4 + Math.floor(hash3(x, y, i + 1) * (TILE - 9));
      const fy = sy + 4 + Math.floor(hash3(x, y, i + 8) * (TILE - 9));
      const size = 1.4 + hash3(x, y, i + 15) * 2.2;
      g.globalAlpha = 0.5;
      g.fillRect(fx, fy, size, size);
    }
    g.globalAlpha = 1;

    if (id === SLATE && hash3(x, y, 27) > 0.72) {
      g.strokeStyle = 'rgba(20, 32, 48, 0.5)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(sx + 5, sy + 6);
      g.lineTo(sx + 11, sy + 12);
      g.lineTo(sx + 9, sy + 18);
      g.stroke();
    }
  }

  function drawGemCell(x, y, clock) {
    const cx = x * TILE + TILE / 2;
    const cy = y * TILE + TILE / 2;
    const pulse = 0.5 + 0.5 * Math.sin(clock * 2.6 + x * 0.7 + y * 0.4);
    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, TILE * (1.35 + pulse * 0.35));
    glow.addColorStop(0, 'rgba(255, 127, 220, 0.6)');
    glow.addColorStop(0.5, 'rgba(255, 95, 210, 0.18)');
    glow.addColorStop(1, 'rgba(255, 95, 210, 0)');
    g.fillStyle = glow;
    g.fillRect(cx - TILE * 2, cy - TILE * 2, TILE * 4, TILE * 4);

    g.fillStyle = '#241a33';
    roundRect(g, cx - 9, cy - 9, 18, 18, 4);
    g.fill();
    g.strokeStyle = 'rgba(255, 160, 230, 0.55)';
    g.lineWidth = 1;
    g.stroke();

    g.save();
    g.translate(cx, cy);
    g.rotate(clock * 0.6 + x * 0.2);
    g.fillStyle = PALETTE.gemGlow;
    diamond(g, 0, 0, 8 + pulse * 1.2);
    g.fill();
    g.fillStyle = PALETTE.ink;
    diamond(g, -1, -1, 3.2);
    g.fill();
    g.restore();

    g.fillStyle = 'rgba(255, 236, 252, 0.9)';
    const sparkle = 3 + pulse * 2;
    g.fillRect(cx + 8, cy - sparkle, 1.5, sparkle * 2);
    g.fillRect(cx + 8 - sparkle + 0.7, cy - 1, sparkle * 2, 1.5);
  }

  function drawWorld(game, clock) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const x1 = x0 + Math.ceil(VIEW.width / TILE) + 2;
    const y1 = y0 + Math.ceil(VIEW.height / TILE) + 2;

    g.save();
    g.translate(-camera.x, -camera.y);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        if (id === SKYGEM) {
          drawGemCell(x, y, clock);
          continue;
        }
        drawBlock(id, x, y);
        if (id === MOSSLOAM && world.get(x, y + 1) === AIR) {
          const px = x * TILE + 4 + hash3(x, y, 33) * (TILE - 8);
          const py = y * TILE + TILE - 1;
          const len = 5 + hash3(x, y, 34) * 11;
          drawVine(px, py, len, hash3(x, y, 35));
        }
        if (id === DRIFTTUFF && world.get(x, y - 1) === AIR) {
          const wx = x * TILE + TILE / 2 + Math.sin(clock * 3 + x) * 3;
          g.strokeStyle = 'rgba(230, 214, 164, 0.45)';
          g.lineWidth = 1;
          const wy = y * TILE - 4;
          g.beginPath();
          g.moveTo(wx - 4, wy);
          g.lineTo(wx - 2, wy - 5);
          g.moveTo(wx + 3, wy);
          g.lineTo(wx + 5, wy - 4);
          g.stroke();
        }
      }
    }
    g.restore();
  }

  function drawParticles(game) {
    const { particles, camera } = game;
    for (const p of particles) {
      const x = p.x * TILE - camera.x;
      const y = p.y * TILE - camera.y;
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      g.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  function drawWalker(game, clock) {
    const { body } = game.player;
    const camera = game.camera;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const cx = (body.x + PLAYER.width / 2) * TILE - camera.x;
    const cy = (body.y + PLAYER.height / 2) * TILE - camera.y;

    const lampX = cx + body.facing * 12;
    const lampY = cy + 12;
    const lampGlow = g.createRadialGradient(lampX, lampY, 1, lampX, lampY, 46);
    lampGlow.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
    lampGlow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    g.fillStyle = lampGlow;
    g.fillRect(lampX - 46, lampY - 46, 92, 92);

    const phase = body.moving ? clock * 11 : clock * 2.2;
    const swing = Math.sin(phase) * (body.moving ? 4 : 1.2);

    g.save();
    g.translate(cx, cy);
    g.rotate(Math.PI);
    g.scale(body.facing, 1);

    // The scarf hangs toward the ground, which here is the open sky below.
    g.strokeStyle = PALETTE.walkerScarf;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-2, -h / 2 + 9);
    g.quadraticCurveTo(-9 + Math.sin(clock * 6) * 3, -h / 2 + 2, -13 + Math.sin(clock * 6 + 1) * 4, -h / 2 - 6);
    g.stroke();
    g.lineCap = 'butt';

    // Boots at the ceiling.
    g.fillStyle = '#2c3c4a';
    g.fillRect(-7 + swing, h / 2 - 4, 6, 5);
    g.fillRect(1 - swing, h / 2 - 4, 6, 5);

    // Cloak and body.
    g.fillStyle = PALETTE.walkerCloakDark;
    roundRect(g, -w / 2 + 1, -h / 2 + 8, w - 2, h - 14, 7);
    g.fill();
    g.fillStyle = PALETTE.walkerCloak;
    roundRect(g, -w / 2 + 3, -h / 2 + 10, w - 6, h - 20, 6);
    g.fill();

    // Arms.
    g.fillStyle = PALETTE.walkerCloak;
    g.fillRect(-w / 2 - 2, -h / 2 + 16, 4, 10);
    g.fillRect(w / 2 - 2, -h / 2 + 16, 4, 10);
    g.fillStyle = PALETTE.walkerSkin;
    g.fillRect(w / 2 - 2, -h / 2 + 25, 4, 4);

    // Head, hood, goggles.
    g.fillStyle = PALETTE.walkerSkin;
    g.beginPath();
    g.arc(0, -h / 2 + 8, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PALETTE.walkerCloakDark;
    g.beginPath();
    g.arc(0, -h / 2 + 8, 8, Math.PI * 1.02, Math.PI * 1.98);
    g.fill();
    g.fillStyle = PALETTE.walkerGoggles;
    g.fillRect(-7, -h / 2 + 6, 14, 4);
    g.fillStyle = 'rgba(255, 255, 255, 0.75)';
    g.fillRect(-5, -h / 2 + 6, 3, 2);
    g.fillRect(2, -h / 2 + 6, 3, 2);

    // Lamp in the free hand.
    g.fillStyle = '#3a4a58';
    g.fillRect(w / 2 - 1, -h / 2 + 27, 6, 2);
    g.fillStyle = PALETTE.walkerLamp;
    g.beginPath();
    g.arc(w / 2 + 3, -h / 2 + 30, 3.4, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (cell.x < 0 || cell.y < 0 || cell.x >= game.world.width || cell.y >= game.world.height) return;
    const inReach = game.player.reaches(cell.x, cell.y);
    const x = cell.x * TILE - game.camera.x;
    const y = cell.y * TILE - game.camera.y;
    if (!inReach) {
      g.strokeStyle = 'rgba(255, 122, 114, 0.28)';
      g.lineWidth = 1.5;
      g.setLineDash([4, 5]);
      g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      g.setLineDash([]);
      return;
    }
    g.strokeStyle = PALETTE.aim;
    g.lineWidth = 2;
    g.setLineDash([5, 4]);
    g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    g.setLineDash([]);
    if (game.world.get(cell.x, cell.y) === SKYGEM) {
      g.fillStyle = 'rgba(255, 155, 228, 0.95)';
      g.font = `bold 12px ${FONT}`;
      g.textAlign = 'center';
      g.fillText('SKY-GEM', x + TILE / 2, y - 6);
    }
  }

  function drawGemPips(x, y, collected, total, size) {
    for (let i = 0; i < total; i += 1) {
      const px = x + i * (size * 2 + 6);
      if (i < collected) {
        g.fillStyle = PALETTE.gemGlow;
        diamond(g, px, y, size);
        g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.8)';
        diamond(g, px - size * 0.18, y - size * 0.22, size * 0.34);
        g.fill();
      } else {
        g.strokeStyle = 'rgba(150, 190, 205, 0.5)';
        g.lineWidth = 1.5;
        diamond(g, px, y, size);
        g.stroke();
      }
    }
  }

  function panel(x, y, w, h, radius) {
    g.fillStyle = PALETTE.panel;
    roundRect(g, x, y, w, h, radius ?? 14);
    g.fill();
    g.strokeStyle = PALETTE.panelEdge;
    g.lineWidth = 1;
    g.stroke();
  }

  function drawHud(game, clock) {
    const { run } = game;

    panel(22, 20, 306, 92);
    g.textAlign = 'left';
    g.fillStyle = PALETTE.dim;
    g.font = `bold 11px ${FONT}`;
    g.fillText('SKY-GEMS GATHERED', 40, 44);
    g.fillStyle = PALETTE.ink;
    g.font = `bold 24px ${FONT}`;
    g.fillText(`${run.gems} / ${GEMS}`, 40, 72);
    drawGemPips(126, 64, run.gems, GEMS, 8);
    g.textAlign = 'right';
    g.fillStyle = PALETTE.dim;
    g.font = `bold 11px ${FONT}`;
    g.fillText('TIME', 308, 44);
    g.fillStyle = PALETTE.ink;
    g.font = `bold 24px ${FONT}`;
    g.fillText(formatTime(run.time), 308, 72);

    panel(22, 122, 306, 46, 12);
    g.fillStyle = 'rgba(127, 227, 196, 0.9)';
    g.font = `bold 14px ${FONT}`;
    g.textAlign = 'left';
    g.fillText('GRAVITY', 40, 151);
    g.fillStyle = PALETTE.walkerCloak;
    g.font = `bold 20px ${FONT}`;
    g.fillText('↑', 104, 152);
    g.fillStyle = PALETTE.dim;
    g.font = `12px ${FONT}`;
    g.fillText('the sky pulls up', 136, 150);

    panel(VIEW.width - 306, 20, 284, 66);
    g.textAlign = 'right';
    g.fillStyle = PALETTE.ink;
    g.font = `bold 15px ${FONT}`;
    g.fillText('UPFALL ISLE', VIEW.width - 40, 45);
    g.fillStyle = PALETTE.dim;
    g.font = `12px ${FONT}`;
    g.fillText(`hanging isle · seed ${run.seed}`, VIEW.width - 40, 66);

    if (run.message) {
      g.textAlign = 'center';
      g.font = `bold 20px ${FONT}`;
      g.fillStyle = 'rgba(5, 12, 22, 0.62)';
      const width = g.measureText(run.message).width + 44;
      roundRect(g, VIEW.width / 2 - width / 2, 118, width, 40, 20);
      g.fill();
      g.fillStyle = run.mode === MODE_WON ? PALETTE.walkerCloak : PALETTE.ink;
      g.fillText(run.message, VIEW.width / 2, 145);
    }

    const slotW = 70;
    const gap = 12;
    const total = HOTBAR.length * slotW + (HOTBAR.length - 1) * gap;
    const startX = VIEW.width / 2 - total / 2;
    const y = VIEW.height - 96;
    HOTBAR.forEach((id, i) => {
      const x = startX + i * (slotW + gap);
      const active = run.slot === i;
      g.fillStyle = active ? 'rgba(20, 46, 58, 0.92)' : 'rgba(6, 16, 27, 0.72)';
      roundRect(g, x, y, slotW, slotW, 12);
      g.fill();
      g.strokeStyle = active ? PALETTE.walkerCloak : 'rgba(140, 219, 220, 0.3)';
      g.lineWidth = active ? 2 : 1;
      g.stroke();
      g.fillStyle = BLOCKS[id].base;
      roundRect(g, x + 12, y + 10, 28, 28, 5);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.12)';
      g.fillRect(x + 12, y + 34, 28, 3);
      g.fillStyle = PALETTE.dim;
      g.font = `bold 10px ${FONT}`;
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 6, y + 16);
      g.textAlign = 'right';
      g.fillStyle = PALETTE.ink;
      g.font = `bold 14px ${FONT}`;
      g.fillText(String(run.carried[id] ?? 0), x + slotW - 8, y + 62);
      g.textAlign = 'center';
      g.fillStyle = PALETTE.dim;
      g.font = `9px ${FONT}`;
      g.fillText(BLOCKS[id].name.toUpperCase(), x + slotW / 2, y + 50);
    });

    g.textAlign = 'center';
    g.fillStyle = 'rgba(180, 210, 225, 0.62)';
    g.font = `11px ${FONT}`;
    g.fillText('A / D WALK   ·   SPACE KICK OFF   ·   LEFT CLICK MINE   ·   RIGHT CLICK BUILD   ·   1-3 PICK', VIEW.width / 2, VIEW.height - 14);
  }

  function drawVignette() {
    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function heading(text, y, size, color) {
    g.textAlign = 'center';
    g.font = `bold ${size}px ${FONT}`;
    g.fillStyle = color ?? PALETTE.ink;
    g.fillText(text, VIEW.width / 2, y);
  }

  function drawTitle(game, clock, best) {
    g.fillStyle = 'rgba(4, 11, 20, 0.58)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    drawVignette();

    const pulse = 0.5 + 0.5 * Math.sin(clock * 2);

    // A soft scrim keeps the name and instructions legible over the island.
    const scrim = g.createRadialGradient(VIEW.width / 2, 360, 120, VIEW.width / 2, 360, 640);
    scrim.addColorStop(0, 'rgba(3, 9, 17, 0.58)');
    scrim.addColorStop(1, 'rgba(3, 9, 17, 0)');
    g.fillStyle = scrim;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // A halo of six gems behind the name.
    const halo = g.createRadialGradient(VIEW.width / 2, 225, 20, VIEW.width / 2, 225, 370);
    halo.addColorStop(0, 'rgba(255, 111, 216, 0.16)');
    halo.addColorStop(1, 'rgba(255, 111, 216, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, VIEW.width, 470);
    for (let i = 0; i < GEMS; i += 1) {
      const angle = -Math.PI / 2 + (i - (GEMS - 1) / 2) * 0.24;
      const gx = VIEW.width / 2 + Math.cos(angle) * 430;
      const gy = 250 + Math.sin(angle) * 170;
      g.save();
      g.translate(gx, gy);
      g.rotate(clock * 0.4 + i);
      g.fillStyle = 'rgba(255, 111, 216, 0.75)';
      diamond(g, 0, 0, 9 + pulse * 2);
      g.fill();
      g.restore();
    }

    g.textAlign = 'center';
    const titleGradient = g.createLinearGradient(0, 120, 0, 320);
    titleGradient.addColorStop(0, '#eafff6');
    titleGradient.addColorStop(0.55, PALETTE.walkerCloak);
    titleGradient.addColorStop(1, PALETTE.gemGlow);
    g.font = `bold 96px ${FONT}`;
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(5, 13, 23, 0.8)';
    g.strokeText('UPFALL', VIEW.width / 2, 208);
    g.fillStyle = titleGradient;
    g.fillText('UPFALL', VIEW.width / 2, 208);
    g.font = `bold 92px ${FONT}`;
    g.strokeText('ISLE', VIEW.width / 2, 292);
    g.fillText('ISLE', VIEW.width / 2, 292);

    g.fillStyle = 'rgba(240, 250, 255, 0.92)';
    g.font = `600 20px ${FONT}`;
    g.fillText('An upside-down voxel sandbox', VIEW.width / 2, 334);

    g.fillStyle = 'rgba(210, 232, 242, 0.88)';
    g.font = `16px ${FONT}`;
    g.fillText('The island hangs above the sky. So do you.', VIEW.width / 2, 372);
    g.fillText('Mine upward through its belly, build down into the void for the shards,', VIEW.width / 2, 394);
    g.fillText('and gather all six sky-gems before the edge takes you.', VIEW.width / 2, 416);

    panel(VIEW.width / 2 - 332, 446, 664, 132, 18);
    g.textAlign = 'left';
    g.fillStyle = PALETTE.ink;
    g.font = `bold 13px ${FONT}`;
    g.fillText('A  D  /  ←  →', 372, 478);
    g.fillText('SPACE  /  ↓', 372, 506);
    g.fillText('LEFT CLICK', 372, 534);
    g.fillText('RIGHT CLICK', 372, 562);
    g.fillStyle = PALETTE.dim;
    g.font = `13px ${FONT}`;
    g.fillText('walk the island underside', 548, 478);
    g.fillText('kick off downward (the sky brings you back)', 548, 506);
    g.fillText('mine a block, or a gem', 548, 534);
    g.fillText('place loam, slate or drifttuff', 548, 562);

    g.textAlign = 'center';
    g.globalAlpha = 0.55 + pulse * 0.45;
    g.fillStyle = PALETTE.walkerCloak;
    g.font = `bold 22px ${FONT}`;
    g.fillText('PRESS SPACE OR CLICK TO FALL UP', VIEW.width / 2, 622);
    g.globalAlpha = 1;

    g.fillStyle = PALETTE.dim;
    g.font = `14px ${FONT}`;
    g.fillText(best > 0 ? `Best time ${formatTime(best)}   ·   1-3 pick a block   ·   P pause` : '6 SKY-GEMS  ·  ONE HANGING ISLE  ·  NO FLOOR BELOW', VIEW.width / 2, 656);
  }

  function drawPause() {
    g.fillStyle = 'rgba(4, 11, 20, 0.7)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 220, 288, 440, 150, 20);
    heading('PAUSED', 352, 42, PALETTE.ink);
    g.textAlign = 'center';
    g.fillStyle = PALETTE.dim;
    g.font = `16px ${FONT}`;
    g.fillText('Press P or SPACE to keep hanging', VIEW.width / 2, 396);
  }

  function drawWon(game, best) {
    const { run } = game;
    g.fillStyle = 'rgba(4, 11, 20, 0.66)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    drawVignette();
    panel(VIEW.width / 2 - 384, 150, 768, 420, 24);

    g.textAlign = 'center';
    g.fillStyle = PALETTE.walkerCloak;
    g.font = `bold 14px ${FONT}`;
    g.fillText('THE HANGING ISLE REMEMBERS YOU', VIEW.width / 2, 196);
    heading('ISLE RESTORED', 258, 56, PALETTE.ink);
    g.fillStyle = PALETTE.gemGlow;
    g.font = `bold 22px ${FONT}`;
    g.fillText('All six sky-gems gathered', VIEW.width / 2, 302);
    drawGemPips(VIEW.width / 2 - 68, 336, GEMS, GEMS, 10);

    g.fillStyle = PALETTE.dim;
    g.font = `bold 12px ${FONT}`;
    g.fillText('TIME', VIEW.width / 2 - 190, 396);
    g.fillText('BLOCKS MINED', VIEW.width / 2, 396);
    g.fillText('BLOCKS PLACED', VIEW.width / 2 + 190, 396);
    g.fillStyle = PALETTE.ink;
    g.font = `bold 32px ${FONT}`;
    g.fillText(formatTime(run.time), VIEW.width / 2 - 190, 436);
    g.fillText(String(run.dug), VIEW.width / 2, 436);
    g.fillText(String(run.placed), VIEW.width / 2 + 190, 436);

    g.fillStyle = PALETTE.dim;
    g.font = `15px ${FONT}`;
    g.fillText(best > 0 ? `Best time ${formatTime(best)}` : 'A clean ascent, walker.', VIEW.width / 2, 486);
    g.fillStyle = PALETTE.walkerCloak;
    g.font = `bold 20px ${FONT}`;
    g.fillText('PRESS SPACE TO HANG A NEW ISLE', VIEW.width / 2, 534);
  }

  function drawLost(game, best) {
    const { run } = game;
    g.fillStyle = 'rgba(4, 11, 20, 0.7)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    drawVignette();
    panel(VIEW.width / 2 - 350, 178, 700, 366, 24);

    g.textAlign = 'center';
    g.fillStyle = PALETTE.aimBad;
    g.font = `bold 14px ${FONT}`;
    g.fillText('THE SKY IS PATIENT', VIEW.width / 2, 224);
    heading('LOST TO THE SKY', 288, 54, PALETTE.ink);
    g.fillStyle = PALETTE.dim;
    g.font = `19px ${FONT}`;
    g.fillText(run.message || 'You drifted past the island edge.', VIEW.width / 2, 332);

    drawGemPips(VIEW.width / 2 - 68, 376, run.gems, GEMS, 10);
    g.fillStyle = PALETTE.ink;
    g.font = `bold 18px ${FONT}`;
    g.fillText(`${run.gems} of ${GEMS} sky-gems brought home   ·   ${formatTime(run.time)} adrift`, VIEW.width / 2, 424);
    g.fillStyle = PALETTE.dim;
    g.font = `15px ${FONT}`;
    g.fillText(best > 0 ? `Best time ${formatTime(best)}` : 'Keep under the isle; the edge is not a floor.', VIEW.width / 2, 460);
    g.fillStyle = PALETTE.walkerCloak;
    g.font = `bold 20px ${FONT}`;
    g.fillText('PRESS SPACE TO TRY AGAIN', VIEW.width / 2, 510);
  }

  /** Paint the whole frame for `game` in its current mode. */
  function draw(game, mouse, best, clock) {
    const time = clock ?? game.run.time;
    const camera = game.camera;
    const shake = camera.shake;
    const jitterX = shake > 0 ? Math.sin(time * 70) * shake * 2.4 : 0;
    const jitterY = shake > 0 ? Math.cos(time * 61) * shake * 2.1 : 0;

    g.save();
    g.translate(jitterX, jitterY);
    drawBackdrop(camera, time);
    drawWorld(game, time);
    drawParticles(game);
    drawWalker(game, time);
    if (game.run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawVignette();
      drawHud(game, time);
    }
    g.restore();

    if (game.run.mode === MODE_TITLE) drawTitle(game, time, best);
    else if (game.run.mode === MODE_PAUSED) {
      g.save();
      g.translate(jitterX, jitterY);
      drawVignette();
      drawHud(game, time);
      g.restore();
      drawPause();
    } else if (game.run.mode === MODE_WON) drawWon(game, best);
    else if (game.run.mode === MODE_LOST) drawLost(game, best);
  }

  return { draw };
}
