// =========================================================================
// SHARED RUNTIME CONTEXT, GAME STATE & COMPLETE SAVE/LOAD PARITY (v9 GRAND)
// =========================================================================

import {
  DIFFICULTIES, MARKET_STATES, ACHIEVEMENTS, STORAGE_PREFIX,
  CROPS, FRUIT_TREES, LIVESTOCK_TYPES, ITEMS
} from './data.js';

export const ctx = {
  selectedMode: 'story',
  selectedDiff: 'normal',
  game: null,
  keys: { left: false, right: false, forward: false, back: false, jump: false, rotL: false, rotR: false },
  joyVec: { x: 0, y: 0 }, // Smooth 360° mobile analog joystick input
  mobileControlMode: 'joystick', // 'joystick' | 'dpad'
  mobileHudExpanded: false,
  mobileMapOpen: false,
  activeModal: null,
  activeDialogue: null,
  nearbyTarget: null,
  phoneModalOpen: false,
  radialOpen: false,
  photoMode: false,
  photoDist: 18,
  photoFilterIdx: 0,
  displayedMoney: 150,
  lastTrackedMoney: null,
  gpsPin: null,
  popups: [],

  // Graphics settings (serialized & restored in saves + standalone prefs!)
  gfxSettings: {
    preset: 'vibrant',
    quality: 'medium', // 'low' | 'medium' | 'high'
    fov: 50,
    shadows: true,
    fog: true,
    vfx: true,
    uiScale: 'normal',
    cinemaGlow: true
  },

  // Wearable 3D accessories (fully serialized & synced on load/restart!)
  playerAccState: { shades: false, buri: false, scarf: false, sablay: false },

  // Runtime hooks filled by modules
  AudioSys: null,
  world: null,
  ui: {},
  minigames: {}
};

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function formatTime(min) {
  const t = Math.floor(min) % 1440;
  let h = Math.floor(t / 60);
  const m = t % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
}

export function defaultFarmState(isSandbox = false) {
  const plots = [];
  for (let i = 0; i < 36; i++) {
    plots.push({ crop: null, age: 0, watered: false, fertilized: false, star: false });
  }
  // Cozy Day 1 starter plots so Jun-Jun's backyard farm immediately blooms!
  plots[0] = { crop: 'kangkong', age: 1, watered: true,  fertilized: false, star: false }; // Ready to harvest!
  plots[1] = { crop: 'kamatis',  age: 1, watered: true,  fertilized: true,  star: false }; // Flowering!
  plots[2] = { crop: 'talong',   age: 0, watered: true,  fertilized: false, star: false }; // Sprouting!
  plots[3] = { crop: 'kalabasa', age: 2, watered: false, fertilized: false, star: false }; // Almost ready!

  const trees = [
    { type: 'calamansi', age: 2, hasFruit: true }, // Starter backyard Calamansi tree!
    { type: isSandbox ? 'mangga' : null, age: isSandbox ? 3 : 0, hasFruit: isSandbox },
    { type: null, age: 0, hasFruit: false },
    { type: null, age: 0, hasFruit: false },
    { type: null, age: 0, hasFruit: false }
  ];

  const animals = [
    { id: 1, type: 'manok', name: 'Putak', age: 2, fed: true, petted: false, ready: true, hearts: 2 }
  ];
  if (isSandbox) {
    animals.push(
      { id: 2, type: 'baboy', name: 'Biik',   age: 1, fed: true, petted: false, ready: false, hearts: 1 },
      { id: 3, type: 'itik',  name: 'Kwak',   age: 2, fed: true, petted: false, ready: true,  hearts: 2 }
    );
  }

  return {
    plots,
    trees,
    animals,
    nextAnimalId: animals.length + 1,
    upgrades: {
      coop: true,
      pigpen: isSandbox,
      pond: isSandbox,
      pasture: isSandbox,
      sprinklers: false,
      greenhouse: false,
      expandedPlots: isSandbox,
      helperHired: false,
      waterCanLv: 1
    },
    shippingBin: [], // { itemId, qty, unitPrice }
    yardDecor: {
      gumamela_pot: false,
      boug_arch: false,
      capiz_lantern: false,
      papag_bench: false,
      koi_pond: false,
      garden_swing: false,
      birdhouse: false,
      fairy_lights: false
    },
    lastFarmPayout: 0
  };
}

