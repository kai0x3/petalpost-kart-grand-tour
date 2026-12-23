// PETALPOST KART GRAND TOUR data: 20 circuits, 16 racers, 12 items,
// 9 surfaces, 8 weathers, 4 cups and the 144-medal table.

export const SURFACES = [
  { id: 'cobble', name: 'Village Cobble', grip: 1.0, color: '#b8a888', edge: '#8a7a5c' },
  { id: 'lawn', name: 'Post Lawn', grip: 0.86, color: '#79a855', edge: '#5c8440' },
  { id: 'gravel', name: 'Lane Gravel', grip: 0.8, color: '#c2b49a', edge: '#9a8a6e' },
  { id: 'boardwalk', name: 'Mill Boardwalk', grip: 0.94, color: '#b0814f', edge: '#86603a' },
  { id: 'clay', name: 'Orchard Clay', grip: 0.84, color: '#c07a52', edge: '#9a5c3c' },
  { id: 'moss', name: 'Moss Hollow', grip: 0.72, color: '#5f8f5a', edge: '#47704a' },
  { id: 'sand', name: 'River Sand', grip: 0.68, color: '#e0c98f', edge: '#bda26a' },
  { id: 'icepond', name: 'Ice Pond', grip: 0.52, color: '#bfe0ea', edge: '#8fb8c8' },
  { id: 'petaldrift', name: 'Petal Drift', grip: 0.9, color: '#e8b7c8', edge: '#c98aa4' },
];

export const WEATHERS = [
  { id: 'sun', name: 'Valley Sun', gripMul: 1.0, tint: 'rgba(255,240,200,0.05)', particles: 0 },
  { id: 'breeze', name: 'Post Breeze', gripMul: 1.0, tint: 'rgba(220,240,255,0.05)', particles: 26 },
  { id: 'drizzle', name: 'Soft Drizzle', gripMul: 0.9, tint: 'rgba(120,150,190,0.14)', particles: 90 },
  { id: 'mist', name: 'Morning Mist', gripMul: 0.96, tint: 'rgba(235,240,235,0.22)', particles: 40 },
  { id: 'golden', name: 'Golden Hour', gripMul: 1.0, tint: 'rgba(255,180,90,0.16)', particles: 18 },
  { id: 'pollen', name: 'Pollen Drift', gripMul: 0.98, tint: 'rgba(255,230,150,0.12)', particles: 70 },
  { id: 'shower', name: 'April Shower', gripMul: 0.84, tint: 'rgba(90,120,170,0.2)', particles: 150 },
  { id: 'dusk', name: 'Lamplight Dusk', gripMul: 0.97, tint: 'rgba(70,60,130,0.2)', particles: 22 },
];

// Each circuit: seed shapes its spline, surface/weather rotate through the
// tables so all 9 surfaces and 8 weathers appear across the tour.
const CIRCUIT_NAMES = [
  'Bramblewick Green', 'Honeyjar Bend', 'Millpond Loop', 'Orchard Post Road',
  'Thistledown Rise', 'Fern Hollow', 'Cider Press Corner', 'Willow Ferry',
  'Petal Market Square', 'Beekeeper Lane', 'Stonebridge Run', 'Lavender Steps',
  'Gooseberry Gate', 'Clocktower Circuit', 'Rookery Hill', 'Dewpond Dash',
  'Marigold Mile', 'Postmistress Parade', 'Elderflower Elbow', 'Grand Vale Finale',
];

export const CUPS = [
  { id: 'seedling', name: 'Seedling Cup', circuits: [0, 1, 2, 3, 4] },
  { id: 'orchard', name: 'Orchard Cup', circuits: [5, 6, 7, 8, 9] },
  { id: 'millpond', name: 'Millpond Cup', circuits: [10, 11, 12, 13, 14] },
  { id: 'grandvale', name: 'Grand Vale Cup', circuits: [15, 16, 17, 18, 19] },
];

