// TIDEFARM COVE — tide calendar: what the sea is doing on a given day.
// One job: tide state and its gameplay effects. No drawing, no input.
import { SHORE_ROW, tideForDay } from './config.js';

export function tideToday(day) {
  return tideForDay(day);
}

// The shore row floods on plain High Tide days (not on Spring Tide festival day).
export function shoreFlooded(day) {
  return tideForDay(day).tide === 'high';
}

export function isFloodedPlot(day, row) {
  return row === SHORE_ROW && shoreFlooded(day);
}

// Fishing luck: High Tide doubles the catch window; Spring Tide doubles it too.
export function fishingLuck(day) {
  const t = tideForDay(day).tide;
  return t === 'low' ? 1 : 2;
}

export function tideColor(tide) {
  if (tide === 'spring') return '#e8a13c';
  if (tide === 'high') return '#3fae8c';
  return '#7fb8c9';
}

// The next three days after `day`, for the calendar strip.
export function nextTides(day) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(tideForDay(day + i));
  return out;
}