export function defaultState(mode = ctx.selectedMode, diff = ctx.selectedDiff) {
  const df = DIFFICULTIES[diff] || DIFFICULTIES.normal;
  const isSandbox = mode === 'sandbox';
  return {
    started: false,
    ended: false,
    paused: false,
    mode,
    difficulty: diff,
    creativeMode: false,
    sceneMode: 'town',
    savedTownPos: { x: -64, z: -16.2 },
    dailyIncome: 0,
    dailyExpense: 0,
    dailyStudyStart: isSandbox ? 50 : 15,
    dailyKarmaStart: 0,
    day: 1,
    timeMin: 17 * 60, // Every new game starts at 5:00 PM Golden Takipsilim Sunset!
    money: isSandbox ? 5000 : df.startMoney,
    bankSavings: 0,
    loanDebt: 0,
    billsPaid: 0,
    billsTarget: df.billsTarget,
    hunger: 90,
    energy: 95,
    mood: 80,
    study: isSandbox ? 50 : 15,
    karma: 0,
    kalakal: 0,
    weather: 'sunny', // sunny | rain | brownout | typhoon
    market: MARKET_STATES[0],
    xp: 0,
    skillPoints: isSandbox ? 5 : 1,
    skills: { talino: 0, diskarte: 0, karisma: 0, tibay: 0 },
    hearts: { nanay: 2, bea: 1, kuyaboy: 0, alingnena: 0, clara: 1 },
    career: null,
    achievements: {},
    business: { level: 0, pendingProfit: 0, stock: 0, staffHired: false, cbdBranch: false, baguioBranch: false, autoStaff: false },
    kapitanWon: false,
    masterPlan: { fiesta_stage: false, food_park: false, cobble_plaza: false, ejeep_fleet: false, golden_arch: false },
    homeDecor: { capiz_chandy: false, home_aqua: false, home_arcade: false, banig_rug: false, indoor_palms: false, home_videoke: false },
    datesDone: {},
    handaanDay: 0,
    festivalOverride: null, // null | 'bagsakan' | 'panagbenga' | 'lanterns' | 'pasko'
    petAdopted: false,
    bantayUpgraded: false,
    catAdopted: false,
    petTricks: { sit: true, spin: false, highfive: false, fetch: false },
    petAcc: { bandana: false, mini_buri: false, gold_bow: false },
    activePetAcc: null,
    bikeTuned: false,
    vehiclePaint: 'chrome',
    digSpotsDug: {},
    muning: { x: -42, z: 68 },
    dailyQuests: { sipa: false, carwash: false, halohalo: false, claimed: {} },
    garden: { planted: true, ready: true },
    farm: defaultFarmState(isSandbox),
    almanac: { crops: {}, trees: { calamansi: true }, animals: { manok: true }, fish: {}, bugs: {}, artifacts: {}, donated: {} },
    farmRequestsDone: {},
    bagsakanWonDay: 0,
    condoOwned: false,
    berMonths: false,
    homeReno: { bed: false, aircon: false, pc: false, tv: false, secondFloor: false, thirdFloor: false, garage: false },
    townProj: { solar: false, garden: false, court: false },
    rides: { bmx: isSandbox, ebike: false, vespa: false, tricycle: isSandbox, ownerjeep: false },
    riding: null,
    preferredVehicle: null,
    gymMember: false,
    todaShift: null,
    todaCompleted: 0,
    ecoPatrol: null,
    medMission: null,
    medMissionsCompleted: 0,
    delivery: null,
    deliveryCooldown: 0,
    bubbleCooldown: 35,
    storyAct: 1,
    commuting: null,
    gcMessages: [
      { who: '👩🏽 Nanay Rosa', txt: 'Jun-Jun, may malaking Backyard Farm tayo sa likod ng Bahay #14! May hinog nang Kangkong at si Putak ang manok natin!' },
      { who: '🛺 Maligaya TODA', txt: 'Bagong TODA Tricycle Terminal bukas na sa South Blvd! Mag-drive ng 3D Tricycle at magsakay ng pasahero for ₱95–₱180!' }
    ],
    inventory: {
      pandesal: 1, kopiko: 1, raw_rice: 1, raw_egg: 1,
      seed_kangkong: 2, seed_kamatis: 2, chicken_feed: 3, fertilizer: 1
    },
    gear: {
      payong: false, reviewer: false, scicalc: false, minifan: false,
      tsinelas: false, powerbank: false, fishing_rod: isSandbox, bug_net: isSandbox, shovel: isSandbox,
      smartwatch: false, headphones: false, drone_cam: false, espresso_maker: false, solar_panels: false,
      acoustic_guitar: false, ukulele_pro: false
    },
    ownedOutfits: { polo: true },
    outfit: 'polo',
    camMode: 0,
    camAngle: 0,
    camPitch: 0.34,
    flags: {
      dayIntroShown: 0,
      stipendClaimed: false,
      nanayCured: false,
      beaNotesGot: false,
      barangayErrandDay: 0,
      clinicVolDay: 0,
      churchPrayDay: 0,
      haircutDay: 0,
      floodRescueDay: 0,
      kodigoBought: false,
      caughtCheating: false,
      examTaken: false,
      examScore: 0,
      dogPettedDay: 0,
      endlessMode: isSandbox,
      baguioMinesViewed: false,
      baguioSessionVisited: false,
      chatDay: {}
    },
    player: { x: -64, y: 0, z: -16.2, vx: 0, vy: 0, vz: 0, yaw: 0, onGround: true, walkPhase: 0 },
    taho: { x: -24, z: -16.0, dir: 1, yellTimer: 0 },
    aspin: { x: 4, z: 6, dir: 1 },
    tanod: { x: -12, z: 4, dir: 1 },
    collectibles: [],
    lightningAlpha: 0
  };
}

