// garden.js — the beds, the plots and what the player does to them.
// A plot holds one crop, a growth progress 0..1, and whether it was watered today.

import { cropById, seasonGrowthFactor } from './crops.js';
import { seasonOfDay } from './seasons.js';

export const BED_ROWS = 4;
export const BED_COLS = 6;
export const PLOT_COUNT = BED_ROWS * BED_COLS;

export function emptyPlot() {
  return { crop: null, progress: 0, watered: false };
}

export function newGarden() {
  return Array.from({ length: PLOT_COUNT }, () => emptyPlot());
}

// Growth stage shown on screen: 0 seed, 1 sprout, 2 growing, 3 mature.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.progress >= 1) return 3;
  if (plot.progress >= 0.66) return 2;
  if (plot.progress >= 0.33) return 1;
  return 0;
}

export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop) return { ok: false, why: 'That bed is already planted.' };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, why: 'No seeds of that kind left — buy more!' };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.watered = false;
  return { ok: true };
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return { ok: false, why: 'Nothing planted there to water.' };
  if (plot.watered) return { ok: false, why: 'Already watered today.' };
  plot.watered = true;
  return { ok: true };
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return { ok: false, why: 'Nothing to harvest here.' };
  if (plot.progress < 1) return { ok: false, why: 'Not ripe yet — give it another day or two.' };
  const crop = cropById(plot.crop);
  state.harvest[plot.crop] = (state.harvest[plot.crop] || 0) + 1;
  state.plots[plotIndex] = emptyPlot();
  return { ok: true, crop };
}

export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return { ok: false, why: 'That bed is already empty.' };
  state.plots[plotIndex] = emptyPlot();
  return { ok: true };
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false };
  if (state.coins < crop.seedPrice) return { ok: false, why: 'Not enough coins for that seed.' };
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return { ok: true };
}

export function sellHarvest(state) {
  let gained = 0;
  for (const [id, count] of Object.entries(state.harvest)) {
    const crop = cropById(id);
    if (crop && count > 0) gained += crop.sellPrice * count;
  }
  if (gained === 0) return { ok: false, why: 'Nothing harvested to sell yet.' };
  state.harvest = {};
  state.coins += gained;
  state.totalEarned += gained;
  state.seasonEarned += gained;
  return { ok: true, gained };
}

// One night passes: watered crops grow, rain waters everything for free.
export function endDay(state, weather) {
  const season = seasonOfDay(state.day);
  const raining = weather === 'Rainy';
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    const wet = plot.watered || raining;
    const factor = seasonGrowthFactor(crop, season.name);
    const rate = wet ? 1 : 0.25;
    plot.progress = Math.min(1, plot.progress + (rate * factor) / crop.growDays);
    plot.watered = false;
  }
  state.day += 1;
}

export function countRipe(state) {
  return state.plots.filter((p) => p.crop && p.progress >= 1).length;
}

export function countPlanted(state) {
  return state.plots.filter((p) => p.crop).length;
}
