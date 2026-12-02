// crops.js — every crop Sunnypatch grows: its look, timing, price and seasons.
// All names, colours and numbers are original to this game.

export const CROPS = {
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    blurb: 'Quick and sunny, first to fruit.',
    seedPrice: 3,
    sellPrice: 8,
    growDays: 2,
    bestSeason: 'Summer',
    worstSeason: 'Winter',
    leaf: '#3f9e4d',
    stem: '#2e7d32',
    fruit: '#ff5a3c',
    fruitShape: 'berry',
  },
  mooncarrot: {
    id: 'mooncarrot',
    name: 'Mooncarrot',
    blurb: 'Grows slow underground, worth the wait.',
    seedPrice: 4,
    sellPrice: 12,
    growDays: 3,
    bestSeason: 'Autumn',
    worstSeason: 'Summer',
    leaf: '#57b368',
    stem: '#2e7d32',
    fruit: '#ff9f1c',
    fruitShape: 'carrot',
  },
  starpepper: {
    id: 'starpepper',
    name: 'Starpepper',
    blurb: 'A little heat, a lot of sparkle.',
    seedPrice: 6,
    sellPrice: 20,
    growDays: 4,
    bestSeason: 'Summer',
    worstSeason: 'Winter',
    leaf: '#2f8f46',
    stem: '#256b33',
    fruit: '#ffd23f',
    fruitShape: 'pepper',
  },
  cloudmelon: {
    id: 'cloudmelon',
    name: 'Cloudmelon',
    blurb: 'Big, round and sweet as a spring cloud.',
    seedPrice: 9,
    sellPrice: 30,
    growDays: 5,
    bestSeason: 'Spring',
    worstSeason: 'Autumn',
    leaf: '#4caf50',
    stem: '#2e7d32',
    fruit: '#7ed957',
    fruitShape: 'melon',
  },
  goldpumpkin: {
    id: 'goldpumpkin',
    name: 'Goldpumpkin',
    blurb: 'The slow king of the autumn patch.',
    seedPrice: 12,
    sellPrice: 46,
    growDays: 6,
    bestSeason: 'Autumn',
    worstSeason: 'Spring',
    leaf: '#388e3c',
    stem: '#1b5e20',
    fruit: '#ff8c1a',
    fruitShape: 'pumpkin',
  },
};

export const CROP_LIST = Object.values(CROPS);

export function cropById(id) {
  return CROPS[id] || null;
}

// How fast a crop grows on one watered day in a given season:
// double in its best season, half in its worst, normal otherwise.
export function seasonGrowthFactor(crop, seasonName) {
  if (crop.bestSeason === seasonName) return 2;
  if (crop.worstSeason === seasonName) return 0.5;
  return 1;
}