export function resetPlayerAccessories() {
  ctx.playerAccState.shades = false;
  ctx.playerAccState.buri = false;
  ctx.playerAccState.scarf = false;
  ctx.playerAccState.sablay = false;
  if (ctx.world && ctx.world.syncPlayerAccessories) ctx.world.syncPlayerAccessories();
}

export function recordAlmanac(cat, id) {
  const g = ctx.game;
  if (!g.almanac) g.almanac = { crops: {}, trees: {}, animals: {}, fish: {}, bugs: {}, artifacts: {}, donated: {} };
  if (!g.almanac[cat]) g.almanac[cat] = {};
  const isNew = !g.almanac[cat][id];
  g.almanac[cat][id] = true;
  if (isNew && ctx.ui.addToast) {
    ctx.ui.addToast(`📖 New Almanac Entry Logged! (${cat.toUpperCase()})`, 'gold');
  }
  return isNew;
}

export function countMuseumDonations() {
  const d = (ctx.game && ctx.game.almanac && ctx.game.almanac.donated) || {};
  return Object.values(d).filter(Boolean).length;
}

export function advanceFarmDay(newWeather) {
  const g = ctx.game;
  if (!g.farm) g.farm = defaultFarmState(g.mode === 'sandbox');
  const f = g.farm;
  const helper = !!f.upgrades.helperHired;
  const autoWater = (newWeather === 'rain' || newWeather === 'typhoon' || f.upgrades.sprinklers || helper);
  const stormDamage = (newWeather === 'typhoon' && !f.upgrades.greenhouse);
  const hasCarabao = f.animals.some(a => a.type === 'kalabaw');

  // 1. Advance crops
  f.plots.forEach(pl => {
    if (!pl.crop) {
      pl.watered = autoWater;
      return;
    }
    const def = CROPS[pl.crop];
    if (!def) { pl.crop = null; return; }
    if (pl.watered || helper) {
      pl.age += pl.fertilized ? 1.5 : 1;
      if (pl.age >= def.growDays) {
        pl.age = def.growDays;
        if (pl.fertilized && Math.random() < 0.55) pl.star = true;
      }
    }
    // Typhoon can blow away unshielded sprouts (unless greenhouse is built!)
    if (stormDamage && pl.age < def.growDays && Math.random() < 0.15) {
      pl.watered = true;
    } else {
      pl.watered = autoWater;
    }
  });

  // 2. Advance fruit orchard trees
  f.trees.forEach(tr => {
    if (!tr.type) return;
    const def = FRUIT_TREES[tr.type];
    if (!def) return;
    tr.age++;
    if (tr.age >= def.growDays && !tr.hasFruit) {
      if ((tr.age - def.growDays) % def.regrowDays === 0) tr.hasFruit = true;
    }
  });

  // 3. Advance livestock growth & daily produce (Kuya Enteng auto-feeds & ships ready eggs/milk!)
  f.animals.forEach(an => {
    const def = LIVESTOCK_TYPES[an.type];
    if (!def) return;
    if (helper && an.ready && def.produceId) {
      f.shippingBin.push({ itemId: def.produceId, qty: 1, unitPrice: def.sellValue || 45 });
      an.ready = false;
    }
    if (an.fed || helper) {
      an.age++;
      if (an.age >= def.adultDays) an.ready = true;
      if (an.petted || helper) an.hearts = Math.min(5, (an.hearts || 0) + 1);
    }
    an.fed = helper;
    an.petted = false;
  });

  // 4. Process overnight Palengke Shipping Crate payout!
  let farmPayout = 0;
  if (Array.isArray(f.shippingBin) && f.shippingBin.length > 0) {
    f.shippingBin.forEach(entry => {
      const baseVal = entry.unitPrice || (ITEMS[entry.itemId] ? ITEMS[entry.itemId].price : 20);
      farmPayout += Math.round(baseVal * entry.qty * (hasCarabao ? 1.25 : 1.0));
    });
    f.shippingBin = [];
  }
  f.lastFarmPayout = farmPayout;
  if (farmPayout > 0) g.money += farmPayout;

  // Reset daily farm requests & daily glowing star-crack dig spots!
  g.farmRequestsDone = {};
  g.digSpotsDug = {};
  if (ctx.world && ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();

  if (ctx.world && ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
  return farmPayout;
}

export function priceWithMods(base, cat = 'std') {
  const g = ctx.game;
  const df = DIFFICULTIES[g.difficulty] || DIFFICULTIES.normal;
  let p = base * df.priceMult;
  if (cat === 'raw') p *= g.market.rawMult;
  if (cat === 'mall') p *= g.market.mallMult;
  if (g.karma >= 5) p *= 0.9;
  else if (g.karma <= -3) p *= 1.15;
  p *= (1 - g.skills.karisma * 0.06);
  return Math.max(5, Math.round(p));
}

export function workPayBonus(base, isTech = false, isCivic = false) {
  const g = ctx.game;
  let m = 1 + g.skills.diskarte * 0.15 + (g.gear && g.gear.smartwatch ? 0.15 : 0);
  if (isTech && g.career === 'tech') m += 0.4;
  if (isCivic && g.career === 'councilor') m += 0.4;
  if (g.outfit === 'barong' && isCivic) base += 30;
  return Math.round(base * m);
}

export function studyGainBonus(base) {
  const g = ctx.game;
  let gain = base * (1 + g.skills.talino * 0.15 + (g.career === 'law' ? 0.35 : 0));
  if (g.gear.reviewer) gain *= 1.3;
  if (g.gear.scicalc) gain *= 1.2;
  if (g.gear.headphones) gain *= 1.2;
  return Math.round(gain);
}

export function unlockAch(id) {
  const g = ctx.game;
  if (g.achievements[id]) return;
  g.achievements[id] = true;
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a) {
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    if (ctx.ui.addToast) ctx.ui.addToast(`🏆 MEDALYA UNLOCKED: ${a.icon} ${a.name}!`, 'gold');
    if (ctx.world && ctx.world.syncBahayRenoMeshes) ctx.world.syncBahayRenoMeshes();
  }
}

export function gainXP(amount) {
  const g = ctx.game;
  g.xp += amount;
  while (g.xp >= 100) {
    g.xp -= 100;
    g.skillPoints++;
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    if (ctx.ui.addToast) ctx.ui.addToast('⭐ LEVEL UP! +1 Skill Point [K]!', 'gold');
  }
}

export function addHeart(npcKey, npcName, bonus = 0) {
  const g = ctx.game;
  if (bonus > 0) {
    g.hearts[npcKey] = Math.min(5, (g.hearts[npcKey] || 0) + bonus);
    if (ctx.ui.addPopup3D) ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `💖 ${npcName} +${bonus} (${g.hearts[npcKey]}/5)`, '#f06595');
    return;
  }
  const k = npcKey + '_' + g.day;
  if (g.flags.chatDay[k]) return;
  g.flags.chatDay[k] = true;
  g.hearts[npcKey] = Math.min(5, (g.hearts[npcKey] || 0) + (g.skills.karisma >= 2 ? 2 : 1));
  if (ctx.ui.addPopup3D) ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `❤️ ${npcName} (${g.hearts[npcKey]}/5)`, '#f06595');
}

