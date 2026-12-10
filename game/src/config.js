// TIDEFARM COVE — configuration: crops, fish, tides, prices, layout.
// One job: every tunable number for the game lives here, nothing else.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const DAY_SECONDS = 90;
export const MAX_ENERGY = 100;

// Farm plots: 8 columns x 4 rows of 62px tiles.
export const PLOT = { x: 64, y: 104, cols: 8, rows: 4, tile: 62 };
export const SHORE_ROW = 3; // bottom plot row floods on High Tide days.

// Buildings and places (canvas rects).
export const FARMHOUSE = { x: 600, y: 104, w: 164, h: 112 };
export const MARKET = { x: 600, y: 240, w: 164, h: 112 };
export const SEA = { x: 800, y: 104, w: 480, h: 456 };
export const JETTY = { x: 800, y: 420, w: 280, h: 26 };
export const JETTY_SPOT = { x: 1064, y: 404 }; // where the fisher stands to cast.
export const BOAT = { x: 1120, y: 268, w: 96, h: 40 };
export const DEEP_SPOT = { x: 1140, y: 300 }; // deep-water cast point, needs the rowboat.

// Salt-tolerant coastal crops. Original names, no commercial echoes.
// days: watered days to mature. seed: buy price. sell: market price.
export const CROPS = {
  bean: { name: 'Dune Bean', days: 2, seed: 10, sell: 24, colors: ['#7ec850', '#4da33a', '#2f7d24'], sprout: '#9be36b' },
  kelp: { name: 'Kelpfrond', days: 3, seed: 18, sell: 55, colors: ['#3fae8c', '#2b8f73', '#1d6f59'], sprout: '#6fd3b2' },
  melon: { name: 'Saltmelon', days: 4, seed: 30, sell: 95, colors: ['#e8a13c', '#d97f22', '#b45f10'], sprout: '#f2c063' },
  pepper: { name: 'Cove Pepper', days: 5, seed: 45, sell: 150, colors: ['#d94f3d', '#c23a28', '#96271a'], sprout: '#ef7d5f' },
};
export const CROP_ORDER = ['bean', 'kelp', 'melon', 'pepper'];

// Fish. weight: relative catch chance. deep: only from the boat spot.
export const FISH = {
  glimmerfin: { name: 'Glimmerfin', sell: 25, weight: 55, deep: false, color: '#7fd4e8' },
  mudskipper: { name: 'Mudskipper', sell: 40, weight: 30, deep: false, color: '#c9a86a' },
  tideeel: { name: 'Tide Eel', sell: 80, weight: 15, deep: true, color: '#8f7fd4' },
};
export const BAIT_COST = 2;

// Tide calendar. Spring Tide = festival day (fish prices x2). High Tide floods
// the shore row and doubles fishing luck. Day 7 is a crop-price market day.
export const TIDE_TABLE = [
  { day: 1, tide: 'low', label: 'Low Tide' },
  { day: 2, tide: 'high', label: 'High Tide' },
  { day: 3, tide: 'low', label: 'Low Tide' },
  { day: 4, tide: 'high', label: 'High Tide' },
  { day: 5, tide: 'low', label: 'Low Tide' },
  { day: 6, tide: 'spring', label: 'Spring Tide Festival', event: 'Fish prices x2 at the market!' },
  { day: 7, tide: 'low', label: 'Low Tide Market', event: 'Crop prices +25% today!' },
  { day: 8, tide: 'high', label: 'High Tide' },
];
export function tideForDay(day) {
  const found = TIDE_TABLE.find((t) => t.day === day);
  if (found) return found;
  return { day, tide: day % 2 === 0 ? 'high' : 'low', label: day % 2 === 0 ? 'High Tide' : 'Low Tide' };
}

// Tool energy costs.
export const ENERGY_COST = { hoe: 3, plant: 2, water: 2, harvest: 2, cast: 4, reel: 2 };

// Tools in hotbar order.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1' },
  { id: 'plant', name: 'Seeds', key: '2' },
  { id: 'water', name: 'Water', key: '3' },
  { id: 'harvest', name: 'Basket', key: '4' },
  { id: 'rod', name: 'Rod', key: '5' },
];

// The rowboat: the one bought upgrade. Visible in the world once owned.
export const BOAT_PRICE = 400;
