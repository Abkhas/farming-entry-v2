// TIDEFARM COVE — rendering: everything the player sees, drawn on canvas.
// One job: draw the world, HUD, calendar, hotbar and overlays. No rules, no input.
import {
  BOAT, BOAT_PRICE, CANVAS_H, CANVAS_W, CROPS, CROP_ORDER, DEEP_SPOT, FARMHOUSE,
  FISH, JETTY, JETTY_SPOT, MARKET, PLOT, SEA, TOOLS,
} from './config.js';
import { growthStage, isMature, tileFromPoint } from './crops.js';
import { cropSellPrice, fishSellPrice, inventoryCounts } from './economy.js';
import { dayLeftSeconds, dayProgress } from './daycycle.js';
import { nextTides, shoreFlooded, tideColor, tideToday } from './tides.js';

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = true) {
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function drawWorld(ctx, state, time) {
  // Grass.
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#8cc463');
  g.addColorStop(1, '#6da84e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Dirt paths.
  ctx.fillStyle = '#d9b380';
  ctx.fillRect(PLOT.x - 16, PLOT.y + PLOT.rows * PLOT.tile + 8, 560, 18);
  ctx.fillRect(576, PLOT.y - 8, 18, 300);
  // Beach.
  ctx.fillStyle = '#ecd29a';
  ctx.fillRect(SEA.x - 20, SEA.y, 20, SEA.h);
  // Sea with slow waves.
  const sea = ctx.createLinearGradient(SEA.x, 0, CANVAS_W, 0);
  sea.addColorStop(0, '#3aa7a3');
  sea.addColorStop(1, '#1f7f8e');
  ctx.fillStyle = sea;
  ctx.fillRect(SEA.x, SEA.y, SEA.w, SEA.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = SEA.y + 40 + i * 84;
    ctx.beginPath();
    for (let x = SEA.x + 10; x <= CANVAS_W - 10; x += 24) {
      const yy = y + Math.sin(x / 46 + time * 1.4 + i * 1.7) * 5;
      if (x === SEA.x + 10) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Jetty planks.
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(JETTY.x, JETTY.y, JETTY.w, JETTY.h);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  for (let x = JETTY.x + 20; x < JETTY.x + JETTY.w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, JETTY.y);
    ctx.lineTo(x, JETTY.y + JETTY.h);
    ctx.stroke();
  }
  // Rowboat (only once bought): side view, hull + mast + sail.
  if (state.boat) {
    ctx.fillStyle = '#a0662f';
    rr(ctx, BOAT.x, BOAT.y + 14, BOAT.w, 24, 10);
    ctx.fill();
    ctx.fillStyle = '#7c4a20';
    rr(ctx, BOAT.x + 8, BOAT.y + 18, BOAT.w - 16, 12, 6);
    ctx.fill();
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(BOAT.x + BOAT.w / 2, BOAT.y + 14);
    ctx.lineTo(BOAT.x + BOAT.w / 2, BOAT.y - 22);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(BOAT.x + BOAT.w / 2, BOAT.y - 22);
    ctx.lineTo(BOAT.x + BOAT.w / 2 + 30, BOAT.y + 8);
    ctx.lineTo(BOAT.x + BOAT.w / 2, BOAT.y + 8);
    ctx.closePath();
    ctx.fill();
  }
  drawFarmhouse(ctx, time);
  drawMarket(ctx);
}

function drawFarmhouse(ctx, time) {
  const { x, y, w, h } = FARMHOUSE;
  ctx.fillStyle = '#f2e3c6';
  ctx.fillRect(x, y + 36, w, h - 36);
  ctx.fillStyle = '#c65b3c';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 40);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w + 8, y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c4a20';
  ctx.fillRect(x + w / 2 - 14, y + h - 44, 28, 44);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 14, y + 52, 26, 24);
  ctx.fillRect(x + w - 40, y + 52, 26, 24);
  // Chimney smoke.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const puff = (time * 0.5) % 1;
  ctx.beginPath();
  ctx.arc(x + w - 26 + puff * 10, y - 8 - puff * 26, 5 + puff * 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawMarket(ctx) {
  const { x, y, w, h } = MARKET;
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(x, y + 30, w, h - 30);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8f83' : '#fff3d6';
    ctx.fillRect(x + (i * w) / 6, y, w / 6, 30);
  }
  ctx.fillStyle = '#fff3d6';
  rr(ctx, x + 18, y + 48, w - 36, 26, 6);
  ctx.fill();
  text(ctx, 'MARKET', x + w / 2, y + 67, 15, '#5b3a1e', 'center');
  // Crates with produce.
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(x + 12, y + h - 34, 30, 26);
  ctx.fillRect(x + 48, y + h - 34, 30, 26);
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.arc(x + 27, y + h - 36, 7, 0, Math.PI * 2);
  ctx.arc(x + 63, y + h - 36, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3fae8c';
  ctx.beginPath();
  ctx.arc(x + 96, y + h - 36, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlots(ctx, state, time) {
  const flooded = shoreFlooded(state.day);
  for (let r = 0; r < PLOT.rows; r++) {
    for (let c = 0; c < PLOT.cols; c++) {
      const p = state.plots[r][c];
      const x = PLOT.x + c * PLOT.tile;
      const y = PLOT.y + r * PLOT.tile;
      const t = PLOT.tile - 4;
      if (!p.tilled) {
        ctx.fillStyle = '#79b356';
        rr(ctx, x, y, t, t, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = p.watered ? '#6b4423' : '#9a6a3c';
      rr(ctx, x, y, t, t, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(x + 6, y + t / 3);
      ctx.lineTo(x + t - 6, y + t / 3);
      ctx.moveTo(x + 6, y + (2 * t) / 3);
      ctx.lineTo(x + t - 6, y + (2 * t) / 3);
      ctx.stroke();
      if (!p.watered && p.crop) {
        ctx.strokeStyle = 'rgba(60,30,10,0.5)';
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 10);
        ctx.lineTo(x + 20, y + 18);
        ctx.moveTo(x + t - 12, y + 14);
        ctx.lineTo(x + t - 20, y + 22);
        ctx.stroke();
      }
      if (p.crop) drawCrop(ctx, p, x + t / 2, y + t / 2, time, r, c);
      if (flooded && r === 3) {
        ctx.fillStyle = 'rgba(63,174,208,0.45)';
        rr(ctx, x, y, t, t, 5);
        ctx.fill();
        text(ctx, '~', x + t / 2, y + 18, 16, '#e8fbff', 'center');
      }
    }
  }
}

function drawCrop(ctx, plot, cx, cy, time, r, c) {
  const def = CROPS[plot.crop];
  const stage = growthStage(plot);
  const sway = Math.sin(time * 1.6 + r * 2 + c) * 1.5;
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-8, 4], [6, -2], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const h = stage === 1 ? 12 : stage === 2 ? 22 : 30;
  const col = def.colors[Math.min(stage - 1, 2)];
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  if (stage === 1) {
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy + 2, 6, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 5, cy + 2, 6, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 12);
    ctx.quadraticCurveTo(cx + dx + sway, cy - h / 2, cx + dx + sway * 1.6, cy - h + 6);
    ctx.stroke();
  }
  ctx.fillStyle = col;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx + sway, cy - h + 4, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // Ripe fruit + ready ring.
    ctx.fillStyle = '#ffd94a';
    for (const dx of [-9, 3, 9]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(255,217,74,${0.5 + 0.4 * Math.sin(time * 3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, view, time) {
  const { x, y } = view.player;
  const swing = view.swing; // 0..1 while swinging, else -1
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#2f8f83';
  rr(ctx, x - 9, y - 8, 18, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#7c4a20';
  ctx.fillRect(x - 8, y + 10, 7, 12);
  ctx.fillRect(x + 1, y + 10, 7, 12);
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 19, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a13c';
  ctx.fillRect(x - 6, y - 27, 12, 8);
  // Tool swing arc.
  if (swing >= 0) {
    const a = -0.4 + swing * 2.4;
    const tx = x + Math.cos(a) * 26;
    const ty = y - 4 + Math.sin(a) * 20;
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 2);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = '#c9d1d9';
    ctx.beginPath();
    ctx.arc(tx, ty, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Held tool at rest, so the farmer always reads as carrying one.
    const held = { hoe: '#c9d1d9', plant: '#7ec850', water: '#3fae8c', harvest: '#c98f4e', rod: '#8b5e3c' }[view.tool] ?? '#c9d1d9';
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 2);
    ctx.lineTo(x + 17, y - 16);
    ctx.stroke();
    ctx.fillStyle = held;
    ctx.beginPath();
    ctx.arc(x + 17, y - 16, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFishing(ctx, state, view, time) {
  const cast = view.cast;
  if (!cast || !cast.active) return;
  const bob = view.bobber;
  if (!bob) return;
  // Line from the fisher to the bobber.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(view.player.x + 10, view.player.y - 8);
  ctx.lineTo(bob.x, bob.y);
  ctx.stroke();
  const dip = cast.phase === 'dip';
  ctx.fillStyle = dip ? '#ff5a3c' : '#fff3d6';
  ctx.beginPath();
  ctx.arc(bob.x, bob.y + Math.sin(time * 2.4) * 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(bob.x - 6, bob.y - 8 + Math.sin(time * 2.4) * 2, 12, 4);
  if (dip) text(ctx, 'REEL IN!  (Space)', bob.x, bob.y - 22, 18, '#ff5a3c', 'center');
  else text(ctx, 'Waiting for a bite…', bob.x, bob.y - 22, 15, '#ffffff', 'center');
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  const tide = tideToday(state.day);
  text(ctx, `Day ${state.day}`, 20, 30, 24, '#ffe9a8');
  text(ctx, tide.label, 20, 54, 15, tideColor(tide.tide));
  if (tide.event) text(ctx, tide.event, 210, 54, 15, '#ffd94a');
  // Coins.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(430, 26, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${state.coins}c`, 448, 32, 22, '#ffe9a8');
  const inv = inventoryCounts(state);
  text(ctx, `Seeds ${inv.seeds} · Harvest ${inv.harvest} · Fish ${inv.fish}`, 448, 54, 14, '#d9c9a8');
  // Energy bar.
  text(ctx, 'Energy', 700, 30, 16, '#ffe9a8');
  ctx.fillStyle = '#2b1a0c';
  rr(ctx, 770, 16, 180, 18, 9);
  ctx.fill();
  ctx.fillStyle = state.energy > 25 ? '#7ec850' : '#d94f3d';
  rr(ctx, 770, 16, Math.max(8, 180 * (state.energy / 100)), 18, 9);
  ctx.fill();
  text(ctx, `${state.energy}`, 960, 31, 15, '#ffe9a8');
  // Day time left.
  text(ctx, `Day ends in ${dayLeftSeconds(state)}s`, 1020, 30, 16, '#ffe9a8');
  ctx.fillStyle = '#2b1a0c';
  rr(ctx, 1020, 38, 220, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  rr(ctx, 1020, 38, 220 * dayProgress(state), 10, 5);
  ctx.fill();
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = 'rgba(43,26,12,0.85)';
  rr(ctx, 16, 556, 1248, 84, 10);
  ctx.fill();
  text(ctx, 'TIDE CALENDAR — plan around the sea', 32, 580, 15, '#ffe9a8');
  const tideShort = (d) => (d.tide === 'spring' ? 'Spring Festival' : d.tide === 'high' ? 'High Tide' : d.label === 'Low Tide Market' ? 'Market Day' : 'Low Tide');
  const tideNote = (d) => {
    if (d.tide === 'spring') return 'Fish prices x2!';
    if (d.tide === 'high') return 'Shore floods · fish bite x2';
    if (d.label === 'Low Tide Market') return 'Crop prices +25%';
    return 'Calm water · steady prices';
  };
  for (let i = 0; i < 5; i++) {
    const d = tideToday(state.day + i);
    const x = 32 + i * 242;
    const current = i === 0;
    ctx.fillStyle = current ? 'rgba(255,217,74,0.25)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x, 588, 230, 44, 8);
    ctx.fill();
    text(ctx, `Day ${d.day} — ${tideShort(d)}`, x + 10, 606, 14, current ? '#ffd94a' : '#ffffff');
    text(ctx, tideNote(d), x + 10, 625, 13, '#bfe8dd');
  }
}

function drawHotbar(ctx, state, view) {
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(0, 648, CANVAS_W, 72);
  TOOLS.forEach((tool, i) => {
    const x = 20 + i * 92;
    const selected = view.tool === tool.id;
    ctx.fillStyle = selected ? '#e8a13c' : '#6b4423';
    rr(ctx, x, 658, 84, 52, 8);
    ctx.fill();
    text(ctx, tool.key, x + 8, 676, 13, '#ffe9a8');
    text(ctx, tool.name, x + 42, 690, 16, '#ffffff', 'center');
  });
  // Selected seed readout.
  const crop = CROPS[state.selectedCrop];
  text(ctx, `Seeds: ${crop.name} ${crop.days}d · ${crop.seed}c → ${crop.sell}c   ( [ / ] to switch )`, 500, 690, 16, '#ffe9a8');
  text(ctx, 'WASD move · Space use tool · B shop · N sleep at farmhouse', 500, 668, 14, '#d9c9a8');
}

function drawToast(ctx, view) {
  if (!view.toast || view.toast.until < performance.now()) return;
  const msg = view.toast.text;
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(msg).width + 32;
  ctx.fillStyle = 'rgba(43,26,12,0.9)';
  rr(ctx, (CANVAS_W - w) / 2, 500, w, 36, 10);
  ctx.fill();
  text(ctx, msg, CANVAS_W / 2, 524, 18, '#ffe9a8', 'center');
}

function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(20,40,50,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'TIDEFARM COVE', CANVAS_W / 2, 190, 64, '#ffe9a8', 'center');
  text(ctx, 'A coastal farm where the tide sets the prices', CANVAS_W / 2, 232, 22, '#ffffff', 'center');
  text(ctx, 'Till the dunes · plant salt-tolerant crops · fish the jetty · sell at the market', CANVAS_W / 2, 264, 18, '#d9f2ec', 'center');
  const buttons = [];
  const defs = [
    { id: 'continue', label: 'Continue — Day 6, Spring Tide Festival', y: 330 },
    { id: 'new', label: 'New Farm — Day 1', y: 410 },
  ];
  for (const d of defs) {
    ctx.fillStyle = '#e8a13c';
    rr(ctx, CANVAS_W / 2 - 260, d.y, 520, 56, 12);
    ctx.fill();
    text(ctx, d.label, CANVAS_W / 2, d.y + 36, 20, '#4a2f18', 'center');
    buttons.push({ id: d.id, x: CANVAS_W / 2 - 260, y: d.y, w: 520, h: 56 });
  }
  text(ctx, 'WASD move · Space use tool · 1-5 tools · B shop · N sleep', CANVAS_W / 2, 520, 16, '#ffffff', 'center');
  view.buttons = buttons;
}

function drawShop(ctx, state, view) {
  ctx.fillStyle = 'rgba(20,40,50,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 240, y = 90, w = 800, h = 540;
  ctx.fillStyle = '#f7ead0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  text(ctx, 'COVE MARKET', x + w / 2, y + 40, 28, '#4a2f18', 'center');
  text(ctx, `Coins: ${state.coins}c`, x + w / 2, y + 68, 18, '#7c4a20', 'center');
  const tabs = [
    { id: 'seeds', label: 'Seeds' },
    { id: 'sell', label: 'Sell' },
    { id: 'upgrades', label: 'Upgrades' },
  ];
  const buttons = [];
  tabs.forEach((t, i) => {
    const bx = x + 30 + i * 160;
    ctx.fillStyle = view.shopTab === t.id ? '#e8a13c' : '#d9c9a8';
    rr(ctx, bx, y + 88, 150, 40, 8);
    ctx.fill();
    text(ctx, t.label, bx + 75, y + 115, 17, '#4a2f18', 'center');
    buttons.push({ id: `tab-${t.id}`, x: bx, y: y + 88, w: 150, h: 40 });
  });
  let rowY = y + 150;
  const row = (label, detail, priceText, btnLabel, btnId) => {
    text(ctx, label, x + 30, rowY + 20, 17, '#4a2f18');
    text(ctx, detail, x + 30, rowY + 40, 13, '#7c4a20');
    text(ctx, priceText, x + w - 220, rowY + 20, 17, '#4a2f18', 'right');
    ctx.fillStyle = '#2f8f83';
    rr(ctx, x + w - 190, rowY, 160, 38, 8);
    ctx.fill();
    text(ctx, btnLabel, x + w - 110, rowY + 25, 15, '#ffffff', 'center');
    buttons.push({ id: btnId, x: x + w - 190, y: rowY, w: 160, h: 38 });
    rowY += 52;
  };
  if (view.shopTab === 'seeds') {
    for (const id of CROP_ORDER) {
      const c = CROPS[id];
      row(`${c.name} seed`, `${c.days} days to grow · sells for ${cropSellPrice(state, id)}c`, `${c.seed}c`, `Buy (have ${state.seeds[id] ?? 0})`, `buy-${id}`);
    }
  } else if (view.shopTab === 'sell') {
    for (const id of CROP_ORDER) {
      const have = state.harvest[id] ?? 0;
      row(`${CROPS[id].name}`, `${have} in store`, `${cropSellPrice(state, id)}c each`, have > 0 ? 'Sell all' : 'None', `sell-crop-${id}`);
    }
    for (const id of Object.keys(FISH)) {
      const have = state.fish[id] ?? 0;
      const mult = tideToday(state.day).tide === 'spring' ? ' (Festival x2!)' : '';
      row(`${FISH[id].name}`, `${have} in the creel${mult}`, `${fishSellPrice(state, id)}c each`, have > 0 ? 'Sell all' : 'None', `sell-fish-${id}`);
    }
  } else {
    row('Rowboat', state.boat ? 'BOUGHT — deep-water fishing open' : 'Unlocks the deep-water spot: Tide Eel lives there', state.boat ? 'BOUGHT ✓' : `${BOAT_PRICE}c`, state.boat ? 'Owned' : 'Buy boat', 'buy-boat');
    row('Salt Pump', 'Waters one full row every morning, free', '250c', 'Soon', 'buy-pump');
  }
  text(ctx, 'B or Esc to close', x + w / 2, y + h - 18, 15, '#7c4a20', 'center');
  view.buttons = buttons;
}

function drawSummary(ctx, state) {
  const s = state.lastSummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(20,40,50,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 340, y = 130, w = 600, h = 420;
  ctx.fillStyle = '#f7ead0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  text(ctx, `Day ${s.day} — done!`, x + w / 2, y + 52, 30, '#4a2f18', 'center');
  const lines = [
    ['Coins earned', `${s.earned}c`],
    ['Crops picked', `${s.crops}`],
    ['Fish caught', `${s.fish}`],
    ['Energy spent', `${s.energy}`],
    ['Crops that grew overnight', `${s.grew}`],
    ['Coins now', `${s.coins}c`],
  ];
  let ly = y + 110;
  for (const [k, v] of lines) {
    text(ctx, k, x + 40, ly, 20, '#7c4a20');
    text(ctx, v, x + w - 40, ly, 22, '#4a2f18', 'right');
    ly += 44;
  }
  text(ctx, 'Press Enter — Day ' + (s.day + 1), x + w / 2, y + h - 30, 18, '#2f8f83', 'center');
}

export function draw(ctx, state, view, time) {
  view.buttons = [];
  drawWorld(ctx, state, time);
  drawPlots(ctx, state, time);
  drawFishing(ctx, state, view, time);
  drawPlayer(ctx, view, time);
  drawHud(ctx, state);
  drawCalendar(ctx, state);
  drawHotbar(ctx, state, view);
  drawToast(ctx, view);
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'shop') drawShop(ctx, state, view);
  else if (view.screen === 'summary') drawSummary(ctx, state);
}

export function pointInButton(view, px, py) {
  for (const b of view.buttons || []) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.id;
  }
  return null;
}
