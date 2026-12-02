// input.js — mouse and keyboard for Sunnypatch.
// Clicks hit-test the plots, the toolbar, the seed shop, Sell and End Day.

import { CROP_LIST } from './crops.js';
import { plotAtPoint, plotCenter, toolButtonRect, TOOL_ORDER, END_DAY_BTN, SELL_BTN, seedBuyRect } from './render.js';
import { plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, sellHarvest } from './garden.js';
import { spawnWater, spawnLeaves, spawnSparkles, spawnFloat } from './particles.js';
import { playPlant, playWater, playHarvest, playCoin, playError, ensureAudio, startMusic } from './audio.js';

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function attachInput(canvas, state, actions) {
  const pos = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    state.hoverPlot = plotAtPoint(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
    state.hoverPlot = -1;
  });

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    startMusic();
    if (!state.started) {
      state.started = true;
      return;
    }
    if (state.yearDone) return;
    const p = pos(e);
    state.pouring = state.tool === 'water';
    handleClick(state, actions, p.x, p.y);
  });
  canvas.addEventListener('mouseup', () => {
    state.pouring = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    ensureAudio();
    startMusic();
    if (!state.started) {
      if (e.key === 'Enter' || e.key === ' ') state.started = true;
      return;
    }
    if (state.yearDone) {
      if (e.key === 'n' || e.key === 'N' || e.key === 'Enter') actions.restart();
      return;
    }
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '5') {
      state.tool = `seed:${CROP_LIST[Number(k) - 1].id}`;
    } else if (k === 'q') state.tool = 'water';
    else if (k === 'e') state.tool = 'harvest';
    else if (k === 'r') state.tool = 'shovel';
    else if (k === ' ') {
      e.preventDefault();
      actions.endDay();
    } else if (k === 's') {
      actions.sell();
    } else if (k === 'm') {
      actions.toggleMute();
    }
  });
}

function handleClick(state, actions, x, y) {
  // Toolbar tools.
  for (let i = 0; i < TOOL_ORDER.length; i++) {
    if (inRect(x, y, toolButtonRect(i))) {
      state.tool = TOOL_ORDER[i];
      return;
    }
  }
  // Seed shop buy buttons.
  for (let i = 0; i < CROP_LIST.length; i++) {
    if (inRect(x, y, seedBuyRect(i))) {
      const res = buySeed(state, CROP_LIST[i].id);
      if (res.ok) {
        playCoin();
        actions.say(`Bought a ${CROP_LIST[i].name} seed.`);
      } else {
        playError();
        actions.say(res.why || 'Cannot buy that seed.');
      }
      return;
    }
  }
  // Sell button.
  if (inRect(x, y, SELL_BTN)) {
    actions.sell();
    return;
  }
  // End Day button.
  if (inRect(x, y, END_DAY_BTN)) {
    actions.endDay();
    return;
  }
  // Garden plots.
  const idx = plotAtPoint(x, y);
  if (idx < 0) return;
  const center = plotCenter(idx);
  if (state.tool === 'water') {
    const res = waterPlot(state, idx);
    if (res.ok) {
      playWater();
      spawnWater(state.fx, center.x, center.y - 10);
      state.pouring = true;
      setTimeout(() => { state.pouring = false; }, 350);
    } else {
      playError();
      actions.say(res.why);
    }
  } else if (state.tool.startsWith('seed:')) {
    const cropId = state.tool.slice(5);
    const res = plantSeed(state, idx, cropId);
    if (res.ok) {
      playPlant();
      spawnLeaves(state.fx, center.x, center.y, '#57b368');
      actions.say(`Planted! Water it every day.`);
    } else {
      playError();
      actions.say(res.why);
    }
  } else if (state.tool === 'harvest') {
    const res = harvestPlot(state, idx);
    if (res.ok) {
      playHarvest();
      spawnSparkles(state.fx, center.x, center.y - 20);
      spawnFloat(state.fx, center.x, center.y - 40, `+1 ${res.crop.name}`, '#2e7d32');
      actions.say(`Harvested a ${res.crop.name} — sell it in the basket!`);
    } else {
      playError();
      actions.say(res.why);
    }
  } else if (state.tool === 'shovel') {
    const res = clearPlot(state, idx);
    if (res.ok) {
      playPlant();
      spawnLeaves(state.fx, center.x, center.y, '#8a5a3b');
      actions.say('Bed cleared.');
    } else {
      playError();
      actions.say(res.why);
    }
  }
}
