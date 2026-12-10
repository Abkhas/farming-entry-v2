// TIDEFARM COVE — money: seeds, selling, the rowboat.
// One job: coins in and out. No drawing, no input.
import { BOAT_PRICE, CROPS, FISH, tideForDay } from './config.js';

export function cropSellPrice(state, cropId) {
  let price = CROPS[cropId].sell;
  if (tideForDay(state.day).label === 'Low Tide Market') price = Math.round(price * 1.25);
  return price;
}

export function fishSellPrice(state, fishId) {
  let price = FISH[fishId].sell;
  if (tideForDay(state.day).tide === 'spring') price *= 2;
  return price;
}

export function buySeed(state, cropId) {
  const def = CROPS[cropId];
  if (state.coins < def.seed) return { ok: false, why: 'not enough coins' };
  state.coins -= def.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return { ok: true };
}

export function sellCrop(state, cropId, n = 1) {
  const have = state.harvest[cropId] ?? 0;
  if (have < n) return { ok: false, why: 'nothing to sell' };
  const price = cropSellPrice(state, cropId) * n;
  state.harvest[cropId] -= n;
  state.coins += price;
  state.stats.earnedToday += price;
  return { ok: true, price };
}

export function sellFish(state, fishId, n = 1) {
  const have = state.fish[fishId] ?? 0;
  if (have < n) return { ok: false, why: 'nothing to sell' };
  const price = fishSellPrice(state, fishId) * n;
  state.fish[fishId] -= n;
  state.coins += price;
  state.stats.earnedToday += price;
  return { ok: true, price };
}

export function sellAll(state) {
  let total = 0;
  for (const id of Object.keys(state.harvest)) {
    while ((state.harvest[id] ?? 0) > 0) total += sellCrop(state, id).price;
  }
  for (const id of Object.keys(state.fish)) {
    while ((state.fish[id] ?? 0) > 0) total += sellFish(state, id).price;
  }
  return total;
}

export function buyBoat(state) {
  if (state.boat) return { ok: false, why: 'already bought' };
  if (state.coins < BOAT_PRICE) return { ok: false, why: `needs ${BOAT_PRICE} coins` };
  state.coins -= BOAT_PRICE;
  state.boat = true;
  return { ok: true };
}

export function inventoryCounts(state) {
  const seeds = Object.values(state.seeds).reduce((a, b) => a + b, 0);
  const harvest = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  const fish = Object.values(state.fish).reduce((a, b) => a + b, 0);
  return { seeds, harvest, fish };
}