export function serializeState() {
  const g = ctx.game;
  return {
    v: 9,
    savedAt: new Date().toLocaleString(),
    mode: g.mode,
    difficulty: g.difficulty,
    creativeMode: !!g.creativeMode,
    sceneMode: g.sceneMode,
    savedTownPos: { x: g.savedTownPos.x, z: g.savedTownPos.z },
    dailyIncome: g.dailyIncome || 0,
    dailyExpense: g.dailyExpense || 0,
    dailyStudyStart: g.dailyStudyStart ?? g.study,
    dailyKarmaStart: g.dailyKarmaStart ?? g.karma,
    day: g.day,
    timeMin: Math.floor(g.timeMin),
    money: g.money,
    bankSavings: g.bankSavings,
    loanDebt: g.loanDebt,
    billsPaid: g.billsPaid,
    billsTarget: g.billsTarget,
    hunger: Math.round(g.hunger),
    energy: Math.round(g.energy),
    mood: Math.round(g.mood),
    study: Math.round(g.study),
    karma: g.karma,
    kalakal: g.kalakal,
    weather: g.weather,
    market: g.market,
    xp: g.xp,
    skillPoints: g.skillPoints,
    skills: { ...g.skills },
    hearts: { ...g.hearts },
    career: g.career,
    achievements: { ...g.achievements },
    business: { ...g.business },
    kapitanWon: !!g.kapitanWon,
    masterPlan: { ...(g.masterPlan || {}) },
    homeDecor: { ...(g.homeDecor || {}) },
    datesDone: { ...(g.datesDone || {}) },
    handaanDay: g.handaanDay || 0,
    festivalOverride: g.festivalOverride || null,
    petAdopted: !!g.petAdopted,
    bantayUpgraded: !!g.bantayUpgraded,
    catAdopted: !!g.catAdopted,
    petTricks: { ...(g.petTricks || {}) },
    petAcc: { ...(g.petAcc || {}) },
    activePetAcc: g.activePetAcc || null,
    bikeTuned: !!g.bikeTuned,
    vehiclePaint: g.vehiclePaint || 'chrome',
    digSpotsDug: { ...(g.digSpotsDug || {}) },
    muning: g.muning ? { x: g.muning.x, z: g.muning.z } : { x: -42, z: 68 },
    dailyQuests: {
      sipa: !!(g.dailyQuests && g.dailyQuests.sipa),
      carwash: !!(g.dailyQuests && g.dailyQuests.carwash),
      halohalo: !!(g.dailyQuests && g.dailyQuests.halohalo),
      claimed: { ...(g.dailyQuests && g.dailyQuests.claimed ? g.dailyQuests.claimed : {}) }
    },
    garden: { ...g.garden },
    farm: g.farm ? JSON.parse(JSON.stringify(g.farm)) : defaultFarmState(g.mode === 'sandbox'),
    almanac: g.almanac ? JSON.parse(JSON.stringify(g.almanac)) : { crops: {}, trees: {}, animals: {}, fish: {}, bugs: {}, artifacts: {}, donated: {} },
    farmRequestsDone: { ...(g.farmRequestsDone || {}) },
    bagsakanWonDay: g.bagsakanWonDay || 0,
    condoOwned: !!g.condoOwned,
    berMonths: !!g.berMonths,
    homeReno: { ...g.homeReno },
    townProj: { ...g.townProj },
    rides: { ...g.rides },
    riding: g.riding,
    preferredVehicle: g.preferredVehicle || null,
    gymMember: !!g.gymMember,
    todaCompleted: g.todaCompleted || 0,
    medMissionsCompleted: g.medMissionsCompleted || 0,
    storyAct: g.storyAct || 1,
    deliveryCooldown: Math.max(0, Math.round(g.deliveryCooldown || 0)),
    gcMessages: (g.gcMessages || []).slice(0, 30),
    inventory: { ...g.inventory },
    gear: { ...g.gear },
    ownedOutfits: { ...g.ownedOutfits },
    outfit: g.outfit,
    camMode: g.camMode || 0,
    camAngle: g.camAngle || 0,
    camPitch: typeof g.camPitch === 'number' ? g.camPitch : 0.34,
    flags: { ...g.flags, chatDay: { ...(g.flags.chatDay || {}) } },
    px: g.player.x,
    pz: g.player.z,
    playerAccState: { ...ctx.playerAccState },
    mobileControlMode: ctx.mobileControlMode || 'joystick',
    gfxSettings: { ...ctx.gfxSettings },
    audioSettings: ctx.AudioSys ? {
      enabled: !!ctx.AudioSys.enabled,
      musicVol: ctx.AudioSys.musicVol,
      sfxVol: ctx.AudioSys.sfxVol,
      trackMode: ctx.AudioSys.trackMode
    } : null
  };
}

