// =========================================================================
// MALIGAYA CROSSING — STATIC GAME DATA & WORLD DEFINITIONS
// =========================================================================

export const GAME_TITLE = 'Maligaya Crossing - Philippines Simulator';
export const STORAGE_PREFIX = 'baon_master3d_';

export const TOWN_MIN_X = -132;
export const TOWN_MAX_X = 132;
export const TOWN_MIN_Z = -38;
export const TOWN_MAX_Z = 92;

export const DAYS = ['LUNES', 'MARTES', 'MIYERKULES', 'HUWEBES', 'BIYERNES', 'SABADO', 'LINGGO'];

export const DIFFICULTIES = {
  easy:   { label: 'Relaxed',  startMoney: 250, billsTarget: 1200, drainMult: 0.72, priceMult: 0.90 },
  normal: { label: 'Normal',   startMoney: 150, billsTarget: 1500, drainMult: 1.00, priceMult: 1.00 },
  hard:   { label: 'Hardcore', startMoney: 80,  billsTarget: 2000, drainMult: 1.32, priceMult: 1.15 }
};

export const QUALITY_PRESETS = {
  low:    { label: 'Low (Battery)',  maxDpr: 0.85, shadows: false, vfx: false },
  medium: { label: 'Medium (60FPS)', maxDpr: 1.10, shadows: true,  vfx: true  },
  high:   { label: 'High (Crisp)',   maxDpr: 1.25, shadows: true,  vfx: true  }
};

export const MARKET_STATES = [
  { id: 'normal',   label: 'Normal Market Prices', rawMult: 1.0, mallMult: 1.0, fareAdd: 0 },
  { id: 'harvest',  label: '🥬 Bumper Harvest (-35% Raw Ingredients!)', rawMult: 0.65, mallMult: 1.0, fareAdd: 0 },
  { id: 'surge',    label: '🧅 Sibuyas & Pork Surge (+30% Raw Goods)', rawMult: 1.30, mallMult: 1.0, fareAdd: 0 },
  { id: 'mallsale', label: '🏬 Supermall Payday Sale (-25% Mall!)', rawMult: 1.0, mallMult: 0.75, fareAdd: 0 },
  { id: 'fuel',     label: '⛽ Fuel Hike (Jeepney/Trike +₱3)', rawMult: 1.05, mallMult: 1.0, fareAdd: 3 }
];

