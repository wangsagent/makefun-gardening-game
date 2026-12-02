// seasons.js — the year, the calendar and the weather of Sunnypatch.
// A year is 28 days: four seasons of seven days each.

export const SEASONS = [
  { name: 'Spring', color: '#8fd694', dark: '#4c9a52', sky: '#bfe8c9' },
  { name: 'Summer', color: '#ffd166', dark: '#d9a441', sky: '#ffe9a8' },
  { name: 'Autumn', color: '#ff9f5a', dark: '#c96a2b', sky: '#ffd9b0' },
  { name: 'Winter', color: '#a8c8e8', dark: '#6b8fb5', sky: '#d7e6f5' },
];

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Season goals: coins to earn during that season for a bonus seed gift.
export function seasonGoal(seasonIndex) {
  return [60, 90, 120, 150][seasonIndex] || 120;
}

export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy'];

export function rollWeather(rand) {
  const r = rand();
  if (r < 0.55) return 'Sunny';
  if (r < 0.8) return 'Cloudy';
  return 'Rainy';
}

// Small deterministic RNG so screenshot setups always look the same.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