export function applyLoadedState(d) {
  const g = defaultState(d.mode || 'story', d.difficulty || 'normal');
  const loadedMarket = (d.market && d.market.id)
    ? (MARKET_STATES.find(m => m.id === d.market.id) || d.market)
    : MARKET_STATES[0];

  const baseFarm = defaultFarmState(d.mode === 'sandbox');
  const loadedFarm = d.farm && typeof d.farm === 'object' ? {
    ...baseFarm,
    ...d.farm,
    upgrades: { ...baseFarm.upgrades, ...(d.farm.upgrades || {}) },
    yardDecor: { ...baseFarm.yardDecor, ...(d.farm.yardDecor || {}) },
    plots: Array.isArray(d.farm.plots) && d.farm.plots.length === 36 ? d.farm.plots : baseFarm.plots,
    trees: Array.isArray(d.farm.trees) && d.farm.trees.length === 5 ? d.farm.trees : baseFarm.trees,
    animals: Array.isArray(d.farm.animals) ? d.farm.animals : baseFarm.animals,
    shippingBin: Array.isArray(d.farm.shippingBin) ? d.farm.shippingBin : []
  } : baseFarm;

  const baseAlm = { crops: {}, trees: {}, animals: {}, fish: {}, bugs: {}, artifacts: {}, donated: {} };
  const loadedAlm = d.almanac && typeof d.almanac === 'object' ? {
    crops:     { ...(d.almanac.crops || {}) },
    trees:     { ...(d.almanac.trees || {}) },
    animals:   { ...(d.almanac.animals || {}) },
    fish:      { ...(d.almanac.fish || {}) },
    bugs:      { ...(d.almanac.bugs || {}) },
    artifacts: { ...(d.almanac.artifacts || {}) },
    donated:   { ...(d.almanac.donated || {}) }
  } : baseAlm;

  Object.assign(g, {
    creativeMode: !!d.creativeMode,
    sceneMode: d.sceneMode || 'town',
    savedTownPos: d.savedTownPos ? { x: d.savedTownPos.x ?? -64, z: d.savedTownPos.z ?? -16.2 } : { x: -64, z: -16.2 },
    dailyIncome: d.dailyIncome || 0,
    dailyExpense: d.dailyExpense || 0,
    dailyStudyStart: d.dailyStudyStart ?? (d.study ?? 15),
    dailyKarmaStart: d.dailyKarmaStart ?? (d.karma || 0),
    day: d.day || 1,
    timeMin: d.timeMin ?? (17 * 60),
    money: d.money ?? 150,
    bankSavings: d.bankSavings || 0,
    loanDebt: d.loanDebt || 0,
    billsPaid: d.billsPaid || 0,
    billsTarget: d.billsTarget || 1500,
    hunger: d.hunger ?? 85,
    energy: d.energy ?? 90,
    mood: d.mood ?? 75,
    study: d.study ?? 15,
    karma: d.karma || 0,
    kalakal: d.kalakal || 0,
    weather: d.weather || 'sunny',
    market: loadedMarket,
    xp: d.xp || 0,
    skillPoints: d.skillPoints || 0,
    skills: { ...g.skills, ...(d.skills || {}) },
    hearts: { ...g.hearts, ...(d.hearts || {}) },
    career: d.career || null,
    achievements: { ...(d.achievements || {}) },
    business: { ...g.business, ...(d.business || {}) },
    kapitanWon: !!d.kapitanWon,
    masterPlan: { ...g.masterPlan, ...(d.masterPlan || {}) },
    homeDecor: { ...g.homeDecor, ...(d.homeDecor || {}) },
    datesDone: { ...(d.datesDone || {}) },
    handaanDay: d.handaanDay || 0,
    festivalOverride: d.festivalOverride || null,
    petAdopted: !!d.petAdopted,
    bantayUpgraded: !!d.bantayUpgraded,
    catAdopted: !!d.catAdopted,
    petTricks: { ...g.petTricks, ...(d.petTricks || {}) },
    petAcc: { ...g.petAcc, ...(d.petAcc || {}) },
    activePetAcc: d.activePetAcc || null,
    bikeTuned: !!d.bikeTuned,
    vehiclePaint: d.vehiclePaint || 'chrome',
    digSpotsDug: { ...(d.digSpotsDug || {}) },
    muning: d.muning ? { x: d.muning.x ?? -42, z: d.muning.z ?? 68 } : { x: -42, z: 68 },
    dailyQuests: {
      sipa: !!(d.dailyQuests && d.dailyQuests.sipa),
      carwash: !!(d.dailyQuests && d.dailyQuests.carwash),
      halohalo: !!(d.dailyQuests && d.dailyQuests.halohalo),
      claimed: { ...(d.dailyQuests && d.dailyQuests.claimed ? d.dailyQuests.claimed : {}) }
    },
    garden: { ...g.garden, ...(d.garden || {}) },
    farm: loadedFarm,
    almanac: loadedAlm,
    farmRequestsDone: { ...(d.farmRequestsDone || {}) },
    bagsakanWonDay: d.bagsakanWonDay || 0,
    condoOwned: !!d.condoOwned,
    berMonths: !!d.berMonths,
    homeReno: { ...g.homeReno, ...(d.homeReno || {}) },
    townProj: { ...g.townProj, ...(d.townProj || {}) },
    rides: { ...g.rides, ...(d.rides || {}) },
    riding: d.riding || null,
    preferredVehicle: d.preferredVehicle || null,
    gymMember: !!d.gymMember,
    todaCompleted: d.todaCompleted || 0,
    medMissionsCompleted: d.medMissionsCompleted || 0,
    storyAct: d.storyAct || 1,
    deliveryCooldown: d.deliveryCooldown || 0,
    gcMessages: Array.isArray(d.gcMessages) ? d.gcMessages : g.gcMessages,
    inventory: { ...(d.inventory || {}) },
    gear: { ...g.gear, ...(d.gear || {}) },
    ownedOutfits: { polo: true, ...(d.ownedOutfits || {}) },
    outfit: d.outfit || 'polo',
    camMode: typeof d.camMode === 'number' ? d.camMode : 0,
    camAngle: typeof d.camAngle === 'number' ? d.camAngle : 0,
    camPitch: typeof d.camPitch === 'number' ? clamp(d.camPitch, -0.35, 1.15) : 0.34,
    flags: { ...g.flags, ...(d.flags || {}), chatDay: { ...((d.flags && d.flags.chatDay) || {}) } }
  });

  g.player.x = d.px ?? -64;
  g.player.z = d.pz ?? -16.2;
  g.player.y = 0;

  ctx.game = g;
  ctx.displayedMoney = g.money;
  ctx.lastTrackedMoney = g.money;

  // Restore wearable 3D accessories & mobile control preference
  const acc = d.playerAccState || {};
  ctx.playerAccState.shades = !!acc.shades;
  ctx.playerAccState.buri = !!acc.buri;
  ctx.playerAccState.scarf = !!acc.scarf;
  ctx.playerAccState.sablay = !!acc.sablay;
  if (d.mobileControlMode === 'dpad' || d.mobileControlMode === 'joystick') {
    ctx.mobileControlMode = d.mobileControlMode;
  }

  // Restore graphics settings if present
  if (d.gfxSettings && typeof d.gfxSettings === 'object') {
    Object.assign(ctx.gfxSettings, d.gfxSettings);
  }

  // Restore audio settings if present
  if (d.audioSettings && ctx.AudioSys) {
    if (typeof d.audioSettings.enabled === 'boolean') ctx.AudioSys.enabled = d.audioSettings.enabled;
    if (typeof d.audioSettings.musicVol === 'number') ctx.AudioSys.musicVol = clamp(d.audioSettings.musicVol, 0, 1);
    if (typeof d.audioSettings.sfxVol === 'number') ctx.AudioSys.sfxVol = clamp(d.audioSettings.sfxVol, 0, 1);
    if (d.audioSettings.trackMode) ctx.AudioSys.trackMode = d.audioSettings.trackMode;
    ctx.AudioSys.syncButton();
  }

  if (ctx.world) {
    ctx.world.syncSceneMode();
    ctx.world.syncRideMesh();
    ctx.world.syncBahayRenoMeshes();
    ctx.world.syncTownUpgrades();
    if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
    if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
    if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
    if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
    ctx.world.applyPlayerOutfit();
    ctx.world.syncPlayerAccessories();
  }
  if (ctx.ui.applyGfxSettings) ctx.ui.applyGfxSettings();
  if (ctx.ui.syncMobileControlMode) ctx.ui.syncMobileControlMode();
}

