// TIDEFARM COVE — fishing: cast, wait for the dip, reel in time.
// One job: the fishing mini-game. No drawing, no input.
import { FISH } from './config.js';
import { fishingLuck } from './tides.js';

// A fishing attempt. waitMs: how long until the bobber dips (luck stretches the
// window, not the wait). windowMs: how long the player has to reel in.
export function startCast(state, deep) {
  const luck = fishingLuck(state.day);
  const waitMs = 900 + Math.random() * 2200;
  return {
    active: true,
    deep,
    castAt: performance.now(),
    dipAt: performance.now() + waitMs,
    windowMs: 750 * luck,
    phase: 'waiting', // waiting -> dip -> caught | missed | gone
    caught: null,
  };
}

export function pickFish(deep) {
  const pool = Object.entries(FISH).filter(([, f]) => deep || !f.deep);
  const total = pool.reduce((sum, [, f]) => sum + f.weight, 0);
  let roll = Math.random() * total;
  for (const [id, f] of pool) {
    roll -= f.weight;
    if (roll <= 0) return id;
  }
  return pool[0][0];
}

// Advance the attempt to `now`; returns 'dip' the moment the bobber dips,
// 'gone' if the window closed unreeled, otherwise null.
export function tickCast(attempt, now) {
  if (!attempt.active) return null;
  if (attempt.phase === 'waiting' && now >= attempt.dipAt) {
    attempt.phase = 'dip';
    return 'dip';
  }
  if (attempt.phase === 'dip' && now > attempt.dipAt + attempt.windowMs) {
    attempt.active = false;
    attempt.phase = 'gone';
    return 'gone';
  }
  return null;
}

export function reelIn(state, attempt, now) {
  if (!attempt.active) return { ok: false, why: 'no line in the water' };
  if (attempt.phase !== 'dip') {
    attempt.active = false;
    attempt.phase = 'gone';
    return { ok: false, why: 'too early — the fish spooked' };
  }
  const id = pickFish(attempt.deep);
  state.fish[id] = (state.fish[id] ?? 0) + 1;
  state.stats.fishToday += 1;
  attempt.active = false;
  attempt.phase = 'caught';
  attempt.caught = id;
  return { ok: true, fish: id };
}
