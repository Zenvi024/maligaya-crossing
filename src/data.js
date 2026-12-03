// =========================================================================
// MALIGAYA CROSSING — STATIC GAME DATA & WORLD DEFINITIONS (v20 BUKID EDITION)
// =========================================================================

export const GAME_TITLE = 'Maligaya Crossing - Philippines Simulator';
export const STORAGE_PREFIX = 'baon_master3d_';

export const TOWN_MIN_X = -225;
export const TOWN_MAX_X = 225;
export const TOWN_MIN_Z = -42;
export const TOWN_MAX_Z = 148;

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

// =========================================================================
// BACKYARD HOMESTEAD FARMING, ORCHARD, LIVESTOCK, ARTISAN, FISH & BUGS
// =========================================================================

export const CROPS = {
  kangkong: { id: 'kangkong', name: 'Kangkong',      icon: '🥬', seedPrice: 12, sellPrice: 36,  growDays: 1, color: 0x22c55e, fruitColor: 0x4ade80, desc: 'Fast 1-day leafy green! Great for Sinigang.' },
  pechay:   { id: 'pechay',   name: 'Pechay',        icon: '🥗', seedPrice: 15, sellPrice: 44,  growDays: 1, color: 0x16a34a, fruitColor: 0x86efac, desc: 'Crisp 1-day backyard bok choy.' },
  kamatis:  { id: 'kamatis',  name: 'Kamatis',       icon: '🍅', seedPrice: 22, sellPrice: 68,  growDays: 2, color: 0x15803d, fruitColor: 0xef4444, desc: 'Juicy 2-day Filipino tomatoes! Neighbors love it.' },
  talong:   { id: 'talong',   name: 'Talong',        icon: '🍆', seedPrice: 25, sellPrice: 78,  growDays: 2, color: 0x166534, fruitColor: 0x9333ea, desc: '2-day glossy purple eggplant — Tortang Talong!' },
  sitaw:    { id: 'sitaw',    name: 'Sitaw',         icon: '🫛', seedPrice: 20, sellPrice: 62,  growDays: 2, color: 0x15803d, fruitColor: 0x84cc16, desc: '2-day string beans for Adobong Sitaw & Pinakbet.' },
  okra:     { id: 'okra',     name: 'Okra',          icon: '🌿', seedPrice: 24, sellPrice: 72,  growDays: 2, color: 0x22c55e, fruitColor: 0xa3e635, desc: '2-day hardy backyard pods.' },
  sili:     { id: 'sili',     name: 'Siling Labuyo', icon: '🌶️', seedPrice: 30, sellPrice: 98,  growDays: 2, color: 0x166534, fruitColor: 0xdc2626, desc: 'Fiery 2-day chili peppers — high Palengke price!' },
  ampalaya: { id: 'ampalaya', name: 'Ampalaya',      icon: '🥒', seedPrice: 32, sellPrice: 105, growDays: 3, color: 0x14532d, fruitColor: 0x4d7c0f, desc: '3-day healthy bitter gourd.' },
  kalabasa: { id: 'kalabasa', name: 'Kalabasa',      icon: '🎃', seedPrice: 40, sellPrice: 145, growDays: 3, color: 0x15803d, fruitColor: 0xf97316, desc: 'Giant 3-day golden squash! Bagsakan favorite!' },
  ube:      { id: 'ube',      name: 'Baguio Ube',    icon: '🍠', seedPrice: 55, sellPrice: 210, growDays: 3, color: 0x166534, fruitColor: 0x7e22ce, desc: 'Premium 3-day purple yam — Lola Caring pays top ₱!' },
  // Endgame Mythic Greenhouse Crops (require Bamboo Shade Greenhouse!)
  benguet_berry:  { id: 'benguet_berry',  name: 'Benguet Strawberry', icon: '🍓', seedPrice: 95,  sellPrice: 360, growDays: 3, mythic: true, color: 0x15803d, fruitColor: 0xf43f5e, desc: '✨ MYTHIC! La Trinidad jewel — sells ₱360!' },
  queen_pine:     { id: 'queen_pine',     name: 'Queen Pineapple',    icon: '🍍', seedPrice: 110, sellPrice: 420, growDays: 3, mythic: true, color: 0x166534, fruitColor: 0xfacc15, desc: '✨ MYTHIC! Camarines Norte golden crown!' },
  giant_kalabasa: { id: 'giant_kalabasa', name: 'Giant Gold Kalabasa',icon: '👑', seedPrice: 130, sellPrice: 510, growDays: 4, mythic: true, color: 0x14532d, fruitColor: 0xf59e0b, desc: '✨ MYTHIC! Champion heirloom squash — ₱510!' },
  golden_mangga:  { id: 'golden_mangga',  name: 'Guimaras Gold Melon',icon: '🌟', seedPrice: 150, sellPrice: 620, growDays: 4, mythic: true, color: 0x15803d, fruitColor: 0xfde047, desc: '✨ MYTHIC! Radiant golden Philippine melon — ₱620!' }
};

export const FRUIT_TREES = {
  calamansi: { id: 'calamansi', name: 'Calamansi Tree', icon: '🍋', price: 140, growDays: 2, regrowDays: 2, fruitPrice: 55,  fruitColor: 0x84cc16, leafColor: 0x15803d, desc: 'Compact citrus tree! Yields tangy Calamansi every 2 days.' },
  mangga:    { id: 'mangga',    name: 'Mangga Tree',    icon: '🥭', price: 240, growDays: 3, regrowDays: 2, fruitPrice: 95,  fruitColor: 0xfacc15, leafColor: 0x166534, desc: 'Sweet Philippine Golden Mangoes every 2 days!' },
  saging:    { id: 'saging',    name: 'Saging Saba',    icon: '🍌', price: 160, growDays: 2, regrowDays: 2, fruitPrice: 65,  fruitColor: 0xfde047, leafColor: 0x22c55e, desc: 'Lush banana grove! Great for Banana Cue artisan cart.' },
  papaya:    { id: 'papaya',    name: 'Papaya Tree',    icon: '🍈', price: 180, growDays: 2, regrowDays: 2, fruitPrice: 75,  fruitColor: 0xfb923c, leafColor: 0x16a34a, desc: 'Sweet backyard Papaya — craft into Atchara pickles!' },
  buko:      { id: 'buko',      name: 'Buko Palm',      icon: '🥥', price: 220, growDays: 3, regrowDays: 2, fruitPrice: 90,  fruitColor: 0x65a30d, leafColor: 0x14532d, desc: 'Tall coconut palm! Kuya Elmer pays bonus for Buko!' }
};

export const LIVESTOCK_TYPES = {
  manok:   { id: 'manok',   name: 'Native Manok (Sisiw → Hen)', icon: '🐔', price: 120, adultDays: 2, reqUpgrade: 'coop',    produceId: 'farm_egg',      produceName: 'Fresh Native Egg', produceIcon: '🥚', sellValue: 45,  hogSellValue: 0,   desc: 'Hatches from Sisiw/Egg into a laying hen! Daily Fresh Native Eggs.' },
  itik:    { id: 'itik',    name: 'Backyard Itik (Duckling)',   icon: '🦆', price: 160, adultDays: 2, reqUpgrade: 'pond',    produceId: 'duck_egg',      produceName: 'Fresh Duck Egg',   produceIcon: '🥚', sellValue: 62,  hogSellValue: 0,   desc: 'Swims in your Duck Pond! Lays Duck Eggs for Balut & Salted Eggs.' },
  baboy:   { id: 'baboy',   name: 'Cute Biik (Piglet → Hog)',   icon: '🐷', price: 280, adultDays: 3, reqUpgrade: 'pigpen',  produceId: 'farm_truffle',  produceName: 'Organic Compost',  produceIcon: '🌱', sellValue: 40,  hogSellValue: 920, desc: 'Feed & bathe daily! Grows into a Prize Barangay Hog (worth ₱920+!).' },
  kambing: { id: 'kambing', name: 'Dairy Kambing (Goat)',       icon: '🐐', price: 360, adultDays: 2, reqUpgrade: 'pasture', produceId: 'goat_milk',     produceName: 'Fresh Goat Milk',  produceIcon: '🥛', sellValue: 115, hogSellValue: 0,   desc: 'Gentle backyard goat producing rich daily Fresh Milk!' },
  kalabaw: { id: 'kalabaw', name: 'Mini Kalabaw (Carabao)',     icon: '🐃', price: 650, adultDays: 2, reqUpgrade: 'pasture', produceId: 'carabao_milk',  produceName: 'Kesong Puti Milk', produceIcon: '🧀', sellValue: 175, hogSellValue: 0,   desc: 'Beloved PH farm icon! Gives +25% bonus crop sell value + Kesong Puti Milk!' }
};

export const ARTISAN_RECIPES = [
  { id: 'art_salted_egg', name: '🧂 Itlog na Maalat (Salted Egg)', icon: '🥚', req: { duck_egg: 1 },            outId: 'salted_egg',       sellPrice: 135, desc: 'Cure 1 Duck Egg in red brine -> sells for ₱135!' },
  { id: 'art_atchara',    name: '🫙 Jar of Pinoy Atchara',         icon: '🫙', req: { tree_papaya: 1 },         outId: 'atchara_jar',      sellPrice: 165, desc: 'Pickle 1 Backyard Papaya -> sells for ₱165!' },
  { id: 'art_calamansi',  name: '🍋 Bottled Calamansi Cooler',     icon: '🧃', req: { tree_calamansi: 1 },      outId: 'calamansi_bottle', sellPrice: 120, desc: 'Press 1 Calamansi harvest -> sells for ₱120 (or drink +45 Lakas)!' },
  { id: 'art_bananacue',  name: '🍢 Caramelized Banana Cue',       icon: '🍢', req: { tree_saging: 1 },         outId: 'bananacue_pack',   sellPrice: 140, desc: 'Glaze 1 Saba Banana -> sells for ₱140 (or eat +55 Gutom)!' },
  { id: 'art_ubehalaya',  name: '🟣 Special Ube Halaya Jar',       icon: '🟣', req: { crop_ube: 1 },            outId: 'ube_halaya',       sellPrice: 360, desc: 'Slow-cook 1 Baguio Ube -> luxury ₱360 delicacy!' },
  { id: 'art_compost',    name: '🌱 Organic Super Fertilizer (×3)',icon: '🌱', req: { raw_veg: 1 },             outId: 'fertilizer',       sellPrice: 25,  qty: 3, desc: 'Turn 1 Gulay into 3 Organic Fertilizers for Star-Quality crops!' },
  // Endgame Aging Barrel Artisan Goods
  { id: 'art_keso',       name: '🧀 Aged Laguna Kesong Puti',      icon: '🧀', req: { carabao_milk: 1 },        outId: 'kesong_puti',      sellPrice: 440, desc: 'Barrel-age 1 Carabao Milk -> gourmet ₱440 white cheese!' },
  { id: 'art_bagoong',    name: '🫙 Gourmet Sauteed Bagoong',      icon: '🫙', req: { crop_sili: 1, fish_biya: 1 }, outId: 'aged_bagoong', sellPrice: 390, desc: 'Ferment 1 Sili + 1 Creek Biya -> luxury ₱390 jar!' },
  { id: 'art_suka',       name: '🍾 Artisanal Sukang Iloko',       icon: '🍾', req: { tree_buko: 1, crop_sili: 1 }, outId: 'sukang_iloko', sellPrice: 420, desc: 'Barrel-age 1 Buko + 1 Sili -> prized ₱420 spiced vinegar!' }
];