export function encodeSaveCode(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function decodeSaveCode(code) {
  const bin = atob(code.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

// ---- DUAL-LAYER INDEXEDDB BACKUP MIRROR (Protects progress if localStorage resets!) ----
const IDB_NAME = 'MaligayaCrossingBackupDB';
const IDB_STORE = 'saves';

function openBackupDB() {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

function mirrorSlotToIDB(sk, rawJson) {
  openBackupDB().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(rawJson, STORAGE_PREFIX + sk);
    } catch (e) {}
  });
}

export async function restoreMissingFromIDB() {
  const db = await openBackupDB();
  if (!db) return 0;
  let restored = 0;
  const keys = ['auto', 'slot1', 'slot2', 'slot3'];
  for (const sk of keys) {
    try {
      if (localStorage.getItem(STORAGE_PREFIX + sk)) continue;
      const raw = await new Promise((res) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(STORAGE_PREFIX + sk);
          req.onsuccess = () => res(req.result || null);
          req.onerror = () => res(null);
        } catch (e) { res(null); }
      });
      if (raw && typeof raw === 'string') {
        localStorage.setItem(STORAGE_PREFIX + sk, raw);
        restored++;
      }
    } catch (e) {}
  }
  return restored;
}

export function parseSavePayload(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('Empty save input');
  if (trimmed.startsWith('{')) return JSON.parse(trimmed);
  return decodeSaveCode(trimmed);
}