export const CIRCUITS = CIRCUIT_NAMES.map((name, i) => ({
  id: i,
  name,
  cup: CUPS[Math.floor(i / 5)].name,
  seed: 1000 + i * 137,
  turns: 7 + (i % 6),
  radius: 780 + (i % 5) * 90,
  surface: SURFACES[i % SURFACES.length],
  weather: WEATHERS[(i * 3) % WEATHERS.length],
  laps: 3,
  parSeconds: 150 + i * 4,
}));

// 40 layouts: every circuit forwards and in reverse.
export const LAYOUTS = CIRCUITS.flatMap((c) => [
  { circuit: c, reverse: false, label: c.name },
  { circuit: c, reverse: true, label: `${c.name} Reverse` },
]);

export const RACERS = [
  { name: 'You (Petal Post)', color: '#e2483d', skill: 1.0, player: true },
  { name: 'Mabel Honeyjar', color: '#f2a81d', skill: 0.985 },
  { name: 'Tom Thistledown', color: '#3d7de2', skill: 0.978 },
  { name: 'Wren Willow', color: '#37b06a', skill: 0.972 },
  { name: 'Bram Bramble', color: '#7a4fd0', skill: 0.966 },
  { name: 'Clover Cider', color: '#d94f8e', skill: 0.96 },
  { name: 'Fennel Fern', color: '#2aa8a0', skill: 0.954 },
  { name: 'Posy Postmistress', color: '#e2722d', skill: 0.948 },
  { name: 'Rook Rookery', color: '#4a5568', skill: 0.942 },
  { name: 'Dew Dewpond', color: '#5aa7e8', skill: 0.936 },
  { name: 'Marigold Mae', color: '#e8c832', skill: 0.93 },
  { name: 'Elder Elderflower', color: '#9a7bd8', skill: 0.924 },
  { name: 'Goose Gooseberry', color: '#6ab04c', skill: 0.918 },
  { name: 'Lavender Lou', color: '#b48ce0', skill: 0.912 },
  { name: 'Stonebridge Stan', color: '#8a8f98', skill: 0.906 },
  { name: 'Beekeeper Bea', color: '#d8a012', skill: 0.9 },
];

export const ITEMS = [
  { id: 'boost', name: 'Petal Boost', icon: '❀', blurb: 'A burst of petal speed' },
  { id: 'slick', name: 'Honey Slick', icon: '⬤', blurb: 'Drop a sticky honey patch' },
  { id: 'seedbomb', name: 'Seed Bomb', icon: '✿', blurb: 'Lob a sprouting seed ahead' },
  { id: 'shield', name: 'Parcel Shield', icon: '▣', blurb: 'Block one spin' },
  { id: 'bell', name: 'Tailwind Bell', icon: '♪', blurb: 'Ring for a long tailwind' },
  { id: 'jam', name: 'Jam Jar', icon: '⬣', blurb: 'Slow the kart ahead' },
  { id: 'spring', name: 'Sprout Spring', icon: '↑', blurb: 'Bounce over the pack' },
  { id: 'horn', name: 'Post Horn', icon: '»', blurb: 'Scatter nearby rivals' },
  { id: 'stamp', name: 'Rainbow Stamp', icon: '★', blurb: 'Brief star-speed' },
  { id: 'can', name: 'Watering Can', icon: '≈', blurb: 'Slick the road behind' },
  { id: 'bees', name: 'Bee Escort', icon: '✦', blurb: 'Bees harry the leader' },
  { id: 'envelope', name: 'Golden Envelope', icon: '✉', blurb: 'Bank double petals now' },
];

// 144 medals: bronze/silver/gold on each of 40 layouts (120) + 24 cup honours.
export const MEDAL_TOTAL = 144;

export function medalFor(layoutIndex, place, banked) {
  if (place === 1 && banked >= 40) return 'gold';
  if (place <= 3) return 'silver';
  if (place <= 8) return 'bronze';
  return null;
}
