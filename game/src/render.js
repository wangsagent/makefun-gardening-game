// render.js — everything Sunnypatch draws: sky, beds, crops, calendar,
// seed and harvest inventories, toolbar, and the watering can in your hand.
// Layout constants live here so input.js can hit-test the same rectangles.

import { CROP_LIST, cropById } from './crops.js';
import { SEASONS, DAYS_PER_SEASON, DAYS_PER_YEAR, seasonOfDay, dayInSeason, seasonGoal } from './seasons.js';
import { BED_ROWS, BED_COLS, growthStage, countRipe } from './garden.js';

export const W = 1280;
export const H = 800;

// Garden grid geometry.
export const GARDEN = { x: 36, y: 84, plotW: 126, plotH: 122, gapX: 8, gapY: 10 };
export const PANEL = { x: 860, y: 76, w: 384 };
export const TOOLBAR = { x: 36, y: 648, w: 1208, h: 132 };
export const END_DAY_BTN = { x: 1060, y: 668, w: 168, h: 52 };
export const SELL_BTN = { x: 1108, y: 556, w: 120, h: 40 };

export function plotRect(index) {
  const row = Math.floor(index / BED_COLS);
  const col = index % BED_COLS;
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function plotAtPoint(x, y) {
  for (let i = 0; i < BED_ROWS * BED_COLS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// Toolbar tool buttons: watering can, 5 seeds, harvest glove, shovel.
export function toolButtonRect(i) {
  return { x: TOOLBAR.x + 16 + i * 108, y: TOOLBAR.y + 16, w: 96, h: 100 };
}
export const TOOL_ORDER = [
  'water',
  'seed:sunberry',
  'seed:mooncarrot',
  'seed:starpepper',
  'seed:cloudmelon',
  'seed:goldpumpkin',
  'harvest',
  'shovel',
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant at a growth stage, rooted at (x, y) = soil line centre.
export function drawCrop(ctx, crop, stage, x, y, scale, t) {
  const s = scale;
  const sway = Math.sin(t * 1.6 + x * 0.05) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  if (stage === 0) {
    drawLeaf(ctx, -4 * s, -4 * s, 10 * s, -0.7, crop.leaf);
    drawLeaf(ctx, 4 * s, -4 * s, 10 * s, 0.7, crop.leaf);
  } else if (stage === 1) {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16 * s);
    ctx.stroke();
    drawLeaf(ctx, -6 * s, -10 * s, 14 * s, -0.9, crop.leaf);
    drawLeaf(ctx, 6 * s, -12 * s, 14 * s, 0.9, crop.leaf);
    drawLeaf(ctx, 0, -18 * s, 12 * s, 0, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4 * s, -18 * s, 0, -30 * s);
    ctx.stroke();
    drawLeaf(ctx, -10 * s, -16 * s, 18 * s, -1.0, crop.leaf);
    drawLeaf(ctx, 10 * s, -18 * s, 18 * s, 1.0, crop.leaf);
    drawLeaf(ctx, -4 * s, -28 * s, 15 * s, -0.4, crop.leaf);
    drawLeaf(ctx, 5 * s, -30 * s, 15 * s, 0.4, crop.leaf);
    ctx.fillStyle = '#fff8d6';
    for (const [bx, by] of [[-8, -26], [9, -30], [0, -34]]) {
      ctx.beginPath();
      ctx.arc(bx * s, by * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(5 * s, -20 * s, 0, -34 * s);
    ctx.stroke();
    drawLeaf(ctx, -12 * s, -18 * s, 20 * s, -1.0, crop.leaf);
    drawLeaf(ctx, 12 * s, -20 * s, 20 * s, 1.0, crop.leaf);
    drawLeaf(ctx, -5 * s, -32 * s, 17 * s, -0.5, crop.leaf);
    drawLeaf(ctx, 6 * s, -34 * s, 17 * s, 0.5, crop.leaf);
    drawFruit(ctx, crop, 0, -26 * s, s);
  }
  ctx.restore();
}

function drawFruit(ctx, crop, x, y, s) {
  ctx.fillStyle = crop.fruit;
  if (crop.fruitShape === 'berry') {
    for (const [dx, dy, r] of [[-8, 0, 5], [8, -2, 5], [0, 6, 5.5], [-2, -8, 4.5]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruitShape === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y - 8 * s);
    ctx.lineTo(x + 6 * s, y - 8 * s);
    ctx.lineTo(x, y + 12 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.fruitShape === 'pepper') {
    ctx.beginPath();
    ctx.ellipse(x, y, 6 * s, 11 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruitShape === 'melon') {
    ctx.beginPath();
    ctx.arc(x, y, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.fruitShape === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,0,0.4)';
    ctx.lineWidth = 2 * s;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y, 4.5 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(x - 3 * s, y - 4 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();
}

// The watering can held in the player's hand, drawn at the mouse.
export function drawWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.55 : -0.18);
  ctx.fillStyle = '#3a7bd5';
  roundRect(ctx, -14, -12, 34, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6ab8';
  ctx.fillRect(14, -8, 14, 6);
  ctx.beginPath();
  ctx.moveTo(20, -10);
  ctx.lineTo(34, -16);
  ctx.lineTo(36, -8);
  ctx.lineTo(22, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(35, -13, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f6ab8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawSeedPacket(ctx, crop, x, y, w, h) {
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2 - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x + w / 2 + 5, y + h / 2 - 9, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function render(ctx, state, t) {
  const season = seasonOfDay(state.day);
  drawSky(ctx, season, state.weather);
  drawTopBar(ctx, state, season);
  drawGarden(ctx, state, t);
  drawCalendar(ctx, state);
  drawSeedInventory(ctx, state);
  drawHarvestInventory(ctx, state);
  drawToolbar(ctx, state);
  drawParticles(ctx, state);
  drawMessage(ctx, state, t);
  if (!state.started) drawStartOverlay(ctx, state);
  else if (state.yearDone) drawYearDoneOverlay(ctx, state);
  else if (state.goalBannerUntil > t) drawGoalBanner(ctx, state);
  drawCursor(ctx, state, t);
}

function drawSky(ctx, season, weather) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.55, '#f7f0dc');
  g.addColorStop(1, '#efe3c2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Rolling hills behind the beds.
  ctx.fillStyle = '#a8d88a';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(320, 560, 640, 620);
  ctx.quadraticCurveTo(960, 680, 1280, 600);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fce6e';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.quadraticCurveTo(400, 640, 800, 700);
  ctx.quadraticCurveTo(1100, 740, 1280, 690);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  if (weather === 'Rainy') {
    ctx.strokeStyle = 'rgba(90,140,200,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 173) % W;
      const ry = (i * 97 + Math.floor(performance.now() / 16) * 9) % 640;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = 'rgba(255,253,244,0.92)';
  roundRect(ctx, 24, 10, W - 48, 48, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunnypatch', 44, 35);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#6b5b3e';
  ctx.fillText('a pocket garden', 210, 37);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = season.dark;
  ctx.fillText(`${season.name} · Day ${state.day} of ${DAYS_PER_YEAR}  ·  ${state.weather}`, 640, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`🪙 ${state.coins} coins`, 1236, 34);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#6b5b3e';
  ctx.fillText(`earned ${state.totalEarned}`, 1236, 52);
}

function drawGarden(ctx, state, t) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Your garden beds', GARDEN.x, GARDEN.y - 12);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#7a6a4d';
  const ripe = countRipe(state);
  ctx.fillText(ripe > 0 ? `${ripe} crop${ripe > 1 ? 's' : ''} ripe — harvest with the glove!` : 'Plant seeds, water daily, harvest when ripe.', 260, GARDEN.y - 12);
  for (let i = 0; i < BED_ROWS * BED_COLS; i++) {
    const r = plotRect(i);
    const plot = state.plots[i];
    // Bed soil.
    ctx.fillStyle = i % 2 === 0 ? '#8a5a3b' : '#7d5236';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    roundRect(ctx, r.x + 6, r.y + r.h - 18, r.w - 12, 10, 5);
    ctx.fill();
    // Moisture tint when watered.
    if (plot.watered) {
      ctx.fillStyle = 'rgba(70,130,220,0.22)';
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10);
      ctx.fill();
    }
    // Hover highlight.
    if (state.hoverPlot === i && state.started && !state.yearDone) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(plot);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 22, 1.15, t);
      if (stage === 3) {
        // Ripe glow.
        ctx.fillStyle = 'rgba(255,210,63,0.25)';
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + r.h - 48, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 20);
      } else {
        // Growth pips.
        ctx.fillStyle = 'rgba(255,253,244,0.85)';
        for (let p = 0; p < 3; p++) {
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 - 14 + p * 14, r.y + 16, 4, 0, Math.PI * 2);
          ctx.fillStyle = p < stage ? '#ffd23f' : 'rgba(255,253,244,0.85)';
          ctx.fill();
        }
      }
      if (plot.watered) {
        ctx.fillStyle = '#4db2ff';
        ctx.font = '13px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText('💧', r.x + 8, r.y + 20);
      }
    } else {
      ctx.fillStyle = 'rgba(255,253,244,0.5)';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2 + 4);
    }
  }
}

function drawCalendar(ctx, state) {
  const x = PANEL.x;
  const y = PANEL.y;
  const w = PANEL.w;
  const h = 210;
  ctx.fillStyle = 'rgba(255,253,244,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 Season calendar', x + 16, y + 26);
  const season = seasonOfDay(state.day);
  ctx.textAlign = 'right';
  ctx.fillStyle = season.dark;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`${season.name} · Day ${dayInSeason(state.day)}/7`, x + w - 16, y + 26);
  // 7 columns x 4 rows = the whole year; each row is one week, one season.
  const gx = x + 16 + 52;
  const gy = y + 44;
  const cw = (w - 32 - 52 - 6 * 4) / 7;
  const ch = 26;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let s = 0; s < 4; s++) {
    ctx.fillStyle = SEASONS[s].dark;
    ctx.fillText(SEASONS[s].name, x + 16 + 24, gy + 22 + s * (ch + 3) + ch / 2);
  }
  for (let d = 1; d <= DAYS_PER_YEAR; d++) {
    const row = Math.floor((d - 1) / 7);
    const col = (d - 1) % 7;
    const cx = gx + col * (cw + 4);
    const cy = gy + 22 + row * (ch + 3);
    const sIdx = Math.floor((d - 1) / DAYS_PER_SEASON);
    ctx.fillStyle = d === state.day ? '#ffd23f' : SEASONS[sIdx].color;
    roundRect(ctx, cx, cy, cw, ch, 6);
    ctx.fill();
    if (d < state.day) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(ctx, cx, cy, cw, ch, 6);
      ctx.fill();
    }
    if (d === state.day) {
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2.5;
      roundRect(ctx, cx, cy, cw, ch, 6);
      ctx.stroke();
    }
    ctx.fillStyle = d === state.day ? '#4a3b28' : '#5a4a33';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(String(d), cx + cw / 2, cy + ch / 2 + 1);
  }
  ctx.textBaseline = 'alphabetic';
  // Season goal progress.
  const sIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON);
  const goal = seasonGoal(sIdx);
  const pct = Math.min(1, state.seasonEarned / goal);
  ctx.fillStyle = '#4a3b28';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${season.name} goal: earn ${goal} coins`, x + 16, y + h - 14);
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, x + 200, y + h - 26, w - 216, 12, 6);
  ctx.fill();
  ctx.fillStyle = pct >= 1 ? '#3f9e4d' : '#ffd23f';
  roundRect(ctx, x + 200, y + h - 26, (w - 216) * pct, 12, 6);
  ctx.fill();
}

function drawSeedInventory(ctx, state) {
  const x = PANEL.x;
  const y = PANEL.y + 222;
  const w = PANEL.w;
  const h = 178;
  ctx.fillStyle = 'rgba(255,253,244,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Seed inventory', x + 16, y + 26);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#7a6a4d';
  ctx.textAlign = 'right';
  ctx.fillText('keys 1–5', x + w - 16, y + 26);
  ctx.textAlign = 'left';
  let ry = y + 40;
  for (const crop of CROP_LIST) {
    const count = state.seeds[crop.id] || 0;
    const selected = state.tool === `seed:${crop.id}`;
    if (selected) {
      ctx.fillStyle = '#fff3c4';
      roundRect(ctx, x + 8, ry - 4, w - 16, 26, 8);
      ctx.fill();
    }
    drawSeedPacket(ctx, crop, x + 14, ry - 2, 22, 20);
    ctx.fillStyle = '#4a3b28';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, x + 46, ry + 13);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#7a6a4d';
    const inSeason = crop.bestSeason === seasonOfDay(state.day).name;
    ctx.fillText(`${crop.growDays}d · sells ${crop.sellPrice}c${inSeason ? ' ★ in season' : ''}`, x + 150, ry + 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = count > 0 ? '#2e7d32' : '#b0a080';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`×${count}`, x + w - 84, ry + 13);
    // Buy button.
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#3f9e4d' : '#c9bfa5';
    roundRect(ctx, x + w - 72, ry - 2, 58, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${crop.seedPrice}c`, x + w - 43, ry + 12);
    ry += 27;
  }
}