export const ITEMS = {
  pandesal:   { id: 'pandesal',   name: 'Mainit na Pandesal (4 pcs)', price: 15,  type: 'food', hunger: 24, energy: 8,  mood: 6,  icon: '🥖', desc: '+24 Gutom, +8 Lakas, +6 Saya' },
  ensaymada:  { id: 'ensaymada',  name: 'Cheesy Ensaymada',           price: 25,  type: 'food', hunger: 32, energy: 14, mood: 16, icon: '🥐', desc: '+32 Gutom, +14 Lakas, +16 Saya' },
  kopiko:     { id: 'kopiko',     name: '3-in-1 Kopiko Brown',        price: 15,  type: 'food', hunger: 6,  energy: 28, mood: 8,  icon: '☕', desc: '+28 Lakas, +8 Saya' },
  pancit:     { id: 'pancit',     name: 'Pancit Canton Calamansi',    price: 25,  type: 'food', hunger: 38, energy: 12, mood: 12, icon: '🍜', desc: '+38 Gutom, +12 Lakas, +12 Saya' },
  kwek:       { id: 'kwek',       name: 'Kwek-Kwek & Fishball',       price: 20,  type: 'food', hunger: 26, energy: 6,  mood: 16, icon: '🍢', desc: '+26 Gutom, +16 Saya' },
  isaw:       { id: 'isaw',       name: 'Inihaw na Isaw & Suka',      price: 15,  type: 'food', hunger: 20, energy: 10, mood: 18, icon: '🔥', desc: '+20 Gutom, +10 Lakas, +18 Saya' },
  adobo:      { id: 'adobo',      name: 'Pork Adobo + Extra Rice',    price: 65,  type: 'food', hunger: 65, energy: 25, mood: 20, icon: '🍛', desc: '+65 Gutom, +25 Lakas, +20 Saya' },
  sinigang:   { id: 'sinigang',   name: 'Sinigang na Baboy + Kanin',  price: 75,  type: 'food', hunger: 72, energy: 28, mood: 25, icon: '🍲', desc: '+72 Gutom, +28 Lakas, +25 Saya' },
  lugaw:      { id: 'lugaw',      name: 'Special Lugaw w/ Tokwa',     price: 35,  type: 'food', hunger: 42, energy: 18, mood: 14, icon: '🥣', desc: '+42 Gutom, +18 Lakas' },
  chickenjoy: { id: 'chickenjoy', name: 'Bida-Bee Crispy Chicken',    price: 95,  type: 'food', hunger: 85, energy: 35, mood: 32, icon: '🍗', desc: '+85 Gutom, +35 Lakas, +32 Saya (Mall!)' },
  spag:       { id: 'spag',       name: 'Bida-Bee Sweet Spaghetti',   price: 65,  type: 'food', hunger: 58, energy: 20, mood: 26, icon: '🍝', desc: '+58 Gutom, +20 Lakas, +26 Saya (Mall!)' },
  vitamins:   { id: 'vitamins',   name: 'Enervon-Style Vitamins',     price: 35,  type: 'food', hunger: 10, energy: 45, mood: 15, icon: '💊', desc: '+45 Lakas, +15 Saya' },
  biogesic:   { id: 'biogesic',   name: 'Gamot / Biogesic Pack',      price: 30,  type: 'quest', icon: '🩺', desc: 'Para sa lagnat ni Nanay Rosa (Day 5 Quest!)' },
  raw_rice:   { id: 'raw_rice',   name: 'Bigas (1 Kilo Rice)',        price: 15,  type: 'raw', icon: '🌾', desc: 'Sangkap para sa libreng Home-Cooked Meals sa Bahay!' },
  raw_egg:    { id: 'raw_egg',    name: 'Fresh Eggs (Itlog Pack)',    price: 14,  type: 'raw', icon: '🥚', desc: 'Lutuin kasama ng Bigas = Silog Combo!' },
  raw_pork:   { id: 'raw_pork',   name: 'Fresh Pork Belly (Liempo)',  price: 30,  type: 'raw', icon: '🥩', desc: 'Lutuin kasama ng Bigas = Home-Cooked Adobo (+95 Gutom!)' },
  raw_veg:    { id: 'raw_veg',    name: 'Palengke Gulay Bundle',      price: 16,  type: 'raw', icon: '🥬', desc: 'Lutuin kasama ng Bigas = Ginisang Gulay (+70 Gutom!)' },
  wholesale:  { id: 'wholesale',  name: 'Wholesale Business Crate',   price: 150, type: 'stock', icon: '📦', desc: 'I-stock sa Jun-Jun Business Stall para 2x ang daily profit!' },
  strawberry: { id: 'strawberry', name: 'Baguio Strawberry Jam',      price: 120, type: 'food', hunger: 45, energy: 25, mood: 38, icon: '🍓', desc: 'Baguio Pasalubong! +45 Gutom, +38 Saya!' },
  bibingka:   { id: 'bibingka',   name: 'Simbang Gabi Bibingka',      price: 40,  type: 'food', hunger: 48, energy: 22, mood: 28, icon: '🥞', desc: 'Festive Ber-Months treat! +48 Gutom, +28 Saya!' },
  payong:     { id: 'payong',     name: 'Matibay na Payong',          price: 120, type: 'gear', icon: '☂️', desc: '3D Payong! Proteksyon sa ulan at bagyo' },
  reviewer:   { id: 'reviewer',   name: 'Photocopied Reviewer Bundle',price: 150, type: 'gear', icon: '📘', desc: '+30% mas mabilis na pag-aaral!' },
  scicalc:    { id: 'scicalc',    name: 'Scientific Calculator',      price: 240, type: 'gear', icon: '🧮', desc: '+20% extra Aral bonus + Exam edge!' },
  minifan:    { id: 'minifan',    name: 'Rechargeable Mini Fan',      price: 180, type: 'gear', icon: '🌀', desc: 'Tuloy ang aral kahit Brownout!' },
  tsinelas:   { id: 'tsinelas',   name: 'Spartan Turbo Tsinelas',     price: 90,  type: 'gear', icon: '🩴', desc: '+20% mas mabilis na takbo!' },
  powerbank:  { id: 'powerbank',  name: 'Anker-Style Powerbank',      price: 160, type: 'gear', icon: '🔋', desc: '+₱45 extra bonus sa Comshop Encoding!' }
};

