// PETALPOST KART GRAND TOUR — content tables.
// 20 circuits x 2 directions = 40 layouts, 16 racers, 12 items,
// 9 surfaces, 8 weathers, 4 cups, 144 medals (120 circuit + 12 cup + 12 feats).
// Setting: Bramblewick Vale, a postal garden valley where kart couriers
// race the morning seed-post through orchards, terraces and lantern lanes.

export const SURFACES = [
  { id:'asphalt', name:'Postroad Asphalt', grip:1.00, off:0.55, road:'#4a4f5e', edge:'#f3e9c8' },
  { id:'cobble',  name:'Village Cobble',   grip:0.92, off:0.50, road:'#6b6259', edge:'#e8dcc0' },
  { id:'clay',    name:'Terrace Clay',     grip:0.86, off:0.62, road:'#9a5f43', edge:'#f0d9ae' },
  { id:'gravel',  name:'Orchard Gravel',   grip:0.80, off:0.66, road:'#8d8577', edge:'#efe6cc' },
  { id:'board',   name:'Canal Boardwalk',  grip:0.90, off:0.48, road:'#8a6844', edge:'#f6e3ba' },
  { id:'mosaic',  name:'Mosaic Plaza',     grip:0.96, off:0.52, road:'#5d6d8a', edge:'#f2e7c9' },
  { id:'sandstone',name:'Sandstone Steps', grip:0.88, off:0.58, road:'#b08a5a', edge:'#f7ead0' },
  { id:'moss',    name:'Mosswood Lane',    grip:0.78, off:0.70, road:'#54604e', edge:'#e6efc4' },
  { id:'frost',   name:'Frostglass Mile',  grip:0.68, off:0.74, road:'#7d93a8', edge:'#eef6ff' },
];

export const WEATHERS = [
  { id:'dawn',    name:'Dawn Gold',      grip:1.00, sky:'#f7c873', tint:'rgba(247,180,90,.10)', particle:'pollen' },
  { id:'clear',   name:'Clear Noon',     grip:1.00, sky:'#8ec9e8', tint:'rgba(120,190,240,.05)', particle:'none' },
  { id:'petalfall',name:'Petalfall',     grip:0.97, sky:'#f4b8c8', tint:'rgba(244,160,190,.12)', particle:'petal' },
  { id:'mist',    name:'Valley Mist',    grip:0.94, sky:'#c8d4d8', tint:'rgba(210,225,230,.22)', particle:'mist' },
  { id:'drizzle', name:'Soft Drizzle',   grip:0.86, sky:'#7d9bb5', tint:'rgba(90,130,170,.16)', particle:'rain' },
  { id:'dusk',    name:'Lantern Dusk',   grip:0.98, sky:'#5d5a8e', tint:'rgba(70,60,140,.18)', particle:'firefly' },
  { id:'breeze',  name:'Crosswind Breeze',grip:0.95,sky:'#a8dcb8', tint:'rgba(140,220,170,.08)', particle:'leaf' },
  { id:'frostmorn',name:'Frost Morning', grip:0.82, sky:'#d8ecf6', tint:'rgba(200,230,250,.16)', particle:'snow' },
];

// shape: [seed, lobes, wobble, stretchX, stretchY] -> closed spline control ring
export const CIRCUITS = [
  ['Bramblewick Postroad','asphalt','dawn',    11,3,.16,1.25,.82,'The home straight past the sorting office'],
  ['Orchard Spiral','gravel','petalfall',     23,4,.22,1.05,1.0,'Apple rows fold into a tightening spiral'],
  ['Terrace Steps','clay','clear',            37,5,.20,1.3,.78,'Rice-green terraces climb in broad steps'],
  ['Canal Boardwalk','board','mist',          41,3,.26,1.45,.68,'Plank bridges over still green water'],
  ['Mosaic Plaza Loop','mosaic','clear',      53,6,.14,1.0,1.0,'A tiled plaza ringed by market awnings'],
  ['Lantern Lane','cobble','dusk',            67,4,.24,1.18,.86,'Paper lanterns light every named corner'],
  ['Mosswood Hollow','moss','mist',           71,5,.28,.95,1.05,'Fern shade and a soft green hush'],
  ['Sandstone Stair','sandstone','dawn',      83,4,.18,1.22,.84,'Carved steps above the river bend'],
  ['Frostglass Mile','frost','frostmorn',     97,3,.15,1.4,.72,'A pale mile that rewards gentle hands'],
  ['Windmill Rise','asphalt','breeze',       103,5,.21,1.12,.92,'Sails turn over wheat-gold fields'],
  ['Hedgerow Maze','gravel','clear',         113,7,.19,1.05,.95,'Hedges hide the racing line until late'],
  ['Bell Tower Circuit','cobble','dawn',     127,4,.17,1.2,.85,'Four bells mark the four fast quarters'],
  ['Lilypond Causeway','board','petalfall',  131,3,.25,1.35,.75,'Causeways thread between lily ponds'],
  ['Cider Press Yard','clay','dusk',         139,6,.16,1.08,.94,'Barrels, presses and a barrel-roll hairpin'],
  ['Star Observatory','mosaic','dusk',       149,5,.23,1.15,.88,'A dome, a telescope, a midnight-blue lap'],
  ['Gooseberry Downs','moss','breeze',       157,4,.20,1.28,.80,'Rolling downs and very polite geese'],
  ['Kiln Yard Grand Prix','sandstone','clear',163,6,.15,1.02,.98,'Pottery kilns glow along the back straight'],
  ['Rainbarrel Run','asphalt','drizzle',     173,5,.22,1.18,.86,'Gutters sing; grip is a rumour'],
  ['Petal Press Circuit','gravel','petalfall',179,7,.18,1.1,.9,'Pressed-flower banners over every gate'],
  ['Grand Tour Finale','mosaic','dawn',      191,8,.24,1.22,.88,'Every surface of the Vale in one last lap'],
].map((c,i)=>({ idx:i, name:c[0], surface:c[1], weather:c[2], seed:c[3],
  lobes:c[4], wobble:c[5], sx:c[6], sy:c[7], blurb:c[8],
  laps: i%5===4?4:3, cup: Math.floor(i/5), unlock: i<5?0:(i<10?3:(i<15?8:15)) }));