export function seedBuyRect(cropIndex) {
  const y = PANEL.y + 222 + 40 + cropIndex * 27;
  return { x: PANEL.x + PANEL.w - 72, y: y - 2, w: 58, h: 20 };
}

function drawHarvestInventory(ctx, state) {
  const x = PANEL.x;
  const y = PANEL.y + 412;
  const w = PANEL.w;
  const h = 108;
  ctx.fillStyle = 'rgba(255,253,244,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest basket', x + 16, y + 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 15px Georgia, serif';
  let total = 0;
  for (const crop of CROP_LIST) {
    const count = state.harvest[crop.id] || 0;
    if (count > 0) total += crop.sellPrice * count;
  }
  ctx.fillText(total > 0 ? `worth ${total}c` : '', x + w - 16, y + 26);
  ctx.textAlign = 'left';
  let hx = x + 16;
  let any = false;
  for (const crop of CROP_LIST) {
    const count = state.harvest[crop.id] || 0;
    if (count <= 0) continue;
    any = true;
    drawFruit(ctx, crop, hx + 12, y + 62, 1.1);
    ctx.fillStyle = '#4a3b28';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`×${count}`, hx + 26, y + 66);
    hx += 56;
  }
  if (!any) {
    ctx.fillStyle = '#a08e6d';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Nothing harvested yet — ripe crops glow gold.', x + 16, y + 62);
  }
  ctx.fillStyle = total > 0 ? '#3f9e4d' : '#c9bfa5';
  roundRect(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sell all', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 26);
}