export const HOME_RECIPES = [
  { id: 'silog',      name: '🍳 Home-Cooked Silog Special', req: { raw_rice: 1, raw_egg: 1 },  hunger: 68, energy: 30, mood: 22, desc: 'Uses 1 Bigas + 1 Itlog · FREE to cook! (+68 Gutom, +30 Lakas, +22 Saya)' },
  { id: 'home_adobo', name: '🍛 Nanay-Style Pork Adobo',     req: { raw_rice: 1, raw_pork: 1 }, hunger: 95, energy: 42, mood: 34, desc: 'Uses 1 Bigas + 1 Pork · FREE to cook! (+95 Gutom, +42 Lakas, +34 Saya)' },
  { id: 'gulay',      name: '🥬 Healthy Ginisang Gulay',     req: { raw_rice: 1, raw_veg: 1 },  hunger: 74, energy: 38, mood: 24, desc: 'Uses 1 Bigas + 1 Gulay · FREE to cook! (+74 Gutom, +38 Lakas, +24 Saya)' }
];

export const ACHIEVEMENTS = [
  { id: 'first_pay',   icon: '💰', name: 'Unang Sahod',       desc: 'Complete your first part-time job or delivery.' },
  { id: 'home_chef',   icon: '🍳', name: 'Home Chef',         desc: 'Cook a free home-cooked meal at Bahay ni Nanay.' },
  { id: 'mall_rat',    icon: '🏬', name: 'Mall Explorer',     desc: 'Step inside the 3D Maligaya Supermall.' },
  { id: 'bike_king',   icon: '🚲', name: 'Kalye Rider',       desc: 'Own and ride a 3D BMX or E-Bike.' },
  { id: 'videoke_pro', icon: '🎤', name: 'Videoke Legend',    desc: 'Score 90+ in the 4-Lane Rhythm Videoke!' },
  { id: 'liga_champ',  icon: '🏀', name: 'Barangay Liga MVP', desc: 'Win the Fiesta 3-Point Basketball Shootout!' },
  { id: 'negosyante',  icon: '🧋', name: 'Negosyante',        desc: 'Open your own Milk Tea & Siomai Business!' },
  { id: 'renovator',   icon: '🛋️', name: 'Home Renovator',    desc: 'Buy at least 2 Home Renovations for Bahay #14.' },
  { id: 'benefactor',  icon: '🌟', name: 'Town Benefactor',   desc: 'Fund a Town Beautification Project at Barangay Hall.' },
  { id: 'tawad_boss',  icon: '🧺', name: 'Tawad Master',      desc: "Successfully haggle at Aling Tessa's Palengke." },
  { id: 'lrt_rider',   icon: '🚆', name: 'LRT Commuter',      desc: 'Visit the Elevated LRT Maligaya Station.' },
  { id: 'graduate',    icon: '🎓', name: 'Iskolar Graduate',  desc: 'Pass Finals & choose a Post-Graduation Career!' }
];

export const CAREERS = [
  { id: 'law',       icon: '⚖️', name: 'Law School / Bar Review',  desc: '+35% Study & Civic Stipend bonuses!' },
  { id: 'tech',      icon: '💻', name: 'Tech Freelancer',          desc: '+40% Comshop & Home PC Encoding pay!' },
  { id: 'business',  icon: '🏢', name: 'Franchise Negosyante',     desc: '+35% Passive Daily Business Profits!' },
  { id: 'councilor', icon: '🏛️', name: 'Barangay Councilor',       desc: '+40% Barangay/Health Aid pay & +5 Karma!' }
];