export const YARD_DECOR_ITEMS = [
  { id: 'gumamela_pot',  name: '🌺 Gumamela Terracotta Planter', price: 95,  icon: '🌺', desc: 'Bright crimson hibiscus planters flanking your yard & farm!' },
  { id: 'boug_arch',     name: '🌸 Bougainvillea Garden Arch',   price: 220, icon: '🌸', desc: 'Lush magenta-flowered bamboo archway over your path!' },
  { id: 'capiz_lantern', name: '🏮 Capiz Shell Garden Lanterns', price: 160, icon: '🏮', desc: 'Warm glowing Filipino capiz lanterns lighting your yard at dusk!' },
  { id: 'papag_bench',   name: '🪑 Classic Kawayan Papag Bench', price: 140, icon: '🪑', desc: 'Cozy bamboo daybed for afternoon merienda & chismis!' },
  { id: 'koi_pond',      name: '🐟 Mini Stone Koi Pond',         price: 340, icon: '🐟', desc: 'Tranquil backyard garden koi pond with lily pads!' },
  { id: 'garden_swing',  name: '🌿 Wooden Porch Swing',          price: 260, icon: '🌿', desc: 'Charming wooden swing overlooking your veggie beds!' },
  { id: 'birdhouse',     name: '🐦 Painted Maya Birdhouse Post', price: 110, icon: '🐦', desc: 'Invites cheerful neighborhood maya birds to your garden!' },
  { id: 'fairy_lights',  name: '✨ Fiesta Garden Fairy Lights',  price: 280, icon: '✨', desc: 'Crisscrossing warm string lights across your entire farm!' }
];

// 6 Placeable 3D Interior Furniture Sets inside Bahay ni Nanay #14!
export const HOME_DECOR_ITEMS = [
  { id: 'capiz_chandy', name: '🏮 Capiz Shell Chandelier',    price: 380, icon: '🏮', desc: 'Warm glowing heritage chandelier hanging above your dining room!' },
  { id: 'home_aqua',    name: '🐠 Sala Tropical Aquarium',    price: 520, icon: '🐠', desc: 'Illuminated 3D glass fish tank inside Bahay ni Nanay!' },
  { id: 'home_arcade',  name: '🕹️ Retro Arcade Cabinet',      price: 680, icon: '🕹️', desc: 'Classic pixel cabinet in your living room! +10 morning Saya!' },
  { id: 'banig_rug',    name: '🧶 Handwoven Samar Banig Rug', price: 240, icon: '🧶', desc: 'Colorful woven Filipino floor mat brightening your sala!' },
  { id: 'indoor_palms', name: '🪴 Potted Monstera & Palms',   price: 290, icon: '🪴', desc: 'Lush tropical indoor greenery in all 4 corners of Bahay!' },
  { id: 'home_videoke', name: '🎤 Home Platinum Videoke Set', price: 750, icon: '🎤', desc: 'Sing FREE Rhythm Videoke right inside Bahay ni Nanay!' }
];

// 6 Diggable Pinoy Heritage Artifacts & Fossils (Animal Crossing Shovel Dig Spots!)
export const HERITAGE_ARTIFACTS = [
  { id: 'galleon_coin',     name: 'Spanish Galleon Coin',     icon: '🪙', price: 210, rarity: 'Uncommon',  color: 0xfacc15, desc: '17th-century Manila-Acapulco silver coin unearthed in Maligaya!' },
  { id: 'banga_pot',        name: 'Antique Clay Banga',       icon: '🏺', price: 185, rarity: 'Common',    color: 0xc2410c, desc: 'Pre-colonial earthenware water jar preserved beneath the soil.' },
  { id: 'stegodon_tusk',    name: 'Prehistoric Stegodon Tusk',icon: '🦴', price: 420, rarity: 'Legendary', color: 0xf8fafc, desc: 'Ice-Age Philippine dwarf elephant fossil — Museum crown jewel!' },
  { id: 'golden_agimat',    name: 'Golden Agimat Medallion',  icon: '✨', price: 340, rarity: 'Rare',      color: 0xf59e0b, desc: 'Intricate antique brass talisman engraved with Baybayin script!' },
  { id: 'capiz_reliquary',  name: 'Mother-of-Pearl Reliquary',icon: '🐚', price: 265, rarity: 'Uncommon',  color: 0xe0f2fe, desc: 'Lustrous heirloom shell craft from old Luzon artisans.' },
  { id: 'cordillera_weave', name: 'Cordillera Heirloom Loom', icon: '🧶', price: 310, rarity: 'Rare',      color: 0xdc2626, desc: 'Vibrant mountain weaving treasured across Baguio & Benguet!' }
];

// 5 Visible 3D Town Master Plan Mega-Projects (Unlocked after Barangay Election Victory!)
export const MASTER_PLAN_PROJECTS = [
  { id: 'fiesta_stage', name: '🎤 Barangay Fiesta Concert Stage', price: 1800, desc: 'Builds an illuminated 3D OPM stage in Plaza Maligaya! (+8 Karma)' },
  { id: 'food_park',    name: '🏮 Maligaya Night Food Park',      price: 2100, desc: 'Adds a string-lit streetfood gazebo court beside Plaza! (+8 Karma)' },
  { id: 'cobble_plaza', name: '🌺 Heritage Cobblestone Plaza',    price: 1600, desc: 'Upgrades Plaza aprons with ornate floral urns & benches! (+6 Karma)' },
  { id: 'ejeep_fleet',  name: '⚡ Modern Solar E-Jeepney Fleet',  price: 2400, desc: 'Upgrades passing jeepneys into sleek solar-roofed E-Jeeps! (+10 Karma)' },
  { id: 'golden_arch',  name: '🏛️ Golden Maligaya Welcome Arches',price: 2200, desc: 'Transforms both town welcome arches into gleaming gold! (+8 Karma)' }
];

export const VEHICLE_COLORS = [
  { id: 'chrome', name: 'Stainless Chrome', hex: 0xdbeafe },
  { id: 'red',    name: 'Fiesta Red',       hex: 0xdc2626 },
  { id: 'emerald',name: 'Cordillera Green', hex: 0x15803d },
  { id: 'royal',  name: 'Manila Royal Blue',hex: 0x1d4ed8 },
  { id: 'gold',   name: 'Golden Sunset',    hex: 0xeab308 }
];

export const PET_ACCESSORIES = [
  { id: 'bandana',   name: '🔴 Fiesta Red Bandana', price: 120, desc: 'Stylish Pinoy fiesta neckerchief for Bantay & Muning!' },
  { id: 'mini_buri', name: '👒 Tiny Buri Sun Hat',  price: 180, desc: 'Adorable miniature farmer hat for your pets!' },
  { id: 'gold_bow',  name: '🎀 Golden Bowtie',      price: 220, desc: 'Fancy Sunday mass & Handaan bowtie!' }
];

export function getActiveFestival(day, berMonths) {
  if (berMonths || day % 10 === 0) return { id: 'pasko', name: '🎄 Pasko & Media Noche Fireworks!', icon: '🎄', color: '#facc15' };
  if (day % 7 === 0) return { id: 'bagsakan', name: '🏆 Sunday Barangay Bagsakan Contest!', icon: '🏆', color: '#4ade80' };
  if (day % 10 === 3) return { id: 'panagbenga', name: '🌸 Panagbenga Flower Petal Parade!', icon: '🌸', color: '#f472b6' };
  if (day % 10 === 6) return { id: 'lanterns', name: '🏮 Flores de Mayo Sky-Lantern Night!', icon: '🏮', color: '#fb923c' };
  return null;
}

export const FISH_SPECIES = [
  { id: 'tilapia',    name: 'Tilapia',        icon: '🐟', price: 55,  rarity: 'Common',    weight: 34, color: 0x94a3b8, desc: 'Classic freshwater favorite in Maligaya Creek!' },
  { id: 'biya',       name: 'Biya (Goby)',    icon: '🐠', price: 45,  rarity: 'Common',    weight: 26, color: 0xd6b27a, desc: 'Little creekbottom fish, crispy when fried!' },
  { id: 'hito',       name: 'Hito (Catfish)', icon: '🐡', price: 95,  rarity: 'Uncommon',  weight: 18, color: 0x475569, desc: 'Whiskered creek catfish — delicious Inihaw na Hito!' },
  { id: 'dalag',      name: 'Dalag (Mudfish)',icon: '🐟', price: 120, rarity: 'Uncommon',  weight: 12, color: 0x3f6212, desc: 'Elusive Filipino mudfish hiding near creek reeds!' },
  { id: 'bangus',     name: 'Silver Bangus',  icon: '🐠', price: 155, rarity: 'Rare',      weight: 7,  color: 0xe2e8f0, desc: 'Prized Philippine Milkfish — huge Palengke payout!' },
  { id: 'golden_koi', name: 'Golden Creek Koi',icon:'✨', price: 320, rarity: 'Legendary', weight: 3,  color: 0xfacc15, desc: 'Mythical golden fish of Maligaya Creek! Museum centerpiece!' }
];

export const BUG_SPECIES = [
  { id: 'paruparo',  name: 'Monarch Paruparo', icon: '🦋', price: 45,  rarity: 'Common',   time: 'day',   color: 0xfb923c, desc: 'Bright orange butterfly fluttering around Plaza flowers.' },
  { id: 'dilaw',     name: 'Dilaw Butterfly',  icon: '🦋', price: 55,  rarity: 'Common',   time: 'day',   color: 0xfacc15, desc: 'Sunny yellow garden butterfly loved by kids.' },
  { id: 'tutubi',    name: 'Emerald Tutubi',   icon: '🪰', price: 85,  rarity: 'Uncommon', time: 'day',   color: 0x38bdf8, desc: 'Zippy blue-green dragonfly skimming Maligaya Creek!' },
  { id: 'alitaptap', name: 'Golden Alitaptap', icon: '✨', price: 130, rarity: 'Rare',     time: 'night', color: 0xd9f99d, desc: 'Glowing firefly seen only after sunset near gardens & creek!' },
  { id: 'salagubang',name: 'Atlas Salagubang', icon: '🪲', price: 175, rarity: 'Rare',     time: 'any',   color: 0x92400e, desc: 'Shiny Filipino June beetle resting near mango & acacia trees!' }
];