function drawToolbar(ctx, state) {
  const { x, y, w, h } = TOOLBAR;
  ctx.fillStyle = 'rgba(255,253,244,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tools — click or press a key', x + 16, y + 12);
  TOOL_ORDER.forEach((tool, i) => {
    const b = toolButtonRect(i);
    const selected = state.tool === tool;
    ctx.fillStyle = selected ? '#fff3c4' : '#f7f0dc';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e0a800' : '#d8c9a3';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    if (tool === 'water') {
      drawWateringCan(ctx, b.x + b.w / 2 - 6, b.y + 34, false);
      ctx.fillStyle = '#4a3b28';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('Watering can', b.x + b.w / 2, b.y + 66);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#7a6a4d';
      ctx.fillText('[Q]', b.x + b.w / 2, b.y + 84);
    } else if (tool.startsWith('seed:')) {
      const crop = cropById(tool.slice(5));
      drawSeedPacket(ctx, crop, b.x + b.w / 2 - 14, b.y + 14, 28, 30);
      ctx.fillStyle = '#4a3b28';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(crop.name, b.x + b.w / 2, b.y + 66);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#7a6a4d';
      ctx.fillText(`[${CROP_LIST.indexOf(crop) + 1}] ×${state.seeds[crop.id] || 0}`, b.x + b.w / 2, b.y + 84);
    } else if (tool === 'harvest') {
      ctx.font = '30px Georgia, serif';
      ctx.fillText('🧤', b.x + b.w / 2, b.y + 40);
      ctx.fillStyle = '#4a3b28';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('Harvest glove', b.x + b.w / 2, b.y + 66);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#7a6a4d';
      ctx.fillText('[E]', b.x + b.w / 2, b.y + 84);
    } else if (tool === 'shovel') {
      ctx.font = '30px Georgia, serif';
      ctx.fillText('🪏', b.x + b.w / 2, b.y + 40);
      ctx.fillStyle = '#4a3b28';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('Clear bed', b.x + b.w / 2, b.y + 66);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#7a6a4d';
      ctx.fillText('[R]', b.x + b.w / 2, b.y + 84);
    }
  });
  // End Day button.
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 26);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('[Space]', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a6a4d';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Tip: watered crops grow overnight — rain waters for free. Season favourites grow twice as fast.', x + 16, y + h - 8);
}

