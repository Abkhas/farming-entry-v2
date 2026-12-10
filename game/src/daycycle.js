// TIDEFARM COVE — the day loop: timer, energy, sleep and the morning summary.
// One job: time passing. No drawing, no input.
import { DAY_SECONDS, MAX_ENERGY } from './config.js';
import { advanceOvernight } from './crops.js';
import { storeSaved } from './save.js';

export function spendEnergy(state, cost) {
  if (state.energy < cost) return false;
  state.energy -= cost;
  state.stats.energyToday += cost;
  return true;
}

export function dayProgress(state) {
  return Math.min(1, state.dayTime / DAY_SECONDS);
}

export function dayLeftSeconds(state) {
  return Math.max(0, Math.ceil(DAY_SECONDS - state.dayTime));
}

// Called each frame with dt seconds; returns true when the day runs out.
export function tickDay(state, dt) {
  state.dayTime += dt;
  return state.dayTime >= DAY_SECONDS;
}

// Sleep: crops grow overnight, the day rolls over, energy refills, and the
// morning summary is stored for the summary screen.
export function sleep(state) {
  const grew = advanceOvernight(state);
  const summary = {
    day: state.day,
    earned: state.stats.earnedToday,
    crops: state.stats.cropsToday,
    fish: state.stats.fishToday,
    energy: state.stats.energyToday,
    grew,
    coins: state.coins,
  };
  state.day += 1;
  state.dayTime = 0;
  state.energy = MAX_ENERGY;
  state.stats = { earnedToday: 0, cropsToday: 0, fishToday: 0, energyToday: 0 };
  state.lastSummary = summary;
  storeSaved(state);
  return summary;
}