export const FARM_REQUEST_POOL = [
  { id: 'req_kamatis', npc: 'Nanay Rosa',    avatar: '👩🏽', reqId: 'crop_kamatis',   qty: 2, reward: 220, heart: 'nanay',     text: 'Jun-Jun, may 2 sariwang Kamatis ka ba sa bukid? Pang-Sinigang!' },
  { id: 'req_talong',  npc: 'Aling Bebang',  avatar: '🍲', reqId: 'crop_talong',    qty: 2, reward: 250, heart: 'alingnena', text: 'Bibili ako ng 2 Talong para sa Tortang Talong special namin!' },
  { id: 'req_egg',     npc: 'Aling Vicky',   avatar: '🥖', reqId: 'farm_egg',       qty: 2, reward: 190, heart: 'nanay',     text: 'Kailangan sa Panaderia ng 2 Fresh Native Eggs para sa Ensaymada!' },
  { id: 'req_sili',    npc: 'Kuya Boy',      avatar: '🍢', reqId: 'crop_sili',      qty: 2, reward: 290, heart: 'kuyaboy',   text: 'Tol! 2 Siling Labuyo naman para sa maanghang na sawsawan ng Isaw!' },
  { id: 'req_ube',     npc: 'Lola Caring',   avatar: '🟣', reqId: 'crop_ube',       qty: 1, reward: 320, heart: 'nanay',     text: 'Apo, 1 Baguio Ube mula sa bukid mo — gagawa tayo ng Ube Halaya!' },
  { id: 'req_tilapia', npc: 'Ate Bea',       avatar: '👩🏻‍🎓', reqId: 'fish_tilapia',   qty: 2, reward: 230, heart: 'bea',       text: 'Nakakahuli ka na raw ng Tilapia sa creek! Pabili ng 2 para kay Mama!' }
];

export const ITEMS = {
  // Classic Foods & Drinks
  pandesal:        { id: 'pandesal',        name: 'Mainit na Pandesal (4 pcs)', price: 15,  type: 'food', hunger: 24, energy: 8,  mood: 6,  icon: '🥖', desc: '+24 Gutom, +8 Lakas, +6 Saya' },
  ensaymada:       { id: 'ensaymada',       name: 'Cheesy Ensaymada',           price: 25,  type: 'food', hunger: 32, energy: 14, mood: 16, icon: '🥐', desc: '+32 Gutom, +14 Lakas, +16 Saya' },
  kopiko:          { id: 'kopiko',          name: '3-in-1 Kopiko Brown',        price: 15,  type: 'food', hunger: 6,  energy: 28, mood: 8,  icon: '☕', desc: '+28 Lakas, +8 Saya' },
  pancit:          { id: 'pancit',          name: 'Pancit Canton Calamansi',    price: 25,  type: 'food', hunger: 38, energy: 12, mood: 12, icon: '🍜', desc: '+38 Gutom, +12 Lakas, +12 Saya' },
  kwek:            { id: 'kwek',            name: 'Kwek-Kwek & Fishball',       price: 20,  type: 'food', hunger: 26, energy: 6,  mood: 16, icon: '🍢', desc: '+26 Gutom, +16 Saya' },
  isaw:            { id: 'isaw',            name: 'Inihaw na Isaw & Suka',      price: 15,  type: 'food', hunger: 20, energy: 10, mood: 18, icon: '🔥', desc: '+20 Gutom, +10 Lakas, +18 Saya' },
  adobo:           { id: 'adobo',           name: 'Pork Adobo + Extra Rice',    price: 65,  type: 'food', hunger: 65, energy: 25, mood: 20, icon: '🍛', desc: '+65 Gutom, +25 Lakas, +20 Saya' },
  sinigang:        { id: 'sinigang',        name: 'Sinigang na Baboy + Kanin',  price: 75,  type: 'food', hunger: 72, energy: 28, mood: 25, icon: '🍲', desc: '+72 Gutom, +28 Lakas, +25 Saya' },
  lugaw:           { id: 'lugaw',           name: 'Special Lugaw w/ Tokwa',     price: 35,  type: 'food', hunger: 42, energy: 18, mood: 14, icon: '🥣', desc: '+42 Gutom, +18 Lakas' },
  chickenjoy:      { id: 'chickenjoy',      name: 'Bida-Bee Crispy Chicken',    price: 95,  type: 'food', hunger: 85, energy: 35, mood: 32, icon: '🍗', desc: '+85 Gutom, +35 Lakas, +32 Saya (Mall!)' },
  spag:            { id: 'spag',            name: 'Bida-Bee Sweet Spaghetti',   price: 65,  type: 'food', hunger: 58, energy: 20, mood: 26, icon: '🍝', desc: '+58 Gutom, +20 Lakas, +26 Saya (Mall!)' },
  vitamins:        { id: 'vitamins',        name: 'Enervon-Style Vitamins',     price: 35,  type: 'food', hunger: 10, energy: 45, mood: 15, icon: '💊', desc: '+45 Lakas, +15 Saya' },
  biogesic:        { id: 'biogesic',        name: 'Gamot / Biogesic Pack',      price: 30,  type: 'quest', icon: '🩺', desc: 'Para sa lagnat ni Nanay Rosa (Day 5 Quest!)' },
  strawberry:      { id: 'strawberry',      name: 'Baguio Strawberry Jam',      price: 120, type: 'food', hunger: 45, energy: 25, mood: 38, icon: '🍓', desc: 'Baguio Pasalubong! +45 Gutom, +38 Saya!' },
  straw_taho:      { id: 'straw_taho',      name: 'Hot Baguio Strawberry Taho', price: 45,  type: 'food', hunger: 36, energy: 35, mood: 40, icon: '🍓', desc: 'Iconic warm strawberry taho on Session Road!' },
  lengua:          { id: 'lengua',          name: 'Good Shepherd Lengua de Gato', price: 140, type: 'food', hunger: 38, energy: 30, mood: 45, icon: '🍪', desc: 'Famous Baguio butter cookies! Great NPC gift!' },
  bibingka:        { id: 'bibingka',        name: 'Special Bibingka w/ Kesong Puti', price: 40, type: 'food', hunger: 48, energy: 22, mood: 28, icon: '🥞', desc: '+48 Gutom, +22 Lakas, +28 Saya!' },
  // New Cozy Shop Foods & Gifts
  putobumbong:     { id: 'putobumbong',     name: 'Puto Bumbong w/ Niyog',      price: 38,  type: 'food', hunger: 40, energy: 20, mood: 30, icon: '🟣', desc: '+40 Gutom, +30 Saya — Lola Caring specialty!' },
  sapinsapin:      { id: 'sapinsapin',      name: 'Colorful Sapin-Sapin Slice', price: 32,  type: 'food', hunger: 36, energy: 18, mood: 24, icon: '🍰', desc: '+36 Gutom, +24 Saya (Great NPC Gift!)' },
  barako:          { id: 'barako',          name: 'Batangas Kapeng Barako',     price: 30,  type: 'food', hunger: 5,  energy: 52, mood: 16, icon: '☕', desc: '+52 Lakas, +16 Saya! Ultimate farm & study fuel!' },
  buko_juice:      { id: 'buko_juice',      name: 'Chilled Fresh Buko Juice',   price: 28,  type: 'food', hunger: 18, energy: 42, mood: 26, icon: '🥥', desc: '+42 Lakas, +26 Saya — refreshing tropical cooler!' },
  mango_shake:     { id: 'mango_shake',     name: 'Golden Mango Graham Shake',  price: 45,  type: 'food', hunger: 32, energy: 35, mood: 38, icon: '🥭', desc: '+32 Gutom, +35 Lakas, +38 Saya!' },
  balut_snack:     { id: 'balut_snack',     name: 'Hot Balut #16 w/ Rock Salt', price: 25,  type: 'food', hunger: 30, energy: 32, mood: 18, icon: '🥚', desc: '+30 Gutom, +32 Lakas — classic Pinoy dusk street food!' },
  chicharon:       { id: 'chicharon',       name: 'Crispy Chicharon & Suka',    price: 35,  type: 'food', hunger: 34, energy: 16, mood: 26, icon: '🥓', desc: '+34 Gutom, +26 Saya!' },
  sampaguita_lei:  { id: 'sampaguita_lei',  name: 'Sampaguita Garland Lei',     price: 35,  type: 'gift', icon: '🌼', desc: 'Gift to any NPC for +2 Friendship Hearts & +3 Karma!' },
  flower_bouquet:  { id: 'flower_bouquet',  name: 'Gumamela & Rose Bouquet',    price: 75,  type: 'gift', icon: '💐', desc: 'Deluxe gift! Gives +3 Friendship Hearts to any neighbor!' },
  // Raw Ingredients & Business Stock
  raw_rice:        { id: 'raw_rice',        name: 'Bigas (1 Kilo Rice)',        price: 15,  type: 'raw', icon: '🌾', desc: 'Sangkap para sa libreng Home-Cooked Meals sa Bahay!' },
  raw_egg:         { id: 'raw_egg',         name: 'Fresh Eggs (Itlog Pack)',    price: 14,  type: 'raw', icon: '🥚', desc: 'Lutuin kasama ng Bigas = Silog Combo!' },
  raw_pork:        { id: 'raw_pork',        name: 'Fresh Pork Belly (Liempo)',  price: 30,  type: 'raw', icon: '🥩', desc: 'Lutuin kasama ng Bigas = Home-Cooked Adobo (+95 Gutom!)' },
  raw_veg:         { id: 'raw_veg',         name: 'Palengke Gulay Bundle',      price: 16,  type: 'raw', icon: '🥬', desc: 'Lutuin kasama ng Bigas = Ginisang Gulay (+70 Gutom!)' },
  wholesale:       { id: 'wholesale',       name: 'Wholesale Business Crate',   price: 150, type: 'stock', icon: '📦', desc: 'I-stock sa Jun-Jun Business Stall para 2x ang daily profit!' },
  // Farm Supplies & Consumables
  fertilizer:      { id: 'fertilizer',      name: 'Organic Fertilizer Bag',     price: 20,  type: 'farm', icon: '🌱', desc: 'Speeds up crop growth & boosts ⭐ Gold-Star harvest chance!' },
  chicken_feed:    { id: 'chicken_feed',    name: 'Patuka (Poultry Feed ×5)',   price: 30,  type: 'farm', icon: '🌾', desc: 'Feeds your Manok & Itik so they lay daily fresh eggs!' },
  hog_feed:        { id: 'hog_feed',        name: 'Darakan (Hog & Pasture Feed)',price: 45, type: 'farm', icon: '🥣', desc: 'Nutritious feed for Baboy, Kambing & Kalabaw!' },
  fish_bait:       { id: 'fish_bait',       name: 'Earthworm Fishing Bait (×5)',price: 25,  type: 'farm', icon: '🪱', desc: 'Boosts rare Bangus & Golden Koi catch odds at Maligaya Creek!' },
  // Artisan Goods (sellable or edible!)
  salted_egg:      { id: 'salted_egg',      name: 'Itlog na Maalat (Red Egg)',  price: 135, type: 'food', hunger: 36, energy: 20, mood: 22, icon: '🥚', desc: 'Artisan farm product! Ship for ₱135 or eat (+36 Gutom).' },
  atchara_jar:     { id: 'atchara_jar',     name: 'Homemade Pinoy Atchara Jar', price: 165, type: 'food', hunger: 28, energy: 24, mood: 28, icon: '🫙', desc: 'Artisan pickled papaya! Ship for ₱165 or eat.' },
  calamansi_bottle:{ id: 'calamansi_bottle',name: 'Bottled Calamansi Cooler',   price: 120, type: 'food', hunger: 16, energy: 45, mood: 26, icon: '🧃', desc: 'Artisan citrus juice! Ship for ₱120 or drink (+45 Lakas).' },
  bananacue_pack:  { id: 'bananacue_pack',  name: 'Caramelized Banana Cue',     price: 140, type: 'food', hunger: 55, energy: 30, mood: 28, icon: '🍢', desc: 'Artisan saba treat! Ship for ₱140 or eat (+55 Gutom).' },
  ube_halaya:      { id: 'ube_halaya',      name: 'Special Ube Halaya Jar',     price: 360, type: 'food', hunger: 62, energy: 35, mood: 45, icon: '🟣', desc: 'Luxury farm artisan delicacy! Ship for ₱360!' },
  kesong_puti:     { id: 'kesong_puti',     name: 'Aged Laguna Kesong Puti',    price: 440, type: 'food', hunger: 55, energy: 40, mood: 42, icon: '🧀', desc: 'Endgame barrel-aged carabao cheese! Ship for ₱440!' },
  aged_bagoong:    { id: 'aged_bagoong',    name: 'Gourmet Sauteed Bagoong',    price: 390, type: 'food', hunger: 40, energy: 30, mood: 35, icon: '🫙', desc: 'Barrel-fermented Filipino condiment! Ship for ₱390!' },
  sukang_iloko:    { id: 'sukang_iloko',    name: 'Artisanal Sukang Iloko',     price: 420, type: 'produce', icon: '🍾', desc: 'Prized spiced barrel vinegar! Ship for ₱420!' },
  // Farm Harvest Produce
  farm_egg:        { id: 'farm_egg',        name: 'Fresh Native Egg',           price: 45,  type: 'produce', icon: '🥚', desc: 'Laid by your backyard Manok! Ship, cook Silog, or fulfill requests.' },
  duck_egg:        { id: 'duck_egg',        name: 'Fresh Itik Duck Egg',        price: 62,  type: 'produce', icon: '🥚', desc: 'Cure into Itlog na Maalat (₱135) or sell to the Dusk Balut Cart!' },
  goat_milk:       { id: 'goat_milk',       name: 'Fresh Kambing Milk',         price: 115, type: 'produce', icon: '🥛', desc: 'Rich fresh milk from your backyard goat! Ship for ₱115.' },
  carabao_milk:    { id: 'carabao_milk',    name: 'Kesong Puti Carabao Milk',   price: 175, type: 'produce', icon: '🧀', desc: 'Artisan carabao dairy! Ship for ₱175 or age into Kesong Puti!' },
  farm_truffle:    { id: 'farm_truffle',    name: 'Rich Compost Clump',         price: 40,  type: 'produce', icon: '🌱', desc: 'Found by happy piglets! Ship for ₱40.' },
  // Gear & Tools
  payong:          { id: 'payong',          name: 'Matibay na Payong',          price: 120, type: 'gear', icon: '☂️', desc: '3D Payong! Proteksyon sa ulan at bagyo' },
  reviewer:        { id: 'reviewer',        name: 'Photocopied Reviewer Bundle',price: 150, type: 'gear', icon: '📘', desc: '+30% mas mabilis na pag-aaral!' },
  scicalc:         { id: 'scicalc',         name: 'Scientific Calculator',      price: 240, type: 'gear', icon: '🧮', desc: '+20% extra Aral bonus + Exam edge!' },
  minifan:         { id: 'minifan',         name: 'Rechargeable Mini Fan',      price: 180, type: 'gear', icon: '🌀', desc: 'Tuloy ang aral kahit Brownout!' },
  tsinelas:        { id: 'tsinelas',        name: 'Spartan Turbo Tsinelas',     price: 90,  type: 'gear', icon: '🩴', desc: '+20% mas mabilis na takbo!' },
  powerbank:       { id: 'powerbank',       name: 'Anker-Style Powerbank',      price: 160, type: 'gear', icon: '🔋', desc: '+₱45 extra bonus sa Comshop Encoding!' },
  fishing_rod:     { id: 'fishing_rod',     name: 'Bamboo Pamingwit (Fishing Rod)', price: 110, type: 'gear', icon: '🎣', desc: 'Unlocks Fishing Mini-Game along Maligaya Creek bridges & banks!' },
  bug_net:         { id: 'bug_net',         name: 'Lambat Bug Catching Net',    price: 85,  type: 'gear', icon: '🥅', desc: 'Catch Paruparo, Tutubi, Alitaptap & Salagubang for the Museum!' },
  shovel:          { id: 'shovel',          name: 'Barangay Shovel (Pala)',     price: 140, type: 'gear', icon: '⛏️', desc: 'Dig daily glowing Star Cracks across Town, Farm & Baguio for Fossils & Artifacts!' },
  // GadjetHub Tech & Lifestyle Upgrades
  smartwatch:      { id: 'smartwatch',      name: 'Maligaya Pro Smartwatch',    price: 680, type: 'gear', icon: '⌚', desc: 'Permanent +15% pay bonus on TODA, Express Courier & all part-time gigs!' },
  headphones:      { id: 'headphones',      name: 'Studio ANC Headphones',      price: 540, type: 'gear', icon: '🎧', desc: 'Block kanto noise! Permanent +20% Aral study speed & +8 morning Saya!' },
  drone_cam:       { id: 'drone_cam',       name: 'Cordillera 4K Sky Drone',    price: 1250,type: 'gear', icon: '🛸', desc: 'Unlocks ultra-wide high-altitude cinematic zoom in Photo Mode (O)!' },
  espresso_maker:  { id: 'espresso_maker',  name: 'Barako Espresso Machine',    price: 890, type: 'gear', icon: '☕', desc: 'Installed in Bahay #14! Brew FREE daily +35 Lakas Barako shot!' },
  solar_panels:    { id: 'solar_panels',    name: 'Bahay Solar Roof Panels',    price: 1650,type: 'gear', icon: '☀️', desc: 'Cuts monthly Meralco bills in HALF & grants +3 Karma!' },
  // Alahas & Pasalubong Boutique Luxury Gifts & Collectibles
  pearl_necklace:  { id: 'pearl_necklace',  name: 'South Sea Pearl Necklace',   price: 650, type: 'gift', icon: '📿', desc: 'Heirloom gift! +4 Hearts to Nanay Rosa, Ate Bea or any neighbor +5 Karma!' },
  gold_cufflinks:  { id: 'gold_cufflinks',  name: 'Barong Gold Cufflinks',      price: 420, type: 'gift', icon: '✨', desc: 'Luxury formal gift! +3 Hearts & +4 Karma!' },
  pine_perfume:    { id: 'pine_perfume',    name: 'Baguio Pine Mist Perfume',   price: 290, type: 'gift', icon: '🧴', desc: 'Crisp mountain fragrance gift! +3 Hearts & +3 Karma!' },
  vip_fireworks:   { id: 'vip_fireworks',   name: 'VIP Fiesta Kwitis Pack',     price: 180, type: 'special', hunger: 0, energy: 10, mood: 45, icon: '🎆', desc: 'Launch a private 3D Fireworks Show anywhere! +45 Saya!' },
  jeep_miniature:  { id: 'jeep_miniature',  name: 'Hand-Painted Sarao Model',   price: 380, type: 'gift', icon: '🚌', desc: 'Collector miniature jeepney! Gift for +3 Hearts or keep as trophy!' },
  // Bakal Gym, Hilot Spa, Claw Machine & OPM Harana Items
  protein_shake:   { id: 'protein_shake',   name: 'Choco-Peanut Protein Shake', price: 65,  type: 'food', hunger: 32, energy: 42, mood: 16, icon: '🥤', desc: '+32 Gutom, +42 Lakas, +16 Saya!' },
  salabat_tea:     { id: 'salabat_tea',     name: 'Hot Ginger Salabat Tea',     price: 35,  type: 'food', hunger: 12, energy: 30, mood: 20, icon: '🍵', desc: 'Soothing Pinoy ginger brew! +12 Gutom, +30 Lakas, +20 Saya' },
  sampaguita_oil:  { id: 'sampaguita_oil',  name: 'Sampaguita Hilot Oil',       price: 65,  type: 'gift', icon: '🌿', desc: 'Relaxing herbal spa gift! +2 Friendship Hearts & +2 Karma!' },
  claw_plush:      { id: 'claw_plush',      name: 'Cute Kalabaw Plushie',       price: 85,  type: 'gift', icon: '🧸', desc: 'Won from Kanto Retro Claw Machine! Gift for +2 Hearts!' },
  acoustic_guitar: { id: 'acoustic_guitar', name: 'Cebu Craft Acoustic Guitar', price: 420, type: 'gear', icon: '🎸', desc: 'Permanent +35% OPM Harana busking tips & +15% Videoke Saya!' },
  ukulele_pro:     { id: 'ukulele_pro',     name: 'Tropical Bamboo Ukulele',    price: 260, type: 'gear', icon: '🪕', desc: 'Permanent +20% Harana busking tips & +8 morning Saya!' }
};