function drawParticles(ctx, state) {
  for (const p of state.fx.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    if (p.kind === 'drop') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.age * 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of state.fx.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, state, t) {
  if (!state.message || t > state.messageUntil) return;
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(state.message).width + 36;
  ctx.fillStyle = 'rgba(46,125,50,0.94)';
  roundRect(ctx, (W - w) / 2, 606, w, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, W / 2, 630);
}

function drawGoalBanner(ctx, state) {
  ctx.fillStyle = 'rgba(255,210,63,0.95)';
  roundRect(ctx, W / 2 - 260, 200, 520, 90, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4a3b28';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('🎉 Season goal reached!', W / 2, 240);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Bonus seeds added to your inventory.', W / 2, 270);
}

function drawStartOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(30,40,25,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, W / 2 - 330, 120, 660, 480, 18);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('🌻 Sunnypatch', W / 2, 190);
  ctx.fillStyle = '#6b5b3e';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Grow a pocket garden through four seasons.', W / 2, 228);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4a3b28';
  ctx.font = '17px Georgia, serif';
  const lines = [
    '🌱  Pick a seed (1–5), click a bed to plant it.',
    '💧  Take the watering can (Q) and water every day —',
    '     watered crops grow overnight, rain waters free.',
    '🧤  Harvest ripe crops with the glove (E), then sell them.',
    '📅  Each crop loves one season and sulks in another:',
    '     plant what the season rewards. Earn the season goal!',
    '🌙  End the day with Space. 28 days make a year —',
    '     how rich can your garden get?',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2 - 290, 276 + i * 30));
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, W / 2 - 110, 520, 220, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Start gardening', W / 2, 555);
}

function drawYearDoneOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(30,40,25,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, W / 2 - 300, 170, 600, 400, 18);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('🌻 Year Complete!', W / 2, 240);
  ctx.fillStyle = '#4a3b28';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`You earned ${state.totalEarned} coins in 28 days.`, W / 2, 290);
  const grade = state.totalEarned >= 400 ? 'Master Gardener 🏆' : state.totalEarned >= 250 ? 'Fine Gardener 🌟' : state.totalEarned >= 120 ? 'Keen Sprout 🌱' : 'First Seedling 🌿';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(grade, W / 2, 336);
  ctx.fillStyle = '#6b5b3e';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Press N to plant a brand-new year.', W / 2, 386);
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, W / 2 - 110, 430, 220, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Play again', W / 2, 465);
}

function drawCursor(ctx, state, t) {
  if (!state.started || state.yearDone) return;
  if (!state.mouse.inside) return;
  const { x, y } = state.mouse;
  if (state.tool === 'water') {
    drawWateringCan(ctx, x + 8, y - 6, state.pouring);
    if (state.pouring) {
      ctx.fillStyle = '#4db2ff';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(x + 34 + i * 4, y + 8 + ((t * 90 + i * 13) % 26), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (state.tool.startsWith('seed:')) {
    const crop = cropById(state.tool.slice(5));
    drawSeedPacket(ctx, crop, x - 12, y - 14, 24, 28);
  } else if (state.tool === 'harvest') {
    ctx.font = '28px Georgia, serif';
    ctx.fillText('🧤', x - 12, y + 8);
  } else {
    ctx.font = '28px Georgia, serif';
    ctx.fillText('🪏', x - 12, y + 8);
  }
}
