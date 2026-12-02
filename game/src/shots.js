// shots.js — deterministic demo gardens for the entry's screenshots.
// ?shot=start|play|harvest|season opens the game mid-life so a screenshot
// shows a real, rich garden instead of an empty first day.

import { CROP_LIST } from './crops.js';
import { newGarden } from './garden.js';
import { mulberry32 } from './seasons.js';
import { plotCenter } from './render.js';

function fillPlots(state, rand, plan) {
  // plan: 24 slots in reading order; a null slot stays an empty bed.
  state.plots = newGarden();
  plan.forEach((entry, i) => {
    if (!entry) return;
    const [cropId, progress, watered] = entry;
    state.plots[i] = { crop: cropId, progress, watered };
  });
  void rand;
}

function scatterPlan(rand, counts) {
  // counts: { cropId: [progress, ...] } — shuffle plot order deterministically.
  const order = Array.from({ length: 24 }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const plan = Array(24).fill(null);
  let k = 0;
  for (const [cropId, progresses] of Object.entries(counts)) {
    for (const progress of progresses) {
      plan[order[k]] = [cropId, progress, rand() < 0.6];
      k += 1;
    }
  }
  return plan;
}

export function applyShot(state, name) {
  const rand = mulberry32(name === 'play' ? 7 : name === 'harvest' ? 21 : name === 'season' ? 42 : 3);
  state.started = true;
  state.shot = name;
  if (name === 'start') {
    state.day = 1;
    state.weather = 'Sunny';
    state.coins = 30;
    state.totalEarned = 0;
    state.seasonEarned = 0;
    state.seeds = { sunberry: 3, mooncarrot: 2, starpepper: 1, cloudmelon: 1, goldpumpkin: 0 };
    state.harvest = {};
    fillPlots(state, rand, [
      ['sunberry', 0.15, true],
      ['sunberry', 0.4, true],
      ['mooncarrot', 0.2, false],
      ['starpepper', 0.1, true],
    ]);
    state.tool = 'water';
    const c = plotCenter(1);
    state.mouse = { x: c.x, y: c.y - 10, inside: true };
    state.hoverPlot = 1;
    state.message = 'Welcome to Sunnypatch — water your sprouts!';
    state.messageUntil = 99999;
  } else if (name === 'play') {
    state.day = 9;
    state.weather = 'Sunny';
    state.coins = 86;
    state.totalEarned = 74;
    state.seasonEarned = 52;
    state.seeds = { sunberry: 4, mooncarrot: 3, starpepper: 2, cloudmelon: 2, goldpumpkin: 1 };
    state.harvest = { sunberry: 2, mooncarrot: 1 };
    const plan = scatterPlan(rand, {
      sunberry: [1, 0.8, 0.45, 0.2],
      mooncarrot: [1, 0.7, 0.35],
      starpepper: [1, 0.6, 0.3],
      cloudmelon: [1, 0.55],
      goldpumpkin: [0.85, 0.4],
    });
    fillPlots(state, rand, plan);
    state.tool = 'water';
    const c = plotCenter(7);
    state.mouse = { x: c.x + 10, y: c.y - 30, inside: true };
    state.hoverPlot = 7;
    state.message = '4 crops ripe — harvest with the glove!';
    state.messageUntil = 99999;
  } else if (name === 'harvest') {
    state.day = 16;
    state.weather = 'Cloudy';
    state.coins = 154;
    state.totalEarned = 168;
    state.seasonEarned = 63;
    state.seeds = { sunberry: 2, mooncarrot: 2, starpepper: 1, cloudmelon: 1, goldpumpkin: 1 };
    state.harvest = { sunberry: 3, mooncarrot: 2, starpepper: 1, cloudmelon: 1 };
    const plan = scatterPlan(rand, {
      sunberry: [1, 1, 0.5],
      mooncarrot: [1, 0.75],
      starpepper: [1, 0.5],
      cloudmelon: [1],
      goldpumpkin: [1, 0.6],
    });
    fillPlots(state, rand, plan);
    state.tool = 'harvest';
    const c = plotCenter(10);
    state.mouse = { x: c.x, y: c.y - 20, inside: true };
    state.hoverPlot = 10;
    state.message = 'Basket full — press S or hit Sell all!';
    state.messageUntil = 99999;
  } else if (name === 'season') {
    state.day = 22;
    state.weather = 'Sunny';
    state.coins = 212;
    state.totalEarned = 243;
    state.seasonEarned = 121;
    state.seeds = { sunberry: 5, mooncarrot: 3, starpepper: 2, cloudmelon: 2, goldpumpkin: 2 };
    state.harvest = { sunberry: 1, goldpumpkin: 1 };
    const plan = scatterPlan(rand, {
      sunberry: [1, 0.9, 0.5],
      mooncarrot: [1, 0.8],
      starpepper: [1, 0.7, 0.4],
      cloudmelon: [0.9],
      goldpumpkin: [1, 1, 0.5],
    });
    fillPlots(state, rand, plan);
    state.tool = 'water';
    const c = plotCenter(13);
    state.mouse = { x: c.x + 10, y: c.y - 30, inside: true };
    state.hoverPlot = 13;
    state.goalBannerUntil = 0; // banner is a 4-second celebration, not a still
    state.message = 'Autumn goal smashed — bonus seeds earned!';
    state.messageUntil = 99999;
  }
}

export const SHOT_NAMES = ['start', 'play', 'harvest', 'season'];
