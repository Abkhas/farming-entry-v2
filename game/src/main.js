// TIDEFARM COVE — main: the loop, screens, movement, tool use, fishing.
// One job: wire the modules into a playable game. No drawing, no rules.
import { BOAT, CANVAS_H, CANVAS_W, CROP_ORDER, DAY_SECONDS, ENERGY_COST, FARMHOUSE, JETTY_SPOT, MARKET, PLOT, SEA, TOOLS } from './config.js';
import { daySixSave, loadSaved, newFarmState } from './save.js';
import { harvestPlot, isMature, plantPlot, tileFromPoint, tillPlot, waterPlot } from './crops.js';
import { reelIn, startCast, tickCast } from './fishing.js';
import { buyBoat, buySeed, sellCrop, sellFish } from './economy.js';
import { dayLeftSeconds, sleep, spendEnergy, tickDay } from './daycycle.js';
import { createInput } from './input.js';
import { draw, pointInButton } from './render.js';
import { CROPS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const view = {
  screen: 'title', // title | play | shop | summary
  tool: 'hoe',
  shopTab: 'seeds',
  player: { x: 320, y: 300, dir: 'down' },
  swing: -1,
  swingT: 0,
  cast: null,
  bobber: null,
  toast: null,
  buttons: [],
};

let state = newFarmState();
const input = createInput(canvas);

function toast(text, ms = 2200) {
  view.toast = { text, until: performance.now() + ms };
}

function nearFarmhouse() {
  const dx = view.player.x - (FARMHOUSE.x + FARMHOUSE.w / 2);
  const dy = view.player.y - (FARMHOUSE.y + FARMHOUSE.h);
  return Math.hypot(dx, dy) < 150;
}

function walkable(x, y) {
  if (x < 36 || x > CANVAS_W - 36 || y < 76 || y > CANVAS_H - 24) return false;
  // The sea blocks walking, except the jetty planks.
  if (x > SEA.x && y > SEA.y && y < SEA.y + SEA.h) {
    const onJetty = x >= 796 && x <= 1084 && y >= 414 && y <= 450;
    if (!onJetty) return false;
  }
  // Buildings block.
  if (x > FARMHOUSE.x - 6 && x < FARMHOUSE.x + FARMHOUSE.w + 6 && y > FARMHOUSE.y - 6 && y < FARMHOUSE.y + FARMHOUSE.h + 6) return false;
  if (x > MARKET.x - 6 && x < MARKET.x + MARKET.w + 6 && y > MARKET.y - 6 && y < MARKET.y + MARKET.h + 6) return false;
  return true;
}

function movePlayer(dt) {
  const speed = 230;
  let dx = 0;
  let dy = 0;
  if (input.down('arrowup') || input.down('w')) dy -= 1;
  if (input.down('arrowdown') || input.down('s')) dy += 1;
  if (input.down('arrowleft') || input.down('a')) dx -= 1;
  if (input.down('arrowright') || input.down('d')) dx += 1;
  if (dx === 0 && dy === 0) return;
  if (Math.abs(dx) > Math.abs(dy)) view.player.dir = dx > 0 ? 'right' : 'left';
  else view.player.dir = dy > 0 ? 'down' : 'up';
  const nx = view.player.x + dx * speed * dt;
  const ny = view.player.y + dy * speed * dt;
  if (walkable(nx, view.player.y)) view.player.x = nx;
  if (walkable(view.player.x, ny)) view.player.y = ny;
}

function tileInFront() {
  const { x, y, dir } = view.player;
  const step = PLOT.tile * 0.6;
  const fx = dir === 'left' ? x - step : dir === 'right' ? x + step : x;
  const fy = dir === 'up' ? y - step : dir === 'down' ? y + step : y;
  return tileFromPoint(fx, fy) ?? tileFromPoint(x, y);
}

function startSwing() {
  view.swing = 0;
  view.swingT = 0;
}

function useToolOn(tile) {
  const tool = view.tool;
  if (tool === 'rod') {
    tryCast();
    return;
  }
  if (!tile) {
    toast('Aim at the farm plots');
    return;
  }
  const cost = ENERGY_COST[tool];
  if (!spendEnergy(state, cost)) {
    toast('Too tired — sleep at the farmhouse (N)');
    return;
  }
  let res;
  if (tool === 'hoe') res = tillPlot(state, tile.row, tile.col);
  else if (tool === 'plant') res = plantPlot(state, tile.row, tile.col);
  else if (tool === 'water') res = waterPlot(state, tile.row, tile.col);
  else res = harvestPlot(state, tile.row, tile.col);
  if (res.ok) {
    startSwing();
    if (tool === 'harvest') toast(`Picked ${CROPS[res.crop].name} (+1)`);
    else if (tool === 'plant') toast(`Planted ${CROPS[res.crop].name}`);
  } else {
    state.energy += cost; // refund a failed action
    state.stats.energyToday -= cost;
    toast(res.why);
  }
}

function tryCast() {
  if (view.cast && view.cast.active) return;
  const d = Math.hypot(view.player.x - JETTY_SPOT.x, view.player.y - JETTY_SPOT.y);
  if (d > 130) {
    toast('Fish from the end of the jetty');
    return;
  }
  if (!spendEnergy(state, ENERGY_COST.cast)) {
    toast('Too tired — sleep at the farmhouse (N)');
    return;
  }
  const deep = state.boat;
  if (state.coins >= 2) state.coins -= 2; // bait
  view.cast = startCast(state, deep);
  view.bobber = deep ? { x: 1200, y: 320 } : { x: 1130, y: 480 };
  if (deep) toast('Rowed out to deep water…');
}

function reelNow() {
  if (!view.cast || !view.cast.active) return;
  const res = reelIn(state, view.cast, performance.now());
  if (res.ok) {
    const from = view.cast.deep ? 'deep water' : 'the jetty';
    toast(`Caught a fish from ${from}!`);
    view.cast = null;
    view.bobber = null;
  } else {
    toast(res.why);
    view.cast = null;
    view.bobber = null;
  }
}

function handleShopClick(id) {
  if (id.startsWith('tab-')) {
    view.shopTab = id.slice(4);
    return;
  }
  if (id.startsWith('buy-') && id !== 'buy-boat' && id !== 'buy-pump') {
    const crop = id.slice(4);
    const res = buySeed(state, crop);
    toast(res.ok ? `Bought ${CROPS[crop].name} seed` : res.why);
    return;
  }
  if (id === 'buy-boat') {
    const res = buyBoat(state);
    toast(res.ok ? 'Rowboat bought! Deep-water fishing is open.' : res.why);
    return;
  }
  if (id === 'buy-pump') {
    toast('The Salt Pump arrives with the next tide…');
    return;
  }
  if (id.startsWith('sell-crop-')) {
    const crop = id.slice(10);
    const res = sellCrop(state, crop, state.harvest[crop] ?? 0);
    toast(res.ok ? `Sold harvest for ${res.price}c` : res.why);
    return;
  }
  if (id.startsWith('sell-fish-')) {
    const fish = id.slice(10);
    const res = sellFish(state, fish, state.fish[fish] ?? 0);
    toast(res.ok ? `Sold fish for ${res.price}c` : res.why);
  }
}

function handleTitleClick(id) {
  if (id === 'continue') {
    state = loadSaved() ?? daySixSave();
    view.screen = 'play';
    view.player = { x: 320, y: 300, dir: 'down' };
    toast(`Day ${state.day} — ${state.day === 6 ? 'Spring Tide Festival!' : 'welcome back'}`);
  } else if (id === 'new') {
    state = newFarmState();
    view.screen = 'play';
    view.player = { x: 320, y: 300, dir: 'down' };
    toast('Day 1 — till a plot with the Hoe (1), then plant (2)');
  }
}

function handleKeys() {
  // Tool selection.
  for (const t of TOOLS) {
    if (input.wasPressed(t.key)) view.tool = t.id;
  }
  if (input.wasPressed('[') || input.wasPressed(']')) {
    const i = CROP_ORDER.indexOf(state.selectedCrop);
    const next = input.wasPressed(']') ? (i + 1) % CROP_ORDER.length : (i - 1 + CROP_ORDER.length) % CROP_ORDER.length;
    state.selectedCrop = CROP_ORDER[next];
    toast(`Seeds: ${CROPS[state.selectedCrop].name}`);
  }
  if (view.screen === 'play') {
    if (input.wasPressed('b')) {
      view.screen = 'shop';
      view.shopTab = 'seeds';
    } else if (input.wasPressed('n')) {
      const summary = sleep(state);
      view.screen = 'summary';
      view.cast = null;
      view.bobber = null;
    } else if (input.wasPressed('space') || input.wasPressed('e')) {
      if (view.cast && view.cast.active) reelNow();
      else useToolOn(tileInFront());
    }
  } else if (view.screen === 'shop') {
    if (input.wasPressed('b') || input.wasPressed('escape')) view.screen = 'play';
  } else if (view.screen === 'summary') {
    if (input.wasPressed('enter') || input.wasPressed('space')) view.screen = 'play';
  } else if (view.screen === 'title') {
    if (input.wasPressed('enter')) handleTitleClick('continue');
  }
}

function handleClicks() {
  const click = input.consumeClick();
  if (!click) return;
  if (view.screen === 'title') {
    const id = pointInButton(view, click.x, click.y);
    if (id) handleTitleClick(id);
    return;
  }
  if (view.screen === 'shop') {
    const id = pointInButton(view, click.x, click.y);
    if (id) handleShopClick(id);
    return;
  }
  if (view.screen !== 'play') return;
  if (view.cast && view.cast.active) {
    reelNow();
    return;
  }
  // Clicking the jetty area with the rod casts; otherwise use the tool on the tile.
  const tile = tileFromPoint(click.x, click.y);
  if (tile) useToolOn(tile);
  else if (view.tool === 'rod') tryCast();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  handleClicks();
  if (view.screen === 'play') {
    movePlayer(dt);
    if (tickDay(state, dt)) {
      sleep(state);
      view.screen = 'summary';
      view.cast = null;
      view.bobber = null;
    }
    if (view.cast) {
      const ev = tickCast(view.cast, now);
      if (ev === 'gone') {
        toast('It got away…');
        view.cast = null;
        view.bobber = null;
      }
    }
    if (view.swing >= 0) {
      view.swingT += dt;
      view.swing = view.swingT / 0.28;
      if (view.swing >= 1) view.swing = -1;
    }
  }
  draw(ctx, state, view, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A small read-only snapshot for automation and debugging.
window.__tidefarm = {
  get state() {
    return {
      screen: view.screen,
      day: state.day,
      coins: state.coins,
      energy: state.energy,
      dayLeft: dayLeftSeconds(state),
      cast: view.cast ? view.cast.phase : null,
      fish: { ...state.fish },
    };
  },
};

requestAnimationFrame(frame);