export const CUPS = [
  { name:'Seedling Cup',   circuits:[0,1,2,3,4],    blurb:'First post of spring' },
  { name:'Orchard Cup',    circuits:[5,6,7,8,9],    blurb:'Lanterns to windmills' },
  { name:'Terrace Cup',    circuits:[10,11,12,13,14],blurb:'Hedges, bells and stars' },
  { name:'Grand Tour Cup', circuits:[15,16,17,18,19],blurb:'The whole Vale, one trophy' },
];

export const RACERS = [
  ['Pippa Post','Postmistress of Bramblewick','#e84f6f',7,7,7,7],
  ['Old Bram','Retired courier, still fastest','#3f7fbf',6,8,6,9],
  ['Mabel Moss','Mosswood seed keeper','#4fae62',7,6,9,6],
  ['Tomas Terrace','Terrace water warden','#e08a3c',8,6,6,7],
  ['Lina Lantern','Lantern lighter','#f2c14e',6,9,7,6],
  ['Frost Fern','Frostglass skater','#7fc4e8',9,5,8,5],
  ['Cobble Cole','Village mason','#8d8577',5,7,9,8],
  ['Petra Petal','Pressed-flower artist','#f08bb4',7,9,5,7],
  ['Windy Wren','Windmill apprentice','#62c4b2',9,7,5,6],
  ['Basil Bell','Bell ringer, four bells','#7a6fd0',6,6,8,8],
  ['Cider Cora','Cider press champion','#c45a3c',8,5,7,8],
  ['Starla Star','Observatory night courier','#4a5aa8',7,8,8,5],
  ['Goose Gus','Downs goose negotiator','#e8e3d0',6,7,6,9],
  ['Kiln Kira','Potter of the kiln yard','#b06a8a',8,8,5,7],
  ['Rain Rosa','Rainbarrel racer','#4a90c4',9,6,7,6],
  ['Grandma Vale','Founder of the Grand Tour','#d94f4f',8,8,8,8],
].map((r,i)=>({ idx:i, name:r[0], role:r[1], color:r[2],
  speed:r[3], accel:r[4], grip:r[5], weight:r[6], unlock: i<8?0:(i<12?6:(i<15?15:30)) }));

export const ITEMS = [
  { id:'boost',   name:'Honey Boost',      icon:'🍯', blurb:'A sweet surge of speed' },
  { id:'shield',  name:'Leaf Shield',      icon:'🍃', blurb:'Blocks one mishap' },
  { id:'magnet',  name:'Petal Magnet',     icon:'🌸', blurb:'Draws petals to your kart' },
  { id:'cloud',   name:'Rain Cloud',       icon:'🌧', blurb:'Slows the kart ahead' },
  { id:'honey',   name:'Honey Slick',      icon:'🫙', blurb:'Drop a sticky patch behind' },
  { id:'spring',  name:'Spring Pad',       icon:'🌀', blurb:'Leap forward, land rolling' },
  { id:'sunbeam', name:'Sunbeam',          icon:'☀', blurb:'Briefly untouchable and fast' },
  { id:'double',  name:'Double Postbag',   icon:'🎒', blurb:'Petals count double' },
  { id:'ghost',   name:'Mist Ghost',       icon:'🌫', blurb:'Slip through rivals unseen' },
  { id:'gust',    name:'Tailwind Gust',    icon:'🍂', blurb:'Wind at your back, long boost' },
  { id:'bell',    name:'Hand Bell',        icon:'🔔', blurb:'Rivals nearby wobble' },
  { id:'repair',  name:'Spare Wheel',      icon:'🛞', blurb:'Instant grip and a small boost' },
];

export const FEATS = [
  'First delivery','Bloom chain x3','Bloom chain x5','Bank 50 petals',
  'Win by a whisker','Clean lap, no scrapes','Last to first',
  'Item artist: use 5 items','Reverse winner','Rain winner',
  'Cup champion','Grand Tour champion',
];

export const POINTS = [15,12,10,9,8,7,6,5,4,3,2,1,1,1,1,1];
export const CLASSES = [
  { id:'50',  name:'50cc Seedling', speed:0.82, ai:0.80 },
  { id:'100', name:'100cc Courier', speed:1.00, ai:0.94 },
  { id:'150', name:'150cc Grand Tour', speed:1.16, ai:1.05 },
];
export const surfaceById = id => SURFACES.find(s=>s.id===id) || SURFACES[0];
export const weatherById = id => WEATHERS.find(w=>w.id===id) || WEATHERS[1];
