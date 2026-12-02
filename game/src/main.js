// main.js — Sunnypatch bootstrap: game state, the day loop and the frame loop.

import { newGarden, endDay, sellHarvest } from './garden.js';
import { CROP_LIST } from './crops.js';
import { DAYS_PER_YEAR, DAYS_PER_SEASON, seasonOfDay, seasonGoal, rollWeather } from './seasons.js';
import { render, W, H } from './render.js';
import { attachInput } from './input.js';
import { newFx, updateFx, spawnSparkles } from './particles.js';
import { playDay, playCoin, playGoal, playError, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

export function newGameState() {
  return {
    day: 1,
    weather: 'Sunny',
    coins: 30,
    totalEarned: 0,
    seasonEarned: 0,
    seeds: { sunberry: 4, mooncarrot: 2, starpepper: 2, cloudmelon: 1, goldpumpkin: 0 },
    harvest: {},
    plots: newGarden(),
    tool: 'water',
    mouse: { x: W / 2, y: H / 2, inside: false },
    hoverPlot: -1,
    pouring: false,
    message: '',
    messageUntil: 0,
    started: false,
    yearDone: false,
    goalCelebrated: false,
    goalBannerUntil: 0,
    fx: newFx(),
    shot: null,
  };
}

function checkSeasonGoal(state, now) {
  const sIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON);
  if (state.goalCelebrated) return;
  if (state.seasonEarned >= seasonGoal(sIdx)) {
    state.goalCelebrated = true;
    state.goalBannerUntil = now + 4;
    for (const crop of CROP_LIST) {
      state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
    }
    playGoal();
    state.message = 'Season goal reached — bonus seeds for every crop!';
    state.messageUntil = now + 4;
  }
}

function makeActions(state) {
  return {
    say(msg) {
      state.message = msg;
      state.messageUntil = performance.now() / 1000 + 2.5;
    },
    endDay() {
      if (state.yearDone) return;
      const prevSeason = Math.floor((state.day - 1) / DAYS_PER_SEASON);
      endDay(state, state.weather);
      playDay();
      if (state.day > DAYS_PER_YEAR) {
        state.yearDone = true;
        playGoal();
        return;
      }
      state.weather = rollWeather(Math.random);
      if (Math.floor((state.day - 1) / DAYS_PER_SEASON) !== prevSeason) {
        state.seasonEarned = 0;
        state.goalCelebrated = false;
      }
      const season = seasonOfDay(state.day);
      this.say(state.weather === 'Rainy'
        ? `Day ${state.day} — rain waters every bed for free!`
        : `Day ${state.day} of ${season.name} — ${state.weather.toLowerCase()} skies.`);
    },
    sell() {
      const res = sellHarvest(state);
      if (res.ok) {
        playCoin();
        spawnSparkles(state.fx, 1080, 560);
        this.say(`Sold the harvest for ${res.gained} coins!`);
        checkSeasonGoal(state, performance.now() / 1000);
      } else {
        playError();
        this.say(res.why);
      }
    },
    toggleMute() {
      setMuted(!isMuted());
      this.say(isMuted() ? 'Sound off.' : 'Sound on.');
    },
    restart() {
      const fresh = newGameState();
      Object.assign(state, fresh, { fx: state.fx });
      state.fx.particles = [];
      state.fx.floats = [];
      state.started = true;
    },
  };
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = newGameState();
  const actions = makeActions(state);
  attachInput(canvas, state, actions);

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    try {
      applyShot(state, shot);
    } catch (e) {
      state.started = true;
    }
  }
  window.__sunnypatch = { state, actions };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    updateFx(state.fx, dt);
    canvas.style.cursor = state.started && !state.yearDone ? 'none' : 'default';
    render(ctx, state, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