export function downloadSaveJsonFile() {
  const payload = serializeState();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const day = (ctx.game && ctx.game.day) || 1;
  a.href = url;
  a.download = `maligaya-crossing-day${day}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return a.download;
}

// ---- OPTIONAL SUPABASE CLOUD SYNC (Zero-Dependency REST Fetch!) ----
const CLOUD_CFG_KEY = STORAGE_PREFIX + 'cloud_cfg';

export function getCloudSyncConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { url: parsed.url || '', anonKey: parsed.anonKey || '', syncId: parsed.syncId || '' };
    }
  } catch (e) {}
  return { url: '', anonKey: '', syncId: '' };
}

export function saveCloudSyncConfig(cfg) {
  try {
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify({
      url: String(cfg.url || '').trim().replace(/\/+$/, ''),
      anonKey: String(cfg.anonKey || '').trim(),
      syncId: String(cfg.syncId || '').trim()
    }));
    return true;
  } catch (e) { return false; }
}

export async function pushSaveToSupabase(cfgInput) {
  const cfg = cfgInput || getCloudSyncConfig();
  const baseUrl = String(cfg.url || '').trim().replace(/\/+$/, '');
  const anonKey = String(cfg.anonKey || '').trim();
  const syncId = String(cfg.syncId || '').trim();
  if (!baseUrl || !anonKey || !syncId) throw new Error('Fill in Supabase URL, Anon Key & Sync ID first.');
  saveCloudSyncConfig({ url: baseUrl, anonKey, syncId });
  const payload = serializeState();
  const res = await fetch(`${baseUrl}/rest/v1/maligaya_saves?on_conflict=sync_id`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify({ sync_id: syncId, payload, updated_at: new Date().toISOString() })
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase HTTP ${res.status}: ${msg.slice(0, 120)}`);
  }
  return { ok: true, day: payload.day, money: payload.money };
}

