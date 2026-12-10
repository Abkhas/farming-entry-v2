// TIDEFARM COVE — plots: till, plant, water, grow, harvest.
// One job: the soil and what grows in it. No drawing, no input.
import { CROPS, PLOT } from './config.js';
import { isFloodedPlot } from './tides.js';

export function plotAt(state, row, col) {
  if (row < 0 || row >= PLOT.rows || col < 0 || col >= PLOT.cols) return null;
  return state.plots[row][col];
}

export function tileFromPoint(x, y) {
  const col = Math.floor((x - PLOT.x) / PLOT.tile);
  const row = Math.floor((y - PLOT.y) / PLOT.tile);
  if (row < 0 || row >= PLOT.rows || col < 0 || col >= PLOT.cols) return null;
  return { row, col };
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const def = CROPS[plot.crop];
  const frac = plot.growth / def.days;
  if (frac <= 0) return 0; // seed
  if (frac < 0.5) return 1; // sprout
  if (frac < 1) return 2; // growing
  return 3; // mature, ready to pick
}

export function isMature(plot) {
  return growthStage(plot) === 3;
}

export function tillPlot(state, row, col) {
  const p = plotAt(state, row, col);
  if (!p || p.tilled || p.crop) return { ok: false, why: 'already tilled' };
  if (isFloodedPlot(state.day, row)) return { ok: false, why: 'shore row is flooded today' };
  p.tilled = true;
  return { ok: true };
}

export function plantPlot(state, row, col) {
  const p = plotAt(state, row, col);
  if (!p || !p.tilled || p.crop) return { ok: false, why: 'needs tilled empty soil' };
  if (isFloodedPlot(state.day, row)) return { ok: false, why: 'shore row is flooded today' };
  const crop = state.selectedCrop;
  if ((state.seeds[crop] ?? 0) <= 0) return { ok: false, why: `no ${CROPS[crop].name} seeds left` };
  state.seeds[crop] -= 1;
  p.crop = crop;
  p.growth = 0;
  p.watered = false;
  return { ok: true, crop };
}

export function waterPlot(state, row, col) {
  const p = plotAt(state, row, col);
  if (!p || !p.crop) return { ok: false, why: 'nothing growing here' };
  if (isFloodedPlot(state.day, row)) return { ok: false, why: 'the tide waters this row' };
  if (p.watered) return { ok: false, why: 'already watered today' };
  p.watered = true;
  return { ok: true };
}

export function harvestPlot(state, row, col) {
  const p = plotAt(state, row, col);
  if (!p || !p.crop || !isMature(p)) return { ok: false, why: 'nothing ripe here' };
  const crop = p.crop;
  state.harvest[crop] = (state.harvest[crop] ?? 0) + 1;
  state.stats.cropsToday += 1;
  p.crop = null;
  p.growth = 0;
  p.watered = false;
  return { ok: true, crop };
}

// Overnight: watered crops grow one day; dry crops stall. Water resets.
export function advanceOvernight(state) {
  let grew = 0;
  for (const row of state.plots) {
    for (const p of row) {
      if (!p.crop) continue;
      if (p.watered && p.growth < CROPS[p.crop].days) {
        p.growth += 1;
        grew += 1;
      }
      p.watered = false;
    }
  }
  return grew;
}

export function countPlanted(state) {
  let n = 0;
  for (const row of state.plots) for (const p of row) if (p.crop) n += 1;
  return n;
}

export function countMature(state) {
  let n = 0;
  for (const row of state.plots) for (const p of row) if (p.crop && isMature(p)) n += 1;
  return n;
}