// Dynamically register seeds, harvested crops, orchard fruits, fish, bugs & heritage artifacts in ITEMS!
Object.values(CROPS).forEach(c => {
  ITEMS['seed_' + c.id] = { id: 'seed_' + c.id, name: `${c.name} Seeds`, price: c.seedPrice, type: 'seed', cropId: c.id, icon: '🌱', desc: `Plant in Backyard Farm! Grows in ${c.growDays}d -> sells ₱${c.sellPrice}.` };
  ITEMS['crop_' + c.id] = { id: 'crop_' + c.id, name: `Fresh ${c.name}`, price: c.sellPrice, type: 'produce', cropId: c.id, icon: c.icon, desc: `Homegrown ${c.name}! Ship for ₱${c.sellPrice}, cook, or donate to Museum.` };
});
Object.values(FRUIT_TREES).forEach(t => {
  ITEMS['tree_' + t.id] = { id: 'tree_' + t.id, name: `Fresh ${t.name.replace(' Tree', '').replace(' Palm', '')}`, price: t.fruitPrice, type: 'produce', treeId: t.id, icon: t.icon, desc: `Backyard orchard harvest! Ship for ₱${t.fruitPrice} or craft artisan goods.` };
});
FISH_SPECIES.forEach(f => {
  ITEMS['fish_' + f.id] = { id: 'fish_' + f.id, name: `${f.name} (${f.rarity})`, price: f.price, type: 'fish', fishId: f.id, icon: f.icon, desc: `${f.desc} Sell for ₱${f.price} or donate to Nature Museum!` };
});
BUG_SPECIES.forEach(b => {
  ITEMS['bug_' + b.id] = { id: 'bug_' + b.id, name: `${b.name} (${b.rarity})`, price: b.price, type: 'bug', bugId: b.id, icon: b.icon, desc: `${b.desc} Sell for ₱${b.price} or donate to Nature Museum!` };
});
HERITAGE_ARTIFACTS.forEach(a => {
  ITEMS['art_' + a.id] = { id: 'art_' + a.id, name: `${a.name} (${a.rarity})`, price: a.price, type: 'artifact', artId: a.id, icon: a.icon, desc: `${a.desc} Donate to Museum Heritage Wing or sell for ₱${a.price}!` };
});