export const OUTFITS = {
  polo:   { id: 'polo',   name: 'School Polo (Default)', price: 0,   shirt: 0xf1faee, pants: 0x2b4570, pack: 0xe63946, desc: 'Classic State U Iskolar look.' },
  jersey: { id: 'jersey', name: 'Barangay Liga Jersey',  price: 85,  shirt: 0x1d4ed8, pants: 0x1e293b, pack: 0xffd166, desc: '+10% extra Saya sa Basketball & Videoke!' },
  barong: { id: 'barong', name: 'Ukay Barong / Formal',  price: 130, shirt: 0xfef3c7, pants: 0x1f2937, pack: 0x92400e, desc: '+₱30 extra tips sa Karinderya at Barangay!' },
  hoodie: { id: 'hoodie', name: 'QC Streetwear Hoodie',  price: 110, shirt: 0xe63946, pants: 0x111827, pack: 0x38d9a9, desc: 'Pogi points! +5 Saya tuwing umaga.' }
};

// 25 Grounded Town Buildings (spatial overlaps fixed: mybiz shifted to x=19.2 clear of Plaza bollards!)
export const LOCATIONS = [
  // NORTH STRIP (Z = -23)
  { id: 'bahay',      name: 'Bahay ni Nanay #14',      x: -64,  z: -23, w: 12,   h: 7.4,  d: 8.5,  face: 'south', style: 'gable',  mapColor: '#ffd166', wall: '#a46c4c', roof: '#5c6770', sign: 'BAHAY REYES #14',       action: '🚪 Pumasok sa Bahay (Cook / Reno / Sleep)' },
  { id: 'panaderia',  name: "Aling Vicky's Panaderia", x: -47,  z: -23, w: 9.5,  h: 5.6,  d: 7.5,  face: 'south', style: 'gable',  mapColor: '#fbbf24', wall: '#f5d0a9', roof: '#c8553d', sign: 'PANADERIA · PANDESAL', action: 'Bumili ng Mainit na Tinapay!' },
  { id: 'sarisari',   name: "Aling Nena's Sari-Sari",  x: -31,  z: -23, w: 10,   h: 5.8,  d: 7.5,  face: 'south', style: 'flat',   mapColor: '#c084fc', wall: '#2b9348', roof: '#d90429', sign: 'ALING NENA SARI-SARI',  action: 'Bumili kay Aling Nena' },
  { id: 'ihaw',       name: "Kuya Boy's Ihaw-Ihaw",    x: -16,  z: -21, w: 5.5,  h: 3.6,  d: 4.5,  face: 'south', style: 'stall',  mapColor: '#ff922b', wall: '#b5651d', roof: '#e63946', sign: 'IHAW-IHAW · ISAW',      action: 'Grill Mini-Game (₱160-₱260) o Bili Isaw' },
  { id: 'lrt',        name: 'LRT-2 MALIGAYA STATION',  x: 0,    z: -25, w: 11,   h: 8.6,  d: 7.0,  face: 'south', style: 'lrt',    mapColor: '#38bdf8', wall: '#cbd5e1', roof: '#0284c7', sign: 'LRT-2 MALIGAYA STN',    action: '🚆 LRT-2 to Makati CBD (₱25) · Baguio Bus (₱700) · Konduktor!' },
  { id: 'karinderya', name: "Aling Bebang Karinderya", x: 18,   z: -23, w: 12,   h: 6.2,  d: 8.0,  face: 'south', style: 'gable',  mapColor: '#ff922b', wall: '#e09f3e', roof: '#9e2a2b', sign: 'KARINDERYA UNLI RICE',  action: 'Kumain o Part-Time Shift (₱180-₱300)' },
  { id: 'barber',     name: "Kuya Jun's Barbershop",   x: 34,   z: -23, w: 8.5,  h: 5.4,  d: 7.0,  face: 'south', style: 'flat',   mapColor: '#38bdf8', wall: '#e2e8f0', roof: '#1d4ed8', sign: 'BARBERSHOP · GUPIT ₱50',action: 'Magpagupit (₱35–₱80 · +Saya)' },
  { id: 'comshop',    name: 'Tropa Piso-Net Comshop',  x: 49,   z: -23, w: 11,   h: 6.4,  d: 8.0,  face: 'south', style: 'flat',   mapColor: '#ff922b', wall: '#1d2d44', roof: '#3a86ff', sign: 'TROPA PISO-NET 24H',    action: 'Encoding Gig (₱220-₱340) o Online Research' },
  { id: 'ukay',       name: "Aling Lorna's Ukay-Ukay", x: 66,   z: -23, w: 10,   h: 5.6,  d: 7.5,  face: 'south', style: 'gable',  mapColor: '#c084fc', wall: '#9d4edd', roof: '#ff9f1c', sign: 'UKAY-UKAY · PALENGKE',  action: 'Bumili ng 3D Outfits & Accessories!' },

  // MID-TOWN PLAZA, PALENGKE, YOUR BUSINESS LOT & SUPERMALL (Z = +10)
  { id: 'palengke',   name: 'Palengke & Night Market', x: -64,  z: 10,  w: 14,   h: 5.6,  d: 9.0,  face: 'north', style: 'market', mapColor: '#f59e0b', wall: '#fed7aa', roof: '#ea580c', sign: 'PALENGKE · NIGHT MARKET', action: 'Raw Ingredients / Tawad / Night Perya!' },
  { id: 'barangay',   name: 'Barangay Maligaya Hall',  x: -44,  z: 10,  w: 12,   h: 7.0,  d: 8.5,  face: 'north', style: 'civic',  mapColor: '#38d9a9', wall: '#f4e4c1', roof: '#1d3557', sign: 'BARANGAY MALIGAYA',     action: 'Stipend / Typhoon Rescue / Town Projects!' },
  { id: 'videoke',    name: 'Kanto Rhythm Videoke',    x: -26,  z: 8,   w: 5.8,  h: 4.4,  d: 4.5,  face: 'north', style: 'stall',  mapColor: '#f06595', wall: '#e63946', roof: '#ffd166', sign: 'RHYTHM VIDEOKE ₱5',     action: '🎤 Play 4-Lane Rhythm Videoke (Win Tips!)' },
  { id: 'mybiz',      name: "Jun-Jun's Business Lot",  x: 19.2, z: 10,  w: 7.5,  h: 4.6,  d: 6.0,  face: 'north', style: 'biz',    mapColor: '#ffd166', wall: '#fef08a', roof: '#0ea5e9', sign: 'FOR RENT · YOUR BIZ',   action: '🧋 Open / Upgrade Your Milk Tea & Siomai Biz!' },
  { id: 'junkshop',   name: "Mang Tony Bike & Junk",   x: 31,   z: 10,  w: 9.5,  h: 5.4,  d: 7.5,  face: 'north', style: 'flat',   mapColor: '#94a3b8', wall: '#6c757d', roof: '#343a40', sign: 'BIKES · E-BIKE · JUNK', action: 'Bumili ng 3D Bike/E-Bike o Ibenta Kalakal' },
  { id: 'clinic',     name: 'Barangay Health Center',  x: 45.5, z: 10,  w: 10.5, h: 6.0,  d: 7.5,  face: 'north', style: 'civic',  mapColor: '#38d9a9', wall: '#f8f9fa', roof: '#20c997', sign: 'HEALTH CENTER · BOTIKA',action: 'Health Check / Vitamins / Volunteer' },
  { id: 'mall',       name: 'MALIGAYA SUPERMALL',      x: 67,   z: 11,  w: 20,   h: 10.2, d: 13,   face: 'north', style: 'mall',   mapColor: '#38bdf8', wall: '#dbeafe', roof: '#1e3a8a', sign: 'MALIGAYA SUPERMALL',    action: '🚪 Pumasok sa Loob ng 3D Supermall!' },

  // DEEP SOUTH DISTRICT (Z = +40)
  { id: 'bilyaran',   name: 'Kanto Bilyaran (3D Pool)',x: -38,  z: 40,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#10b981', wall: '#065f46', roof: '#047857', sign: 'KANTO BILYARAN · POOL', action: '🎱 Play 3-Ball Pool Match (Win ₱120–₱300!)' },
  { id: 'church',     name: 'Simbahan ng San Isidro',  x: -20,  z: 41,  w: 20,   h: 11.4, d: 13.5, face: 'north', style: 'church', mapColor: '#38d9a9', wall: '#e8d6b8', roof: '#9a3412', sign: 'SIMBAHAN SAN ISIDRO',   action: '🚪 Pumasok sa Simbahan (Altar, Kandila & Simbang Gabi!)' },
  { id: 'sanglaan',   name: 'Maligaya Sanglaan & Bank',x: 22,   z: 39,  w: 11,   h: 6.2,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#c084fc', wall: '#fbbf24', roof: '#1e3a8a', sign: 'SANGLAAN · MICRO-LOAN', action: 'Safe Savings / Emergency ₱300 Loan' },
  { id: 'pamantasan', name: 'Pamantasan ng Bayan',     x: 52,   z: 40,  w: 20,   h: 10.0, d: 11,   face: 'north', style: 'civic',  mapColor: '#4dabf7', wall: '#e9d8a6', roof: '#7f1d1d', sign: 'PAMANTASAN NG BAYAN',   action: '🚪 Pumasok sa 3D Classroom & Library!' },

  // 5 MEGA BARANGAY BUILDINGS
  { id: 'perya',      name: 'Barangay Perya Carnival', x: 78,   z: 38,  w: 11,   h: 5.4,  d: 8.5,  face: 'north', style: 'stall',  mapColor: '#e879f9', wall: '#7e22ce', roof: '#facc15', sign: 'PERYA · COLOR GAME',    action: '🎡 Perya Color Game Dice & Fiesta Rides!' },
  { id: 'carwash',    name: "Mang Ramon Car Wash",     x: -78,  z: 38,  w: 11,   h: 5.6,  d: 8.5,  face: 'north', style: 'flat',   mapColor: '#38bdf8', wall: '#0369a1', roof: '#facc15', sign: 'CAR WASH · VULCANIZING',action: '🚿 Jeepney Car Wash Rush & Bike Speed Tune-Up!' },
  { id: 'halohalo',   name: "Aling Celia's Halo-Halo", x: -18,  z: 16,  w: 6.2,  h: 4.2,  d: 5.0,  face: 'south', style: 'stall',  mapColor: '#c084fc', wall: '#f3e8ff', roof: '#9333ea', sign: 'HALO-HALO SPECIAL',     action: '🍧 Halo-Halo Assembly Rush & Cooling Dessert!' },
  { id: 'labada',     name: 'Tubig & Labada Express',  x: 42,   z: 75,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#0ea5e9', wall: '#e0f2fe', roof: '#0284c7', sign: 'TUBIG & LABADA EXPRESS',action: '💧 Fresh Laundry Buff & 5-Gallon Water Hustle!' },
  { id: 'petshop',    name: 'Maligaya Pet Shop & Vet', x: -42,  z: 75,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'gable',  mapColor: '#34d399', wall: '#fef3c7', roof: '#059669', sign: 'MALIGAYA PET SHOP',     action: '🐾 Upgrade Bantay & Adopt Muning the Cat!' }
];

export const MALL_STALLS = [
  { id: 'bidabee',   name: '🍗 Bida-Bee Fastfood',    x: -11, z: -13, w: 9, d: 5, color: 0xe63946, sign: 'BIDA-BEE FASTFOOD',  action: 'Bumili ng Chickenjoy / Spaghetti!' },
  { id: 'bookstore', name: '📚 Bayani Bookstore',     x: 11,  z: -13, w: 9, d: 5, color: 0x2563eb, sign: 'BAYANI BOOKSTORE',   action: 'Bumili ng Scientific Calc & Reviewers!' },
  { id: 'arcade',    name: '🎮 Quantum Mall Arcade',  x: -13, z: 2,   w: 6, d: 8, color: 0x9333ea, sign: 'QUANTUM ARCADE',     action: 'Maglaro sa Arcade (₱25 · Win Prizes!)' },
  { id: 'supermart', name: '🛒 Maligaya Supermart',   x: 13,  z: 2,   w: 6, d: 8, color: 0x16a34a, sign: 'SUPERMART GROCERY',  action: 'Groceries, Raw Ingredients & Gear!' },
  { id: 'mallexit',  name: '🚪 Exit to Barangay Town',x: 0,   z: 17.5,w: 8, d: 2, color: 0x38bdf8, sign: 'EXIT TO TOWN',       action: 'Lumabas pabalik sa Maligaya Crossing' }
];

export const BAHAY_SPOTS = [
  { id: 'bed',      x: -7, z: -6, label: '🛏️ Matulog (Next Day 6:30 AM)' },
  { id: 'desk',     x: 7,  z: -6, label: '📖 Study Desk / Home PC (Study or Work!)' },
  { id: 'stove',    x: -7, z: 3,  label: '🍳 Home Kitchen (FREE Home-Cooked Meals!)' },
  { id: 'nanay_in', x: 5,  z: 3,  label: '👩🏽 Nanay Rosa (Bills / Home Renovations / Hearts)' },
  { id: 'exit_home',x: 0,  z: 9.2,label: '🚪 Lumabas sa Kalye Maligaya' }
];

export const CAMPUS_SPOTS = [
  { id: 'prof',       x: 0,  z: -10, label: '👨‍🏫 Prof. Santos (Class / Finals / Career Path)' },
  { id: 'bea_in',     x: -9, z: -2,  label: '👩🏻‍🎓 Ate Bea (Study Together / Hearts)' },
  { id: 'library_in', x: 10, z: -2,  label: '📚 Aircon Library Bookshelves (Quiet Study)' },
  { id: 'shady_guy',  x: -10,z: 6,   label: '🕶️ Shady Classmate (Temptation: Kodigo?)' },
  { id: 'exit_campus',x: 0,  z: 11.2,label: '🚪 Lumabas pabalik sa Maligaya Crossing' }
];

export const CBD_SPOTS = [
  { id: 'cbd_lrt',    x: 0,   z: 18,  label: '🚆 Ride LRT-2 Back to Maligaya Crossing (₱25)' },
  { id: 'cbd_bpo',    x: -16, z: -8,  label: '🎧 BPO Call Center Tower (Night Shift: ₱380–₱560!)' },
  { id: 'cbd_review', x: 16,  z: -8,  label: '📚 Recto Review Center (+35% Aral Intensive · ₱60)' },
  { id: 'cbd_cinema', x: -16, z: 8,   label: '🎬 Makati Cineplex (Movie / Date with Ate Bea!)' },
  { id: 'cbd_condo',  x: 16,  z: 8,   label: '🏙️ Makati Studio Condo (Rent ₱1,800 / Sleep!)' },
  { id: 'cbd_kyle',   x: 0,   z: -4,  label: '🕶️ Rival "Conyo Kyle" (Quiz & SK Election Duel!)' }
];

export const CHURCH_SPOTS = [
  { id: 'church_altar',  x: 0,   z: -12.5, label: '⛪ Main Retablo Altar (Sunday Mass, Pray & Simbang Gabi)' },
  { id: 'church_candle', x: -9,  z: -6,    label: '🕯️ Votive Candle Stand (Sindi ng Kandila · ₱10)' },
  { id: 'church_padre',  x: 9,   z: -6,    label: '👨‍🦳 Padre Tomas (Blessing, Bibingka & Ber-Months!)' },
  { id: 'exit_church',   x: 0,   z: 14.5,  label: '🚪 Lumabas pabalik sa Maligaya Crossing' }
];

export const BAGUIO_SPOTS = [
  { id: 'bag_bus',    x: 0,   z: 16,  label: '🚌 Ride Provincial Bus Back to Manila (FREE Return)' },
  { id: 'bag_stall',  x: -12, z: -6,  label: '🍓 Baguio Strawberry & Pasalubong Stall' },
  { id: 'bag_lake',   x: 0,   z: -2,  label: '🚣 Burnham Lake Boat Ride (+45 Saya · ₱60)' },
  { id: 'bag_ukay',   x: 12,  z: -6,  label: '🧥 Baguio Night Ukay-Ukay (Rare Jacket & Boost!)' }
];

// Inner room safe bounds for smooth interior camera wall-avoidance (strict on solid L/R/Back walls; open dollhouse South view)
export const INTERIOR_CAM_BOUNDS = {
  bahay:  { minX: -10.3, maxX: 10.3, minZ: -9.3,  maxZ: 18.0, maxY: 9.0 },
  mall:   { minX: -19.2, maxX: 19.2, minZ: -19.2, maxZ: 28.0, maxY: 12.5 },
  campus: { minX: -13.3, maxX: 13.3, minZ: -11.3, maxZ: 22.0, maxY: 10.0 },
  church: { minX: -12.3, maxX: 12.3, minZ: -15.3, maxZ: 27.0, maxY: 11.8 }
};

export const QUIZ_BANK = [
  { q: 'Sino ang pambansang bayani ng Pilipinas na sumulat ng Noli Me Tangere?', opts: ['Andres Bonifacio', 'Jose Rizal', 'Apolinario Mabini', 'Marcelo H. del Pilar'], ans: 1 },
  { q: 'Anong taon idineklara ang Kasarinlan ng Pilipinas sa Kawit, Cavite?', opts: ['1896', '1898', '1901', '1946'], ans: 1 },
  { q: 'Ano ang pinakamahabang ilog sa Pilipinas?', opts: ['Pasig River', 'Agusan River', 'Cagayan River', 'Pampanga River'], ans: 2 },
  { q: 'Aling batas ang nagbibigay ng libreng matrikula sa State Universities (SUCs)?', opts: ['RA 10931', 'RA 9003', 'RA 1425', 'RA 7610'], ans: 0 },
  { q: 'Ano ang tawag sa tradisyunal na pagtutulungan ng magkakapitbahay?', opts: ['Harana', 'Bayanihan', 'Moro-Moro', 'Kundiman'], ans: 1 },
  { q: 'Saang rehiyon matatagpuan ang Chocolate Hills?', opts: ['Ilocos', 'Bicol', 'Central Visayas (Bohol)', 'Davao'], ans: 2 },
  { q: 'Sino ang kilalang "Utak ng Katipunan"?', opts: ['Emilio Jacinto', 'Antonio Luna', 'Gregorio del Pilar', 'Melchora Aquino'], ans: 0 },
  { q: 'Aling bulkan sa Albay ang may perpektong hugis-kono?', opts: ['Taal', 'Pinatubo', 'Mayon Volcano', 'Mt. Apo'], ans: 2 },
  { q: 'Ilang taon ang termino ng Pangulo sa 1987 Konstitusyon?', opts: ['4 na taon', '5 taon', '6 na taon', '8 taon'], ans: 2 }
];

export const TYPING_WORDS = [
  'ISKOLAR', 'DISKARTE', 'JEEPNEY', 'PANDESAL', 'SINIGANG', 'MERALCO', 'TUITION',
  'BARANGAY', 'BAYANIHAN', 'KARINDERYA', 'PANGARAP', 'TAHOOO', 'PAMANTASAN',
  'SUPERMALL', 'PALENGKE', 'VIDEOKE', 'SKYTRAIN', 'MALIGAYA', 'SAMPAGUITA'
];

export const KARINDERYA_DISHES = [
  { id: 'adobo',    label: '🍛 Pork Adobo',   key: '1' },
  { id: 'sinigang', label: '🍲 Sinigang',     key: '2' },
  { id: 'sisig',    label: '🍳 Sizzling Sisig', key: '3' },
  { id: 'lugaw',    label: '🥣 Special Lugaw', key: '4' }
];
