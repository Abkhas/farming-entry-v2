// TIDEFARM COVE — game state: new farm, the built-in Day 6 save, save/load.
// One job: what a farm looks like. No drawing, no input, no rules.
import { BOAT_PRICE, CROP_ORDER, PLOT } from './config.js';

export function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, watered: false };
}

export function newFarmState() {
  const plots = [];
  for (let r = 0; r < PLOT.rows; r++) {
    const row = [];
    for (let c = 0; c < PLOT.cols; c++) row.push(emptyPlot());
    plots.push(row);
  }
  return {
    day: 1,
    coins: 100,
    energy: 100,
    dayTime: 0, // seconds into the current day
    boat: false,
    plots,
    seeds: { bean: 4, kelp: 0, melon: 0, pepper: 0 },
    harvest: {},
    fish: {},
    selectedCrop: 'bean',
    stats: { earnedToday: 0, cropsToday: 0, fishToday: 0, energyToday: 0 },
    lastSummary: null,
  };
}

// The farm the title screen offers as Continue: Day 6, Spring Tide Festival,
// the rowboat already bought, four crops at mixed stages, a market-ready catch.
// One consistent save state for every screenshot.
export function daySixSave() {
  const s = newFarmState();
  s.day = 6;
  s.coins = 620;
  s.energy = 78;
  s.boat = true;
  s.seeds = { bean: 6, kelp: 4, melon: 2, pepper: 3 };
  s.harvest = { bean: 9, kelp: 2 };
  s.fish = { glimmerfin: 3, mudskipper: 1 };
  s.selectedCrop = 'kelp';
  const plant = (r, c, crop, growth, watered) => {
    const p = s.plots[r][c];
    p.tilled = true;
    p.crop = crop;
    p.growth = growth;
    p.watered = watered;
  };
  // Row 0: Dune Bean — half mature, half sprouting.
  for (let c = 0; c < 4; c++) plant(0, c, 'bean', 2, true);
  for (let c = 4; c < 8; c++) plant(0, c, 'bean', 0, true);
  // Row 1: Kelpfrond mid-growth across the row.
  for (let c = 0; c < 8; c++) plant(1, c, 'kelp', c % 2 === 0 ? 2 : 1, true);
  // Row 2: Saltmelon young plants, one dry tile to show the water state.
  for (let c = 0; c < 8; c++) plant(2, c, 'melon', 1, c !== 5);
  // Row 3: Cove Pepper climbing, one mature plant ready to pick.
  for (let c = 0; c < 7; c++) plant(3, c, 'pepper', 3, true);
  plant(3, 7, 'pepper', 5, true);
  return s;
}

const SAVE_KEY = 'tidefarm-cove-save-v1';

export function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.day !== 'number' || !Array.isArray(s.plots)) return null;
    return s;
  } catch {
    return null;
  }
}

export function storeSaved(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the session keeps playing, nothing breaks.
  }
}

export function boatPrice() {
  return BOAT_PRICE;
}

export function cropNames() {
  return CROP_ORDER;
}