export const HOME_RECIPES = [
  { id: 'silog',         name: '🍳 Home-Cooked Silog Special',   req: { raw_rice: 1, raw_egg: 1 },        hunger: 68,  energy: 30, mood: 22, desc: '1 Bigas + 1 Palengke Itlog · FREE! (+68 Gutom, +30 Lakas)' },
  { id: 'farm_silog',    name: '🥚 Farm-Fresh Native Silog',     req: { raw_rice: 1, farm_egg: 1 },       hunger: 82,  energy: 42, mood: 34, desc: '1 Bigas + 1 Backyard Native Egg · FREE! (+82 Gutom, +42 Lakas, +34 Saya)' },
  { id: 'home_adobo',    name: '🍛 Nanay-Style Pork Adobo',      req: { raw_rice: 1, raw_pork: 1 },       hunger: 95,  energy: 42, mood: 34, desc: '1 Bigas + 1 Pork · FREE! (+95 Gutom, +42 Lakas, +34 Saya)' },
  { id: 'gulay',         name: '🥬 Healthy Ginisang Gulay',      req: { raw_rice: 1, raw_veg: 1 },        hunger: 74,  energy: 38, mood: 24, desc: '1 Bigas + 1 Gulay · FREE! (+74 Gutom, +38 Lakas, +24 Saya)' },
  { id: 'pinakbet',      name: '🍆 Backyard Farm Pinakbet',      req: { crop_talong: 1, crop_kamatis: 1 },hunger: 90,  energy: 50, mood: 38, desc: '1 Farm Talong + 1 Farm Kamatis · FREE! (+90 Gutom, +50 Lakas, +38 Saya)' },
  { id: 'inihaw_tilapia',name: '🐟 Inihaw na Creek Tilapia',     req: { fish_tilapia: 1, crop_kamatis: 1 },hunger: 92, energy: 52, mood: 40, desc: '1 Creek Tilapia + 1 Kamatis · FREE! (+92 Gutom, +52 Lakas, +40 Saya)' }
];