export async function pullSaveFromSupabase(cfgInput) {
  const cfg = cfgInput || getCloudSyncConfig();
  const baseUrl = String(cfg.url || '').trim().replace(/\/+$/, '');
  const anonKey = String(cfg.anonKey || '').trim();
  const syncId = String(cfg.syncId || '').trim();
  if (!baseUrl || !anonKey || !syncId) throw new Error('Fill in Supabase URL, Anon Key & Sync ID first.');
  saveCloudSyncConfig({ url: baseUrl, anonKey, syncId });
  const q = encodeURIComponent(syncId);
  const res = await fetch(`${baseUrl}/rest/v1/maligaya_saves?sync_id=eq.${q}&select=payload,updated_at&limit=1`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`
    }
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase HTTP ${res.status}: ${msg.slice(0, 120)}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || !rows.length || !rows[0].payload) {
    throw new Error(`No cloud save found for Sync ID "${syncId}".`);
  }
  applyLoadedState(rows[0].payload);
  saveToSlot('auto');
  return { ok: true, day: ctx.game.day, money: ctx.game.money, updatedAt: rows[0].updated_at };
}

export function saveToSlot(sk = 'auto') {
  try {
    const raw = JSON.stringify(serializeState());
    localStorage.setItem(STORAGE_PREFIX + sk, raw);
    mirrorSlotToIDB(sk, raw);
    return true;
  } catch (e) {
    return false;
  }
}

export function loadFromSlot(sk = 'auto') {
  try {
    const r = localStorage.getItem(STORAGE_PREFIX + sk);
    if (!r) return false;
    applyLoadedState(JSON.parse(r));
    return true;
  } catch (e) {
    return false;
  }
}

export function getSlotMeta(sk) {
  try {
    const r = localStorage.getItem(STORAGE_PREFIX + sk);
    return r ? JSON.parse(r) : null;
  } catch (e) {
    return null;
  }
}

export function saveGame() {
  return saveToSlot('auto');
}

export function saveGfxPrefs() {
  try {
    localStorage.setItem(STORAGE_PREFIX + 'prefs', JSON.stringify({
      gfxSettings: ctx.gfxSettings,
      mobileControlMode: ctx.mobileControlMode || 'joystick',
      audio: ctx.AudioSys ? {
        musicVol: ctx.AudioSys.musicVol,
        sfxVol: ctx.AudioSys.sfxVol,
        enabled: ctx.AudioSys.enabled
      } : null
    }));
  } catch (e) {}
}

export function loadGfxPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + 'prefs');
    if (!raw) return;
    const p = JSON.parse(raw);
    if (p.gfxSettings) Object.assign(ctx.gfxSettings, p.gfxSettings);
    if (p.mobileControlMode === 'dpad' || p.mobileControlMode === 'joystick') {
      ctx.mobileControlMode = p.mobileControlMode;
    }
    if (p.audio && ctx.AudioSys) {
      if (typeof p.audio.musicVol === 'number') ctx.AudioSys.musicVol = clamp(p.audio.musicVol, 0, 1);
      if (typeof p.audio.sfxVol === 'number') ctx.AudioSys.sfxVol = clamp(p.audio.sfxVol, 0, 1);
      if (typeof p.audio.enabled === 'boolean') ctx.AudioSys.enabled = p.audio.enabled;
      ctx.AudioSys.syncButton();
    }
  } catch (e) {}
}