export const ACHIEVEMENTS = [
  { id: 'first_pay',      icon: '💰', name: 'Unang Sahod',       desc: 'Complete your first part-time job or delivery.' },
  { id: 'home_chef',      icon: '🍳', name: 'Home Chef',         desc: 'Cook a free home-cooked meal at Bahay ni Nanay.' },
  { id: 'mall_rat',       icon: '🏬', name: 'Mall Explorer',     desc: 'Step inside the 3D Maligaya Supermall.' },
  { id: 'bike_king',      icon: '🚲', name: 'Kalye Rider',       desc: 'Own and ride a 3D BMX or E-Bike.' },
  { id: 'videoke_pro',    icon: '🎤', name: 'Videoke Legend',    desc: 'Score 90+ in the 4-Lane Rhythm Videoke!' },
  { id: 'liga_champ',     icon: '🏀', name: 'Barangay Liga MVP', desc: 'Win the Fiesta 3-Point Basketball Shootout!' },
  { id: 'negosyante',     icon: '🧋', name: 'Negosyante',        desc: 'Open your own Milk Tea & Siomai Business!' },
  { id: 'renovator',      icon: '🛋️', name: 'Home Renovator',    desc: 'Buy at least 2 Home Renovations for Bahay #14.' },
  { id: 'benefactor',     icon: '🌟', name: 'Town Benefactor',   desc: 'Fund a Town Beautification Project at Barangay Hall.' },
  { id: 'tawad_boss',     icon: '🧺', name: 'Tawad Master',      desc: "Successfully haggle at Aling Tessa's Palengke." },
  { id: 'lrt_rider',      icon: '🚆', name: 'LRT Commuter',      desc: 'Visit the Elevated LRT Maligaya Station.' },
  { id: 'graduate',       icon: '🎓', name: 'Iskolar Graduate',  desc: 'Pass Finals & choose a Post-Graduation Career!' },
  { id: 'magsasaka',      icon: '🌾', name: 'Buhay Bukid',       desc: 'Harvest your first homegrown crop in the Backyard Farm!' },
  { id: 'poultry_king',   icon: '🐔', name: 'Animal Whisperer',  desc: 'Raise and care for livestock in your Backyard Farm!' },
  { id: 'master_angler',  icon: '🎣', name: 'Creek Angler',      desc: 'Catch your first fish from Maligaya Creek!' },
  { id: 'bug_hunter',     icon: '🦋', name: 'Nature Catcher',    desc: 'Catch a butterfly, dragonfly, or firefly with your Bug Net!' },
  { id: 'curator',        icon: '🏛️', name: 'Museum Curator',    desc: 'Donate 3+ specimens to the Barangay Nature Museum!' },
  { id: 'bagsakan_champ', icon: '🏆', name: 'Bagsakan Champion', desc: 'Win a prize at the Sunday Barangay Bagsakan Festival!' },
  { id: 'kapitan',        icon: '🎖️', name: 'Kapitan ng Maligaya',desc: 'Win the Barangay Election & lead the Town Master Plan!' },
  { id: 'tycoon',         icon: '🏢', name: 'Multi-City Tycoon', desc: 'Expand your Business Franchise to Makati CBD or Baguio!' },
  { id: 'mansion_owner',  icon: '🏰', name: 'Ancestral Mansion', desc: 'Build the 3rd-Floor Rooftop Balkonahe on Bahay #14!' },
  { id: 'archaeologist',  icon: '⛏️', name: 'Pinoy Archaeologist',desc: 'Dig up a Heritage Artifact or Stegodon Fossil!' },
  { id: 'jeep_driver',    icon: '🚙', name: 'Owner-Type King',   desc: 'Own and cruise in your custom Pinoy Owner-Type Jeep!' },
  { id: 'baguio_explorer',icon: '🌲', name: 'Cordillera Voyager',desc: 'Visit Mines View Overlook & Session Road in Grand Baguio!' }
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

// 34 Grounded Town Buildings (Zero overlaps with roads, avenues, Plaza bollards, or Maligaya Creek!)
export const LOCATIONS = [
  // NORTH STRIP (Z = -23)
  { id: 'bahay',      name: 'Bahay ni Nanay #14',         x: -64,  z: -23, w: 12,   h: 7.4,  d: 8.5,  face: 'south', style: 'gable',  mapColor: '#ffd166', wall: '#a46c4c', roof: '#5c6770', sign: 'BAHAY REYES #14',          action: '🚪 Pumasok sa Bahay (Cook / Reno / Decor / Sleep / Farm)' },
  { id: 'panaderia',  name: "Aling Vicky's Panaderia",    x: -47,  z: -23, w: 9.5,  h: 5.6,  d: 7.5,  face: 'south', style: 'gable',  mapColor: '#fbbf24', wall: '#f5d0a9', roof: '#c8553d', sign: 'PANADERIA · PANDESAL',     action: 'Bumili ng Mainit na Tinapay!' },
  { id: 'sarisari',   name: "Aling Nena's Sari-Sari",     x: -31,  z: -23, w: 10,   h: 5.8,  d: 7.5,  face: 'south', style: 'flat',   mapColor: '#c084fc', wall: '#2b9348', roof: '#d90429', sign: 'ALING NENA SARI-SARI',     action: 'Bumili kay Aling Nena' },
  { id: 'ihaw',       name: "Kuya Boy's Ihaw-Ihaw",       x: -16,  z: -21, w: 5.5,  h: 3.6,  d: 4.5,  face: 'south', style: 'stall',  mapColor: '#ff922b', wall: '#b5651d', roof: '#e63946', sign: 'IHAW-IHAW · ISAW',         action: 'Grill Mini-Game (₱160-₱260) · Isaw · Date/Gift' },
  { id: 'lrt',        name: 'LRT-2 MALIGAYA STATION',     x: 0,    z: -25, w: 11,   h: 8.6,  d: 7.0,  face: 'south', style: 'lrt',    mapColor: '#38bdf8', wall: '#cbd5e1', roof: '#0284c7', sign: 'LRT-2 MALIGAYA STN',       action: '🚆 LRT-2 to Makati CBD (₱25) · Grand Baguio Bus (₱700)!' },
  { id: 'karinderya', name: "Aling Bebang Karinderya",    x: 18,   z: -23, w: 12,   h: 6.2,  d: 8.0,  face: 'south', style: 'gable',  mapColor: '#ff922b', wall: '#e09f3e', roof: '#9e2a2b', sign: 'KARINDERYA UNLI RICE',     action: 'Kumain o Part-Time Shift (₱180-₱300)' },
  { id: 'barber',     name: "Kuya Jun's Barbershop",      x: 34,   z: -23, w: 8.5,  h: 5.4,  d: 7.0,  face: 'south', style: 'flat',   mapColor: '#38bdf8', wall: '#e2e8f0', roof: '#1d4ed8', sign: 'BARBERSHOP · GUPIT ₱50',   action: 'Magpagupit (₱35–₱80 · +Saya)' },
  { id: 'comshop',    name: 'Tropa Piso-Net Comshop',     x: 49,   z: -23, w: 11,   h: 6.4,  d: 8.0,  face: 'south', style: 'flat',   mapColor: '#ff922b', wall: '#1d2d44', roof: '#3a86ff', sign: 'TROPA PISO-NET 24H',       action: 'Encoding Gig (₱220-₱340) o Online Research' },
  { id: 'ukay',       name: "Aling Lorna's Ukay-Ukay",    x: 66,   z: -23, w: 10,   h: 5.6,  d: 7.5,  face: 'south', style: 'gable',  mapColor: '#c084fc', wall: '#9d4edd', roof: '#ff9f1c', sign: 'UKAY-UKAY · PALENGKE',     action: 'Bumili ng 3D Outfits & Accessories!' },

  // MID-TOWN PLAZA, PALENGKE, YOUR BUSINESS LOT, FLOWERS, HALO-HALO & SUPERMALL (Z = +8..16.5)
  { id: 'palengke',   name: 'Palengke & Night Market',    x: -64,  z: 10,  w: 14,   h: 5.6,  d: 9.0,  face: 'north', style: 'market', mapColor: '#f59e0b', wall: '#fed7aa', roof: '#ea580c', sign: 'PALENGKE · NIGHT MARKET',  action: 'Raw Ingredients / Tawad / Sell Farm Harvest!' },
  { id: 'barangay',   name: 'Barangay Maligaya Hall',     x: -44,  z: 10,  w: 12,   h: 7.0,  d: 8.5,  face: 'north', style: 'civic',  mapColor: '#38d9a9', wall: '#f4e4c1', roof: '#1d3557', sign: 'BARANGAY MALIGAYA',        action: 'Stipend / Election Campaign / Town Master Plan!' },
  { id: 'videoke',    name: 'Kanto Rhythm Videoke',       x: -26,  z: 8,   w: 5.8,  h: 4.4,  d: 4.5,  face: 'north', style: 'stall',  mapColor: '#f06595', wall: '#e63946', roof: '#ffd166', sign: 'RHYTHM VIDEOKE ₱5',        action: '🎤 Play 4-Lane Rhythm Videoke (Win Tips!)' },
  { id: 'flowers',    name: 'Sampaguita & Bulaklak Shop', x: -33.5,z: 16.2,w: 6.0,  h: 4.2,  d: 4.6,  face: 'south', style: 'stall',  mapColor: '#f472b6', wall: '#fce7f3', roof: '#db2777', sign: 'SAMPAGUITA · BULAKLAK',    action: '💐 Buy Sampaguita Leis & Gift Bouquets!' },
  { id: 'halohalo',   name: "Aling Celia's Halo-Halo",    x: -18,  z: 16,  w: 6.2,  h: 4.2,  d: 5.0,  face: 'south', style: 'stall',  mapColor: '#c084fc', wall: '#f3e8ff', roof: '#9333ea', sign: 'HALO-HALO SPECIAL',        action: '🍧 Halo-Halo Assembly Rush & Cooling Dessert!' },
  { id: 'mybiz',      name: "Jun-Jun's Business HQ",      x: 19.2, z: 10,  w: 7.5,  h: 4.6,  d: 6.0,  face: 'north', style: 'biz',    mapColor: '#ffd166', wall: '#fef08a', roof: '#0ea5e9', sign: 'FOR RENT · YOUR BIZ',      action: '🧋 Manage Franchise Empire, Branches & Staff!' },
  { id: 'junkshop',   name: "Mang Tony Motors & Junk",    x: 31,   z: 10,  w: 9.5,  h: 5.4,  d: 7.5,  face: 'north', style: 'flat',   mapColor: '#94a3b8', wall: '#6c757d', roof: '#343a40', sign: 'MOTORS · JEEP · BIKES',    action: '🚙 Vehicle Garage, Buy Rides & Custom Paint!' },
  { id: 'toda',       name: 'Maligaya TODA Terminal',     x: 31,   z: 17.2,w: 8.6,  h: 4.5,  d: 4.6,  face: 'south', style: 'toda',   mapColor: '#22c55e', wall: '#dcfce7', roof: '#15803d', sign: 'MALIGAYA TODA · SAKAY NA!',action: '🛺 Drive Real 3D TODA Tricycle & Pick Up Passengers!' },
  { id: 'clinic',     name: 'Barangay Health Center',     x: 45.5, z: 10,  w: 10.5, h: 6.0,  d: 7.5,  face: 'north', style: 'civic',  mapColor: '#38d9a9', wall: '#f8f9fa', roof: '#20c997', sign: 'HEALTH CENTER · BOTIKA',   action: '🩺 Physical 3D Medical Mission Patrol & Botika!' },
  { id: 'techshop',   name: 'GadjetHub Tech & Lifestyle', x: 45.5, z: 17.2,w: 9.0,  h: 5.2,  d: 4.8,  face: 'south', style: 'flat',   mapColor: '#38bdf8', wall: '#0f172a', roof: '#0284c7', sign: 'GADJETHUB · TECH & DRONES',action: '📱 Buy Smartwatch, Headphones, Drone, Espresso & Solar!' },
  { id: 'mall',       name: 'MALIGAYA SUPERMALL',         x: 67,   z: 11,  w: 20,   h: 10.2, d: 13,   face: 'north', style: 'mall',   mapColor: '#38bdf8', wall: '#dbeafe', roof: '#1e3a8a', sign: 'MALIGAYA SUPERMALL',       action: '🚪 Pumasok sa Loob ng 3D Supermall!' },

  // SOUTH DISTRICT, BASKETBALL COURT, OPEN-AIR PERYA FAIRGROUND & CREEKSIDE PROMENADE (Z = 35..44.5)
  { id: 'perya',      name: 'Barangay Perya Carnival',    x: -77.5,z: 39.2,w: 19,   h: 6.5,  d: 16.5, face: 'north', style: 'perya',  mapColor: '#e879f9', wall: '#7e22ce', roof: '#facc15', sign: 'PERYA · RIDES & GAMES',    action: '🎡 Open-Air Perya: Ferris Wheel, Carousel, Viking, Octopus & Color Game!' },
  { id: 'bilyaran',   name: 'Kanto Bilyaran (3D Pool)',   x: -38,  z: 40,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#10b981', wall: '#065f46', roof: '#047857', sign: 'KANTO BILYARAN · POOL',    action: '🎱 Play 3-Ball Pool Match (Win ₱150–₱270!)' },
  { id: 'church',     name: 'Simbahan ng San Isidro',     x: -20,  z: 41,  w: 20,   h: 11.4, d: 13.5, face: 'north', style: 'church', mapColor: '#38d9a9', wall: '#e8d6b8', roof: '#9a3412', sign: 'SIMBAHAN SAN ISIDRO',      action: '🚪 Pumasok sa Simbahan (Altar, Kandila & Simbang Gabi!)' },
  { id: 'clawshop',   name: 'Kanto Retro Claw & Arcade',  x: 10.5, z: 35.4,w: 8.4,  h: 5.2,  d: 6.2,  face: 'north', style: 'flat',   mapColor: '#ec4899', wall: '#1e1b4b', roof: '#ec4899', sign: 'KANTO CLAW · ARCADE',      action: '🕹️ Play Animated 2D Claw Machine — Win Plushies & Cash!' },
  { id: 'buko',       name: "Kuya Elmer's Buko Express",  x: 10.5, z: 44.2,w: 6.0,  h: 4.2,  d: 4.6,  face: 'south', style: 'stall',  mapColor: '#84cc16', wall: '#ecfccb', roof: '#4d7c0f', sign: 'BUKO JUICE · FRUITS',      action: '🥥 Fresh Buko Juice, Mango Shake & Sell Orchard Fruit!' },
  { id: 'sanglaan',   name: 'Maligaya Sanglaan & Bank',   x: 22,   z: 39,  w: 11,   h: 6.2,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#c084fc', wall: '#fbbf24', roof: '#1e3a8a', sign: 'SANGLAAN · MICRO-LOAN',    action: 'Safe Savings / Emergency ₱300 Loan' },
  { id: 'musicshop',  name: 'OPM Harana & Guitar Shop',   x: 34.5, z: 35.4,w: 8.4,  h: 5.4,  d: 6.2,  face: 'north', style: 'gable',  mapColor: '#f59e0b', wall: '#fef3c7', roof: '#b45309', sign: 'OPM GUITARS · HARANA',     action: '🎸 Buy Guitars & Play OPM Harana Busking Minigame!' },
  { id: 'baitshop',   name: "Tatay Mario's Pamingwit",    x: 34.5, z: 44.2,w: 6.6,  h: 4.4,  d: 4.6,  face: 'south', style: 'stall',  mapColor: '#0ea5e9', wall: '#e0f2fe', roof: '#0369a1', sign: 'PAMINGWIT · BAIT HUT',     action: '🎣 Buy Fishing Rod, Bait, Bug Net & Sell Creek Fish!' },
  { id: 'pamantasan', name: 'Pamantasan ng Bayan',        x: 52,   z: 40,  w: 20,   h: 10.0, d: 11,   face: 'north', style: 'civic',  mapColor: '#4dabf7', wall: '#e9d8a6', roof: '#7f1d1d', sign: 'PAMANTASAN NG BAYAN',      action: '🚪 Pumasok sa 3D Classroom & Library!' },
  { id: 'carwash',    name: "Mang Ramon Car Wash",        x: 78,   z: 38,  w: 11,   h: 5.6,  d: 8.5,  face: 'north', style: 'flat',   mapColor: '#38bdf8', wall: '#0369a1', roof: '#facc15', sign: 'CAR WASH · VULCANIZING',   action: '🚿 Jeepney Car Wash Rush & Bike Speed Tune-Up!' },

  // DEEP SOUTH AGRI-MARKET, WELLNESS, HILOT SPA, BOUTIQUE & NATURE MUSEUM STRIP (Z = +75)
  { id: 'agrivet',    name: "Mang Ernesto's Agrivet",     x: -76,  z: 75,  w: 11.5, h: 5.8,  d: 8.0,  face: 'north', style: 'gable',  mapColor: '#84cc16', wall: '#fef08a', roof: '#15803d', sign: 'AGRIVET · POULTRY & FEEDS',action: '🐔 Buy Sisiw, Piglets, Ducks, Goats, Carabao & Feed!' },
  { id: 'nursery',    name: "Aling Rosa's Binhi Nursery", x: -58,  z: 75,  w: 11.5, h: 5.4,  d: 8.0,  face: 'north', style: 'market', mapColor: '#22c55e', wall: '#dcfce7', roof: '#166534', sign: 'BINHI · SEEDS & NURSERY',  action: '🌱 Buy Bahay Kubo & Mythic Seeds, Fertilizer & Net!' },
  { id: 'petshop',    name: 'Maligaya Pet Shop & Vet',    x: -42,  z: 75,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'gable',  mapColor: '#34d399', wall: '#fef3c7', roof: '#059669', sign: 'MALIGAYA PET SHOP',        action: '🐾 Adopt Muning, Super-Sniffer & Cute 3D Pet Hats!' },
  { id: 'hilot',      name: "Ate Lorna's Pinoy Hilot Spa",x: -32.1,z: 75,  w: 7.4,  h: 5.4,  d: 7.6,  face: 'north', style: 'gable',  mapColor: '#a855f7', wall: '#ede9fe', roof: '#7c3aed', sign: 'HILOT & VENTOSA SPA',      action: '💆 Traditional Pinoy Hilot Massage, Ventosa & Salabat Tea!' },
  { id: 'hardware',   name: "Kuya Danny's Hardware",      x: -22,  z: 75,  w: 11.5, h: 6.0,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#f97316', wall: '#fed7aa', roof: '#9a3412', sign: 'HARDWARE · FARM UPGRADES', action: '🔨 Farm Buildings, Shovel (Pala) & Hire Kuya Enteng!' },
  { id: 'gym',        name: 'Bakal Gym & Boxing Club',    x: -11,  z: 75,  w: 9.2,  h: 5.6,  d: 7.6,  face: 'north', style: 'flat',   mapColor: '#ef4444', wall: '#1f2937', roof: '#dc2626', sign: 'BAKAL GYM · BOXING',       action: '🥊 Heavy Bag Combo Minigame, Membership & Protein Shakes!' },
  { id: 'boutique',   name: 'Alahas & Pasalubong Shop',   x: 11,   z: 75,  w: 9.2,  h: 5.6,  d: 7.6,  face: 'north', style: 'gable',  mapColor: '#f472b6', wall: '#fdf2f8', roof: '#be185d', sign: 'ALAHAS · LUXURY GIFTS',    action: '💍 Buy Pearl Necklaces, Gold Cufflinks, Perfume & Kwitis!' },
  { id: 'kakanin',    name: "Lola Caring's Kakanin Café", x: 22,   z: 75,  w: 11.0, h: 5.6,  d: 8.0,  face: 'north', style: 'gable',  mapColor: '#a855f7', wall: '#f3e8ff', roof: '#6b21a8', sign: 'KAKANIN · KAPEHAN',        action: '🟣 Bibingka, Puto Bumbong, Barako & Sell Farm Ube!' },
  { id: 'labada',     name: 'Tubig & Labada Express',     x: 42,   z: 75,  w: 11,   h: 5.8,  d: 8.0,  face: 'north', style: 'flat',   mapColor: '#0ea5e9', wall: '#e0f2fe', roof: '#0284c7', sign: 'TUBIG & LABADA EXPRESS',   action: '💧 Fresh Laundry Buff & 5-Gallon Water Hustle!' },
  { id: 'furniture',  name: 'Muebles ni Mang Cesar',      x: 58,   z: 75,  w: 11.5, h: 5.8,  d: 8.0,  face: 'north', style: 'gable',  mapColor: '#d97706', wall: '#ffedd5', roof: '#78350f', sign: 'MUEBLES · HOME & YARD',    action: '🪑 Buy 3D Outdoor Yard & Indoor Bahay Furniture!' },
  { id: 'museum',     name: 'Maligaya Nature Museum',     x: 76.5, z: 75,  w: 13.0, h: 7.4,  d: 8.5,  face: 'north', style: 'civic',  mapColor: '#38d9a9', wall: '#e0e7ff', roof: '#1e3a8a', sign: 'MALIGAYA NATURE MUSEUM',   action: '🏛️ Pumasok sa 3D Nature & Heritage Museum!' }
];

export const MALL_STALLS = [
  { id: 'bidabee',   name: '🍗 Bida-Bee Fastfood',    x: -11, z: -13, w: 9, d: 5, color: 0xe63946, sign: 'BIDA-BEE FASTFOOD',  action: 'Bumili ng Chickenjoy / Spaghetti!' },
  { id: 'bookstore', name: '📚 Bayani Bookstore',     x: 11,  z: -13, w: 9, d: 5, color: 0x2563eb, sign: 'BAYANI BOOKSTORE',   action: 'Bumili ng Scientific Calc & Reviewers!' },
  { id: 'arcade',    name: '🎮 Quantum Mall Arcade',  x: -13, z: 2,   w: 6, d: 8, color: 0x9333ea, sign: 'QUANTUM ARCADE',     action: 'Maglaro sa Arcade (₱25 · Win Prizes!)' },
  { id: 'supermart', name: '🛒 Maligaya Supermart',   x: 13,  z: 2,   w: 6, d: 8, color: 0x16a34a, sign: 'SUPERMART GROCERY',  action: 'Groceries, Raw Ingredients & Gear!' },
  { id: 'mallexit',  name: '🚪 Exit to Barangay Town',x: 0,   z: 17.5,w: 8, d: 2, color: 0x38bdf8, sign: 'EXIT TO TOWN',       action: 'Lumabas pabalik sa Maligaya Crossing' }
];

export const BAHAY_SPOTS = [
  { id: 'bed',       x: -7, z: -6,   label: '🛏️ Matulog (Next Day 6:30 AM)' },
  { id: 'desk',      x: 7,  z: -6,   label: '📖 Study Desk / Home PC (Study or Work!)' },
  { id: 'farm_door', x: 0,  z: -9.0, label: '🌾 Likod-Bahay Door (Enter Big Backyard Farm!)' },
  { id: 'stove',     x: -7, z: 3,    label: '🍳 Home Kitchen (FREE Home-Cooked Meals!)' },
  { id: 'nanay_in',  x: 5,  z: 3,    label: '👩🏽 Nanay Rosa (Bills / 3rd-Floor Mansion / Decor / Handaan!)' },
  { id: 'exit_home', x: 0,  z: 9.2,  label: '🚪 Lumabas sa Kalye Maligaya' }
];

export const CAMPUS_SPOTS = [
  { id: 'prof',        x: 0,   z: -10, label: '👨‍🏫 Prof. Santos (Class / Finals / Career Path)' },
  { id: 'bea_in',      x: -9,  z: -2,  label: '👩🏻‍🎓 Ate Bea (Study / Ligawan Date / Gift ❤️)' },
  { id: 'library_in',  x: 10,  z: -2,  label: '📚 Aircon Library Bookshelves (Quiet Study)' },
  { id: 'shady_guy',   x: -10, z: 6,   label: '🕶️ Shady Classmate (Temptation: Kodigo?)' },
  { id: 'exit_campus', x: 0,   z: 11.2,label: '🚪 Lumabas pabalik sa Maligaya Crossing' }
];

export const CBD_SPOTS = [
  { id: 'cbd_lrt',    x: 0,   z: 18,  label: '🚆 Ride LRT-2 Back to Maligaya Crossing (₱25)' },
  { id: 'cbd_bpo',    x: -16, z: -8,  label: '🎧 BPO Call Center Tower (Night Shift: ₱380–₱560!)' },
  { id: 'cbd_review', x: 16,  z: -8,  label: '📚 Recto Review Center (+35% Aral Intensive · ₱60)' },
  { id: 'cbd_cinema', x: -16, z: 8,   label: '🎬 Makati Cineplex (Movie / Ligawan Date!)' },
  { id: 'cbd_condo',  x: 16,  z: 8,   label: '🏙️ Makati Studio Condo (Rent ₱1,800 / Sleep!)' },
  { id: 'cbd_kyle',   x: 0,   z: -4,  label: '🕶️ Rival "Conyo Kyle" (Quiz & SK Election Duel / Gift!)' },
  { id: 'cbd_branch', x: 0,   z: -14, label: '🏢 Jun-Jun Makati CBD Pop-Up Franchise Branch!' }
];

export const CHURCH_SPOTS = [
  { id: 'church_altar',  x: 0,   z: -12.5, label: '⛪ Main Retablo Altar (Sunday Mass, Pray & Simbang Gabi)' },
  { id: 'church_candle', x: -9,  z: -6,    label: '🕯️ Votive Candle Stand (Sindi ng Kandila · ₱10)' },
  { id: 'church_padre',  x: 9,   z: -6,    label: '👨‍🦳 Padre Tomas (Blessing, Bibingka, Gift & Ber-Months!)' },
  { id: 'exit_church',   x: 0,   z: 14.5,  label: '🚪 Lumabas pabalik sa Maligaya Crossing' }
];

// GRAND 3X BAGUIO CITY — Burnham Park, Session Road, Mines View, Cathedral, Wright Park & Camp John Hay!
export const BAGUIO_SPOTS = [
  { id: 'bag_bus',       x: 0,   z: 50,  label: '🚌 Victory Liner Terminal — Return to Manila (FREE)' },
  { id: 'bag_lake',      x: 0,   z: 10,  label: '🚣 Burnham Park Lagoon — Swan Boat Ride (+Saya · ₱60)' },
  { id: 'bag_stall',     x: -28, z: 12,  label: '🍓 Baguio Public Market — Strawberry Taho, Jam & Lengua!' },
  { id: 'bag_ukay',      x: -36, z: -14, label: '🧥 Harrison Road Night Market & Ukay-Ukay Strip!' },
  { id: 'bag_session',   x: 28,  z: -10, label: '☕ Session Road Heritage Café & Mountain Bakery!' },
  { id: 'bag_cathedral', x: 46,  z: -32, label: '⛪ Baguio Cathedral Twin-Spire Overlook (Pray & Blessing!)' },
  { id: 'bag_minesview', x: 0,   z: -48, label: '🔭 Mines View Deck — View Glowing Cordillera Mountain Villages!' },
  { id: 'bag_wright',    x: -46, z: -38, label: '🐴 Wright Park Pine Stables — Scenic Pony Ride (₱80!)' },
  { id: 'bag_johnhay',   x: 44,  z: 22,  label: '🌲 Camp John Hay Pine Trail & Cool Mist Picnic!' },
  { id: 'bag_branch',    x: 26,  z: 18,  label: '🧋 Jun-Jun Baguio Session Franchise Café Branch!' }
];

// Walkable 3D Backyard Farm interactive zones (behind Bahay ni Nanay #14!)
export const FARM_SPOTS = [
  { id: 'farm_exit',     x: 0,    z: 22.0, label: '🚪 Back Gate to Barangay Maligaya / Bahay #14' },
  { id: 'farm_plots',    x: 0,    z: 4.0,  label: '🌾 Crop Field (Plant, Water, Fertilize & Harvest Veggies!)' },
  { id: 'farm_orchard',  x: 20.5, z: 2.0,  label: '🥭 Backyard Fruit Orchard (Plant & Harvest Fruit Trees!)' },
  { id: 'farm_coop',     x: -19.5,z: 6.5,  label: '🐔 Chicken Coop (Feed, Pet & Collect Fresh Native Eggs!)' },
  { id: 'farm_pigpen',   x: -19.5,z: -8.5, label: '🐷 Pigpen (Feed, Bathe Piglets & Raise Prize Hogs!)' },
  { id: 'farm_pond',     x: 18.5, z: -13.5,label: '🦆 Backyard Duck Pond (Feed Itik & Collect Duck Eggs!)' },
  { id: 'farm_pasture',  x: 0,    z: -16.5,label: '🐃 Grazing Pasture (Kambing Milk & Mini Kalabaw!)' },
  { id: 'farm_artisan',  x: -9.5, z: 17.5, label: '🫙 Artisan Shed & Aging Barrels (Atchara, Kesong Puti, Ube!)' },
  { id: 'farm_shipping', x: 9.5,  z: 17.5, label: '📦 Palengke Shipping Crate & Yard Decor Manager!' },
  { id: 'farm_well',     x: -15.5,z: 16.5, label: '💧 Posong Tubig Well (Refresh Lakas & Host Handaan!)' }
];

// Walkable 3D Barangay Nature & Heritage Museum interactive zones
export const MUSEUM_SPOTS = [
  { id: 'museum_curator',  x: 0,    z: -10.0, label: '👩🏽‍🏫 Curator Ate Clara (Donate Specimens · Ligawan Date / Gift!)' },
  { id: 'museum_heritage', x: 0,    z: -13.5, label: '⛏️ North Wing — Pinoy Fossils & Heritage Artifacts Gallery!' },
  { id: 'museum_aqua',     x: -11.5,z: -2.0,  label: '🐟 Maligaya Creek Aquarium Wing (View Donated Fish!)' },
  { id: 'museum_bugs',     x: 11.5, z: -2.0,  label: '🦋 Butterfly & Firefly Terrarium (View Donated Bugs!)' },
  { id: 'museum_crops',    x: 0,    z: 2.0,   label: '🏆 Prize Harvest & Heritage Pedestal Hall' },
  { id: 'exit_museum',     x: 0,    z: 14.5,  label: '🚪 Lumabas pabalik sa Maligaya Crossing' }
];

// Creekside Fishing spots along Maligaya Creek bridges & banks
export const CREEK_FISH_SPOTS = [
  { x: 0,   z: 48.2, label: '🎣 Fish off Central Creek Footbridge!' },
  { x: 34,  z: 48.2, label: '🎣 Fish beside Tatay Mario Bait Hut!' },
  { x: -34, z: 48.2, label: '🎣 Fish along West Maligaya Creek Bank!' }
];

// Inner room safe bounds for smooth interior camera wall-avoidance (strict on solid L/R/Back walls; open dollhouse South view)
export const INTERIOR_CAM_BOUNDS = {
  bahay:  { minX: -10.3, maxX: 10.3, minZ: -9.3,  maxZ: 18.0, maxY: 9.0 },
  mall:   { minX: -19.2, maxX: 19.2, minZ: -19.2, maxZ: 28.0, maxY: 12.5 },
  campus: { minX: -13.3, maxX: 13.3, minZ: -11.3, maxZ: 22.0, maxY: 10.0 },
  church: { minX: -12.3, maxX: 12.3, minZ: -15.3, maxZ: 27.0, maxY: 11.8 },
  museum: { minX: -15.3, maxX: 15.3, minZ: -15.3, maxZ: 27.0, maxY: 11.5 }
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
  { q: 'Ilang taon ang termino ng Pangulo sa 1987 Konstitusyon?', opts: ['4 na taon', '5 taon', '6 na taon', '8 na taon'], ans: 2 }
];

export const TYPING_WORDS = [
  'ISKOLAR', 'DISKARTE', 'JEEPNEY', 'PANDESAL', 'SINIGANG', 'MERALCO', 'TUITION',
  'BARANGAY', 'BAYANIHAN', 'KARINDERYA', 'PANGARAP', 'TAHOOO', 'PAMANTASAN',
  'SUPERMALL', 'PALENGKE', 'VIDEOKE', 'SKYTRAIN', 'MALIGAYA', 'SAMPAGUITA', 'BUKID'
];

export const KARINDERYA_DISHES = [
  { id: 'adobo',    label: '🍛 Pork Adobo',   key: '1' },
  { id: 'sinigang', label: '🍲 Sinigang',     key: '2' },
  { id: 'sisig',    label: '🍳 Sizzling Sisig', key: '3' },
  { id: 'lugaw',    label: '🥣 Special Lugaw', key: '4' }
];

// Physical 3D TODA Tricycle Passenger Pickup & Drop-Off Stops across Barangay Maligaya!
export const TODA_STOPS = [
  { id: 'bahay',     name: 'Bahay Reyes / North Strip', x: -62,  z: -16, fare: 105 },
  { id: 'sarisari',  name: "Aling Nena's Sari-Sari",    x: -31,  z: -16, fare: 95 },
  { id: 'lrt',       name: 'LRT-2 Maligaya Station',    x: 0,    z: -17, fare: 110 },
  { id: 'karinderya',name: 'Aling Bebang Karinderya',   x: 18,   z: -16, fare: 100 },
  { id: 'ukay',      name: "Aling Lorna's Ukay-Ukay",   x: 66,   z: -16, fare: 115 },
  { id: 'palengke',  name: 'Palengke & Night Market',   x: -64,  z: 2.5, fare: 115 },
  { id: 'mall',      name: 'Maligaya Supermall',        x: 67,   z: 1.5, fare: 125 },
  { id: 'perya',     name: 'Grand Open-Air Perya',      x: -77,  z: 29.5,fare: 135 },
  { id: 'church',    name: 'Simbahan ng San Isidro',    x: -20,  z: 30.5,fare: 105 },
  { id: 'pamantasan',name: 'Pamantasan ng Bayan',       x: 52,   z: 30.5,fare: 110 },
  { id: 'kakanin',   name: "Lola Caring's Kakanin",     x: 22,   z: 67,  fare: 140 },
  { id: 'museum',    name: 'Maligaya Nature Museum',    x: 76.5, z: 67,  fare: 155 },
  { id: 'agrivet',   name: "Mang Ernesto's Agrivet",    x: -76,  z: 67,  fare: 150 },
  { id: 'rotonda',   name: 'East Maligaya Rotonda',     x: 120,  z: 12,  fare: 170 },
  { id: 'paseo',     name: 'West Paseo Riverside Park', x: -138, z: 12,  fare: 170 },
  { id: 'rizal',     name: 'Avenida Rizal South Blvd',  x: 0,    z: 112, fare: 180 }
];

// Physical 3D Barangay Health Center Medical Mission Neighbor Visits!
export const MED_MISSION_STOPS = [
  { id: 'mm1', patient: 'Lolo Ernesto',  area: 'North Blvd (Panaderia)',    x: -44, z: -16.5, need: 'BP Check & Vitamins' },
  { id: 'mm2', patient: 'Aling Bebang',  area: 'Karinderya Sidewalk',       x: 16,  z: -16.5, need: 'Temperature & Hydration' },
  { id: 'mm3', patient: 'Mang Kanor',    area: 'Plaza Maligaya Gazebo',     x: -14, z: 21.0,  need: 'First-Aid Bandage' },
  { id: 'mm4', patient: 'Lola Caring',   area: 'South Blvd (Simbahan)',     x: -20, z: 30.5,  need: 'Maintenance Medicine' },
  { id: 'mm5', patient: 'Kuya Elmer',    area: 'Creekside Promenade',       x: 14,  z: 47.2,  need: 'Electrolyte & Checkup' },
  { id: 'mm6', patient: 'Ate Lorna',     area: 'Deep South Wellness Strip', x: -32, z: 66.5,  need: 'Herbal Tea & BP Check' }
];

// 6-Act Overarching Multi-Month Main Storyline ("Ang Pangarap ni Jun-Jun")
export const STORY_ACTS = [
  {
    id: 'act1', num: 1, title: 'Act I: Unang Hakbang & Nanay’s Care',
    period: 'Month 1 · Days 1–4', reward: 300, xp: 40, karma: 3,
    introNpc: 'nanay',
    introLines: [
      'Jun-Jun, anak! Gising na! Kailangan natin magbayad ng ₱1,500 para sa kuryente at tuition mo sa Pamantasan.',
      'Mag-part-time ka muna sa Karinderya, Ihaw-Ihaw, Comshop, o mag-drive sa Maligaya TODA Terminal! Huwag kalimutan kumain at mag-aral ha!',
      'At tingnan mo rin ang likod-bahay farm natin — may hinog na Kangkong at itlog na pwedeng ibenta sa Palengke!'
    ],
    completeLines: [
      'Ang sipag mo talaga, Jun-Jun! Naka-unang sahod ka na at inaalagaan mo pa ako. Ngayon, tapusin natin ang tuition at paghandaan ang Finals!'
    ]
  },
  {
    id: 'act2', num: 2, title: 'Act II: Iskolar ng Bayan (Finals & Career)',
    period: 'Month 1 · Days 4–7', reward: 650, xp: 70, karma: 4,
    introNpc: 'nanay',
    introLines: [
      'Malapit na ang Finals sa Pamantasan, anak! Bayaran na natin nang buo ang ₱1,500 bills at itaas ang Aral mo sa 100%!',
      'Pagkatapos ng Finals at mapili mo ang Career mo, simula pa lang ng totoong pangarap natin sa Maligaya Crossing!'
    ],
    completeLines: [
      'PROUD NA PROUD SI NANAY SA’YO, JUN-JUN! Bayad na ang bills at Iskolar Graduate ka na! Pero nagsisimula pa lang ang bagong kabanata mo sa Barangay!'
    ]
  },
  {
    id: 'act3', num: 3, title: 'Act III: Barangay Hustler & Negosyante',
    period: 'Month 1–2 · Days 8–18', reward: 1000, xp: 100, karma: 5,
    introNpc: 'kuyabert',
    introLines: [
      'Congrats graduate, Jun-Jun! Ngayon naman, oras na para maging big-time Negosyante sa Maligaya Crossing!',
      'Mag-TODA Tricycle o Express Courier ng 3 biyahe, palaguin ang Plaza Business mo sa Lv 2+, at mag-donate ng 4+ specimens sa Nature Museum!'
    ],
    completeLines: [
      'Grabe ang diskarte mo, boss Jun-Jun! Sikat na ang negosyo mo sa buong barangay — handa ka na sa Makati CBD at Baguio!'
    ]
  },
  {
    id: 'act4', num: 4, title: 'Act IV: Metro Manila & Grand Baguio Rising',
    period: 'Month 2 · Days 19–35', reward: 1600, xp: 130, karma: 6,
    introNpc: 'bea',
    introLines: [
      'Jun-Jun! Si Conyo Kyle naghahamon sa Makati CBD — sabi niya hindi mo raw siya kaya sa Quiz Duel!',
      'Sumakay tayo ng LRT-2 papuntang CBD, talunin si Kyle, magbukas ng Franchise Branch, at mag-Victory Liner road trip sa Grand 3× Baguio City!'
    ],
    completeLines: [
      'Ang galing mo Jun-Jun! Natalo mo si Conyo Kyle, may multi-city franchise ka na, at nakarating pa tayo sa kumikislap na bundok ng Baguio!'
    ]
  },
  {
    id: 'act5', num: 5, title: 'Act V: Halalan sa Barangay & Ancestral Home',
    period: 'Month 2–3 · Days 36–55', reward: 2600, xp: 170, karma: 8,
    introNpc: 'kapitan',
    introLines: [
      'Jun-Jun! Magreretiro na ako bilang Kapitan — gusto ng taumbayan na ikaw ang lumaban kontra sa partido ni Conyo Kyle!',
      'Mag-ipon ng 35+ Karma, manalo sa Barangay Captain Election sa Barangay Hall, at i-upgrade ang Bahay ni Nanay sa 2nd/3rd Floor Mansion!'
    ],
    completeLines: [
      'MABUHAY SI KAPITAN JUN-JUN REYES! At ang ganda na ng Ancestral Mansion ninyo ni Nanay Rosa!'
    ]
  },
  {
    id: 'act6', num: 6, title: 'Act VI: Golden Legacy of Maligaya Crossing',
    period: 'Month 3+ · Days 56–90+', reward: 5000, xp: 250, karma: 12,
    introNpc: 'nanay',
    introLines: [
      'Anak, Kapitan ka na ng buong Maligaya Crossing! Tuparin na natin ang pinakamalaking pangarap para sa bayan!',
      'Magpatayo ng 3+ Master Plan Mega-Projects, bumili ng Vespa o Owner-Type Jeep, mag-donate ng 10+ relics sa Museum, at magpa-Grand Handaan!'
    ],
    completeLines: [
      '🏆 ALAMAT NG MALIGAYA CROSSING! Mula sa simpleng iskolar hanggang pinakamamahal na Kapitan at Negosyante ng Pilipinas!'
    ]
  }
];

// Cute Animated Circular NPC Neighbor Side-Quest Bubbles (Timed with polite 80-115s cooldown!)
export const RANDOM_BUBBLE_QUESTS = [
  {
    id: 'bq_toda', npc: 'kuyabert', name: 'Kuya Bert (TODA)', role: 'TODA Dispatcher',
    text: 'Jun-Jun! May nagmamadaling VIP pasahero sa TODA! Tara drive ng Tricycle — +₱150+ agad!',
    btn: '🛺 DRIVE TODA!', kind: 'toda'
  },
  {
    id: 'bq_courier', npc: 'alingnena', name: 'Aling Nena', role: 'Sari-Sari Store',
    text: 'Paki-deliver naman itong mainit na order sa kapitbahay, anak! May +₱140+ delivery fee at tip!',
    btn: '📦 ACCEPT DELIVERY!', kind: 'courier'
  },
  {
    id: 'bq_quiz', npc: 'bea', name: 'Ate Bea', role: 'Dean’s Lister',
    text: 'Uy Jun-Jun! Quick 1-question pop quiz review habang naglalakad? +10% Aral & ₱75 merienda treat!',
    btn: '📚 QUICK QUIZ!', kind: 'popquiz'
  },
  {
    id: 'bq_eco', npc: 'kapitan', name: 'Kapitan Tiago', role: 'Barangay Hall',
    text: 'May Bayanihan Eco-Patrol cleanup tayo sa kalye! Pulutin ang 6 kalakal spots para sa ₱160 + 3 Karma!',
    btn: '♻️ ECO-PATROL!', kind: 'ecopatrol'
  },
  {
    id: 'bq_kakanin', npc: 'marites', name: 'Aling Marites', role: 'Chismis & Tips',
    text: 'Psst Jun-Jun! Mainit pa ang chismis — alam mo bang may Golden Bullseye bonus na sa Kanto Bilyaran at 4 na rides sa bagong Open-Air Perya?',
    btn: '📍 PIN PERYA!', kind: 'tip_perya'
  },
  {
    id: 'bq_ihaw', npc: 'kuyaboy', name: 'Kuya Boy', role: 'Ihaw-Ihaw Master',
    text: 'Pareng Jun-Jun! Dami ng customer sa ihawan ngayon — tulungan mo akong mag-flip ng isaw for extra cash!',
    btn: '🔥 GRILL SHIFT!', kind: 'ihaw'
  }
];

