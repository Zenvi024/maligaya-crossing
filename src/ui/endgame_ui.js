// =========================================================================
// v21 ENDGAME, COZY LIFE & GRAND 3X BAGUIO INTERACTIONS MODULE
// Covers: Kapitan Election & 5 Town Master Plan Projects, Multi-City
// Business Franchise, 3rd-Floor Mansion + Garage + 6 3D Interior Decor,
// Vehicle Showroom (Vespa & Owner-Type Jeep + Paint), Shovel Digging,
// Heritage Artifact Wing, Ligawan Dates, Handaan Party, Pet Tricks &
// 3D Pet Accessories, and all 10 Grand 3x Baguio City landmarks!
// =========================================================================

import {
  ITEMS, MASTER_PLAN_PROJECTS, HOME_DECOR_ITEMS, HERITAGE_ARTIFACTS,
  VEHICLE_COLORS, PET_ACCESSORIES, OUTFITS
} from '../data.js';
import { ctx, clamp, unlockAch, gainXP, addHeart, recordAlmanac, countMuseumDonations, saveGame } from '../state.js';

export function openMasterPlanModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  if (!g.masterPlan) g.masterPlan = {};

  if (!g.kapitanWon) {
    const canRun = g.karma >= 5 || g.day >= 4 || g.creativeMode || g.mode === 'sandbox';
    const html = `
      <p style="font-size:18px;color:#fde68a;margin-bottom:8px;">🗳️ <b>BARANGAY MALIGAYA ELECTION CAMPAIGN!</b></p>
      <p style="font-size:17px;margin-bottom:10px;">
        Lead Maligaya Crossing as <b>Barangay Captain / SK Chair</b>! Winning unlocks the <b>5 Visible 3D Town Master Plan Mega-Projects</b> (Fiesta Concert Stage, Night Food Park, Cobblestone Plaza, Solar E-Jeepney Fleet &amp; Golden Welcome Arches)!
      </p>
      <div class="item-row">
        <div class="item-info">
          <div class="item-name">✨ Campaign Readiness</div>
          <div class="item-desc">Need Karma ≥ 5 (Current: ${g.karma}) OR Day ≥ 4 (Current: Day ${g.day}) · Campaign Fee: ₱500</div>
        </div>
        <button class="px-btn primary" id="mp-run-btn" ${canRun ? '' : 'disabled'}>🗳️ RUN FOR KAPITAN (₱500)</button>
      </div>
    `;
    ui.openModal('🗳️ BARANGAY ELECTION', html);
    const btn = document.getElementById('mp-run-btn');
    if (btn) btn.onclick = () => {
      if (!g.creativeMode && g.money < 500) { ui.addToast('Kulang ₱500 para sa campaign tarpaulins!', 'warn'); return; }
      if (!g.creativeMode) { g.money -= 500; g.dailyExpense += 500; }
      g.kapitanWon = true;
      g.karma += 8;
      g.mood = clamp(g.mood + 30, 0, 100);
      gainXP(80);
      unlockAch('kapitan');
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      if (ctx.world && ctx.world.launchFireworkBurst) ctx.world.launchFireworkBurst(0, 16, 10);
      ui.addToast('🎖️ LANDSLIDE VICTORY! Ikaw na ang Kapitan ng Maligaya!', 'gold');
      g.gcMessages.unshift({ who: '🏛️ Barangay Council', txt: 'Mabuhay Kapitan Jun-Jun! Bukas na ang Town Master Plan sa Barangay Hall!' });
      ui.showMessengerPopup('🏛️', 'Barangay Council', 'Mabuhay Kapitan Jun-Jun! Bukas na ang Town Master Plan!');
      ui.updateHUD();
      saveGame();
      openMasterPlanModal();
    };
    return;
  }

  const builtCount = Object.values(g.masterPlan).filter(Boolean).length;
  let html = `<p style="font-size:17px;color:#4ade80;margin-bottom:8px;">🎖️ <b>KAPITAN JUN-JUN'S TOWN MASTER PLAN</b> (${builtCount}/${MASTER_PLAN_PROJECTS.length} Built — Instantly Appears in 3D!)</p><div class="item-list">`;
  MASTER_PLAN_PROJECTS.forEach(p => {
    const owned = !!g.masterPlan[p.id];
    html += `<div class="item-row">
      <div class="item-info">
        <div class="item-name">${p.name} ${owned ? '<span style="color:#4ade80;">✓ BUILT IN 3D</span>' : ''}</div>
        <div class="item-desc">${p.desc}</div>
      </div>
      <button class="px-btn ${owned ? '' : 'green'}" data-mp="${p.id}" ${owned ? 'disabled' : ''}>${owned ? 'BUILT' : (g.creativeMode ? 'FREE' : '₱' + p.price)}</button>
    </div>`;
  });
  html += `</div>`;
  ui.openModal('🏛️ BARANGAY MASTER PLAN (3D)', html);

  document.querySelectorAll('[data-mp]').forEach(b => {
    b.onclick = () => {
      const p = MASTER_PLAN_PROJECTS.find(x => x.id === b.dataset.mp);
      if (!p || g.masterPlan[p.id]) return;
      const cost = g.creativeMode ? 0 : p.price;
      if (g.money < cost) { ui.addToast(`Kulang pera! Need ₱${cost}.`, 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.masterPlan[p.id] = true;
      g.karma += 8; g.mood = clamp(g.mood + 20, 0, 100);
      gainXP(50);
      if (ctx.world) {
        ctx.world.syncTownUpgrades();
        if (ctx.world.launchFireworkBurst) ctx.world.launchFireworkBurst(0, 16, 6);
      }
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🌟 ${p.name} CONSTRUCTED IN 3D!`, 'gold');
      ui.updateHUD();
      saveGame();
      openMasterPlanModal();
    };
  });
}

export function openFranchiseEmpireModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  const b = g.business;
  const dailyEst = (b.level === 0 ? 0 : (b.level === 1 ? 160 : (b.level === 2 ? 320 : 540)))
    + (b.cbdBranch ? 420 : 0) + (b.baguioBranch ? 480 : 0);

  let html = `
    <p style="font-size:17px;color:#fde68a;">🏢 <b>JUN-JUN'S MULTI-CITY FRANCHISE EMPIRE</b></p>
    <p style="font-size:16px;margin:4px 0 8px;">HQ Level: <b>Lv.${b.level}</b> · Stock: <b>${b.stock}</b> · Auto-Staff: <b>${b.autoStaff ? '✅ HIRED' : '❌'}</b> · Est. Daily Base: <b style="color:#4ade80;">₱${dailyEst}/day</b></p>
    <div class="item-list">
  `;

  if (b.pendingProfit > 0) {
    html += `<div class="item-row">
      <div class="item-info"><div class="item-name">💰 Pending Franchise Profits</div><div class="item-desc">Ready to collect across all branches!</div></div>
      <button class="px-btn green" id="fr-collect">COLLECT ₱${b.pendingProfit}</button>
    </div>`;
  }

  const nextCost = b.level === 0 ? 600 : (b.level === 1 ? 1000 : 1800);
  if (b.level < 3) {
    html += `<div class="item-row">
      <div class="item-info"><div class="item-name">⬆️ ${b.level === 0 ? 'Open Maligaya HQ Cart' : (b.level === 1 ? 'Upgrade to Milk Tea Shop' : 'Upgrade to 24H Franchise HQ')}</div><div class="item-desc">Boosts main town daily passive income!</div></div>
      <button class="px-btn primary" id="fr-uphq">${g.creativeMode ? 'FREE' : '₱' + nextCost}</button>
    </div>`;
  }

  html += `<div class="item-row">
    <div class="item-info"><div class="item-name">📦 Restock Wholesale Crates (Owned: ${g.inventory.wholesale || 0})</div><div class="item-desc">Doubles daily sales profit! Buy crates at Palengke or Supermart.</div></div>
    <button class="px-btn" id="fr-restock" ${(g.inventory.wholesale || 0) > 0 ? '' : 'disabled'}>+1 STOCK</button>
  </div>`;

  html += `<div class="item-row">
    <div class="item-info"><div class="item-name">👩‍🍳 Hire Auto-Restocking Branch Manager ${b.autoStaff ? '<span style="color:#4ade80;">✓ HIRED</span>' : ''}</div><div class="item-desc">Automatically keeps ALL branches stocked every morning for 2× revenue!</div></div>
    <button class="px-btn ${b.autoStaff ? '' : 'blue'}" id="fr-staff" ${b.autoStaff || b.level < 1 ? 'disabled' : ''}>${b.autoStaff ? 'HIRED' : (g.creativeMode ? 'FREE' : '₱1,600')}</button>
  </div>`;

  html += `<div class="item-row">
    <div class="item-info"><div class="item-name">🏙️ Expand to Makati CBD Pop-Up Branch ${b.cbdBranch ? '<span style="color:#4ade80;">✓ OPEN IN 3D</span>' : ''}</div><div class="item-desc">Builds a real 3D kiosk in Makati CBD! +₱420/day passive profit!</div></div>
    <button class="px-btn ${b.cbdBranch ? '' : 'green'}" id="fr-cbd" ${b.cbdBranch || b.level < 1 ? 'disabled' : ''}>${b.cbdBranch ? 'OPEN' : (g.creativeMode ? 'FREE' : '₱2,200')}</button>
  </div>`;

  html += `<div class="item-row">
    <div class="item-info"><div class="item-name">🌲 Expand to Grand Baguio Session Café ${b.baguioBranch ? '<span style="color:#4ade80;">✓ OPEN IN 3D</span>' : ''}</div><div class="item-desc">Builds a real 3D Session Road café in Grand Baguio! +₱480/day!</div></div>
    <button class="px-btn ${b.baguioBranch ? '' : 'green'}" id="fr-bag" ${b.baguioBranch || b.level < 1 ? 'disabled' : ''}>${b.baguioBranch ? 'OPEN' : (g.creativeMode ? 'FREE' : '₱2,500')}</button>
  </div></div>`;

  ui.openModal('🧋 MULTI-CITY FRANCHISE HQ', html);

  const wire = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  wire('fr-collect', () => {
    const p = b.pendingProfit; b.pendingProfit = 0; g.money += p; g.dailyIncome += p;
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast(`💰 Collected ₱${p} Franchise Profits!`, 'gold');
    ui.updateHUD(); saveGame(); openFranchiseEmpireModal();
  });
  wire('fr-uphq', () => {
    const cost = g.creativeMode ? 0 : nextCost;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost; b.level++;
    unlockAch('negosyante'); gainXP(40);
    if (ctx.world) ctx.world.syncTownUpgrades();
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast(`🧋 Business HQ upgraded to Level ${b.level}!`, 'gold');
    ui.updateHUD(); saveGame(); openFranchiseEmpireModal();
  });
  wire('fr-restock', () => {
    if ((g.inventory.wholesale || 0) <= 0) return;
    g.inventory.wholesale--; b.stock += 2;
    ui.addToast('📦 Added +2 Business Stock!', 'gold');
    ui.updateHUD(); openFranchiseEmpireModal();
  });
  wire('fr-staff', () => {
    const cost = g.creativeMode ? 0 : 1600;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost; b.autoStaff = true; b.staffHired = true;
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast('👩‍🍳 Auto-Restocking Branch Manager hired!', 'gold');
    ui.updateHUD(); saveGame(); openFranchiseEmpireModal();
  });
  wire('fr-cbd', () => {
    const cost = g.creativeMode ? 0 : 2200;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost; b.cbdBranch = true;
    unlockAch('tycoon'); gainXP(55);
    if (ctx.world) ctx.world.syncTownUpgrades();
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast('🏙️ Makati CBD Franchise Branch OPENED IN 3D!', 'gold');
    ui.updateHUD(); saveGame(); openFranchiseEmpireModal();
  });
  wire('fr-bag', () => {
    const cost = g.creativeMode ? 0 : 2500;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost; b.baguioBranch = true;
    unlockAch('tycoon'); gainXP(60);
    if (ctx.world) ctx.world.syncTownUpgrades();
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast('🌲 Grand Baguio Session Café Branch OPENED IN 3D!', 'gold');
    ui.updateHUD(); saveGame(); openFranchiseEmpireModal();
  });
}

export function openHomeDecorModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  if (!g.homeDecor) g.homeDecor = {};

  let html = `<p style="font-size:17px;color:#fde68a;margin-bottom:6px;">🏰 <b>BAHAY #14 MANSION EXPANSION &amp; 3D INTERIOR DECOR</b></p><div class="item-list">`;

  // 3rd Floor Ancestral Mansion & Garage
  html += `<div class="item-row">
    <div class="item-info">
      <div class="item-name">🏰 3rd-Floor Ancestral Mansion &amp; Rooftop Balkonahe ${g.homeReno.thirdFloor ? '<span style="color:#4ade80;">✓ BUILT</span>' : ''}</div>
      <div class="item-desc">Crowning Pinoy ancestral rooftop terrace with lanterns &amp; golden crest!</div>
    </div>
    <button class="px-btn ${g.homeReno.thirdFloor ? '' : 'primary'}" id="hd-3f" ${g.homeReno.thirdFloor ? 'disabled' : ''}>${g.homeReno.thirdFloor ? 'OWNED' : (g.creativeMode ? 'FREE' : '₱3,200')}</button>
  </div>`;

  html += `<div class="item-row">
    <div class="item-info">
      <div class="item-name">🚙 Side Carport Garage (Bahay #14) ${g.homeReno.garage ? '<span style="color:#4ade80;">✓ BUILT</span>' : ''}</div>
      <div class="item-desc">Covered concrete garage beside Bahay ni Nanay for your Vespa &amp; Owner-Type Jeep!</div>
    </div>
    <button class="px-btn ${g.homeReno.garage ? '' : 'blue'}" id="hd-gar" ${g.homeReno.garage ? 'disabled' : ''}>${g.homeReno.garage ? 'OWNED' : (g.creativeMode ? 'FREE' : '₱1,400')}</button>
  </div>`;

  // 6 Placeable 3D Interior Furniture Sets
  HOME_DECOR_ITEMS.forEach(item => {
    const owned = !!g.homeDecor[item.id];
    html += `<div class="item-row">
      <div class="item-info">
        <div class="item-name">${item.name} ${owned ? '<span style="color:#4ade80;">✓ PLACED IN 3D</span>' : ''}</div>
        <div class="item-desc">${item.desc}</div>
      </div>
      <button class="px-btn ${owned ? '' : 'green'}" data-hd="${item.id}" ${owned ? 'disabled' : ''}>${owned ? 'PLACED' : (g.creativeMode ? 'FREE' : '₱' + item.price)}</button>
    </div>`;
  });
  html += `</div>`;
  if (g.homeDecor.home_videoke) {
    html += `<div style="margin-top:10px;text-align:center;"><button class="px-btn purple" id="hd-sing">🎤 SING FREE HOME PLATINUM VIDEOKE!</button></div>`;
  }
  ui.openModal('🛋️ BAHAY MANSION & 3D INTERIOR', html);

  const b3 = document.getElementById('hd-3f');
  if (b3) b3.onclick = () => {
    const cost = g.creativeMode ? 0 : 3200;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost;
    g.homeReno.secondFloor = true; g.homeReno.thirdFloor = true;
    unlockAch('mansion_owner'); gainXP(70);
    if (ctx.world) ctx.world.syncBahayRenoMeshes();
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast('🏰 3-STORY ANCESTRAL MANSION BUILT ON BAHAY #14!', 'gold');
    ui.updateHUD(); saveGame(); openHomeDecorModal();
  };
  const bGar = document.getElementById('hd-gar');
  if (bGar) bGar.onclick = () => {
    const cost = g.creativeMode ? 0 : 1400;
    if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
    g.money -= cost; g.dailyExpense += cost; g.homeReno.garage = true;
    if (ctx.world) ctx.world.syncBahayRenoMeshes();
    if (ctx.AudioSys) ctx.AudioSys.sfxGood();
    ui.addToast('🚙 Bahay #14 Side Garage constructed in 3D!', 'gold');
    ui.updateHUD(); saveGame(); openHomeDecorModal();
  };
  document.querySelectorAll('[data-hd]').forEach(btn => {
    btn.onclick = () => {
      const it = HOME_DECOR_ITEMS.find(x => x.id === btn.dataset.hd);
      if (!it || g.homeDecor[it.id]) return;
      const cost = g.creativeMode ? 0 : it.price;
      if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.homeDecor[it.id] = true;
      g.mood = clamp(g.mood + 14, 0, 100);
      if (ctx.world) ctx.world.syncBahayRenoMeshes();
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🛋️ ${it.name} placed inside Bahay #14!`, 'gold');
      ui.updateHUD(); saveGame(); openHomeDecorModal();
    };
  });
  const bSing = document.getElementById('hd-sing');
  if (bSing) bSing.onclick = () => {
    ui.closeModal();
    if (ctx.minigames.startRhythmVideoke) ctx.minigames.startRhythmVideoke();
  };
}

export function openVehicleShowroomModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  const vehicles = [
    { key: 'bmx',       name: '🚲 Classic Kalye BMX',            price: 450,  speed: '1.55×', desc: 'Agile neighborhood bike for Town & Baguio!' },
    { key: 'ebike',     name: '🛵 Barangay E-Bike',              price: 900,  speed: '1.85×', desc: 'Silent electric scooter with smooth cruise!' },
    { key: 'tricycle',  name: '🛺 Pinoy TODA Tricycle',          price: 950,  speed: '1.94×', desc: 'Iconic Pinoy sidecar trike! Drive freely & take TODA passenger shifts!' },
    { key: 'vespa',     name: '🛵 Vintage Pinoy Vespa Scooter',  price: 1650, speed: '2.05×', desc: 'Stylish customizable scooter with working night headlight!' },
    { key: 'ownerjeep', name: '🚙 Custom Pinoy Owner-Type Jeep', price: 3600, speed: '2.28×', desc: 'Iconic chrome/painted Filipino Owner-Type Jeep! Fastest ride in Town & Baguio!' }
  ];

  let html = `<p style="font-size:17px;color:#fde68a;margin-bottom:6px;">🚙 <b>MANG TONY MOTORS · RIDES &amp; CUSTOM PAINT SHOP</b></p><div class="item-list">`;
  vehicles.forEach(v => {
    const owned = !!g.rides[v.key];
    const active = g.riding === v.key;
    html += `<div class="item-row">
      <div class="item-info">
        <div class="item-name">${v.name} <span style="color:#38bdf8;font-size:15px;">(${v.speed})</span> ${active ? '<span style="color:#4ade80;">● DRIVING</span>' : ''}</div>
        <div class="item-desc">${v.desc}</div>
      </div>
      ${owned
        ? `<button class="px-btn ${active ? 'primary' : 'green'}" data-drive="${v.key}">${active ? 'DISMOUNT' : 'DRIVE NOW'}</button>`
        : `<button class="px-btn blue" data-buyv="${v.key}">${g.creativeMode ? 'FREE' : '₱' + v.price}</button>`}
    </div>`;
  });
  html += `</div>`;

  // Paint Shop Swatches
  html += `<div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.14);">
    <div style="font-size:17px;color:#38bdf8;margin-bottom:6px;">🎨 <b>Custom Paint Finish</b> (Vespa &amp; Owner-Type Jeep — ₱150/repaint):</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;">`;
  VEHICLE_COLORS.forEach(vc => {
    const isCur = g.vehiclePaint === vc.id;
    html += `<button class="px-btn ${isCur ? 'active-opt' : ''}" data-paint="${vc.id}">${vc.name}${isCur ? ' ✓' : ''}</button>`;
  });
  html += `</div></div>`;

  ui.openModal('🚙 VEHICLE SHOWROOM & PAINT SHOP', html);

  document.querySelectorAll('[data-buyv]').forEach(btn => {
    btn.onclick = () => {
      const v = vehicles.find(x => x.key === btn.dataset.buyv);
      const cost = g.creativeMode ? 0 : v.price;
      if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.rides[v.key] = true;
      g.riding = v.key;
      g.preferredVehicle = v.key;
      unlockAch('bike_king');
      if (v.key === 'ownerjeep') unlockAch('jeep_driver');
      gainXP(45);
      if (ctx.world) ctx.world.syncRideMesh();
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🎉 Purchased & driving ${v.name}!`, 'gold');
      ui.updateHUD(); saveGame(); openVehicleShowroomModal();
    };
  });
  document.querySelectorAll('[data-drive]').forEach(btn => {
    btn.onclick = () => {
      const k = btn.dataset.drive;
      g.riding = g.riding === k ? null : k;
      if (g.riding) g.preferredVehicle = k;
      if (ctx.world) ctx.world.syncRideMesh();
      ui.addToast(g.riding ? `🚙 Now cruising on ${k.toUpperCase()}!` : '🚶 Dismounted vehicle.');
      openVehicleShowroomModal();
    };
  });
  document.querySelectorAll('[data-paint]').forEach(btn => {
    btn.onclick = () => {
      const pid = btn.dataset.paint;
      if (g.vehiclePaint === pid) return;
      const cost = g.creativeMode ? 0 : 150;
      if (g.money < cost) { ui.addToast('Need ₱150 for custom paint!', 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.vehiclePaint = pid;
      if (ctx.world) ctx.world.syncRideMesh();
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🎨 Repainted vehicle to ${pid.toUpperCase()}!`, 'gold');
      ui.updateHUD(); saveGame(); openVehicleShowroomModal();
    };
  });
}

export function digStarCrack(digSpot) {
  const g = ctx.game;
  const ui = ctx.ui;
  if (!g.gear.shovel && !g.creativeMode) {
    ui.addToast("⛏️ Need a Barangay Shovel (Pala)! Buy at Kuya Danny's Hardware (₱140)!", 'warn');
    return;
  }
  if (!g.digSpotsDug) g.digSpotsDug = {};
  if (g.digSpotsDug[digSpot.id]) return;

  g.digSpotsDug[digSpot.id] = true;
  if (ctx.world && ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();

  // Weighted roll favoring unowned artifacts!
  const unfound = HERITAGE_ARTIFACTS.filter(a => !(g.almanac && g.almanac.artifacts && g.almanac.artifacts[a.id]));
  const pool = (unfound.length > 0 && Math.random() < 0.72) ? unfound : HERITAGE_ARTIFACTS;
  const art = pool[Math.floor(Math.random() * pool.length)];
  const itemKey = 'art_' + art.id;
  g.inventory[itemKey] = (g.inventory[itemKey] || 0) + 1;
  recordAlmanac('artifacts', art.id);
  unlockAch('archaeologist');
  gainXP(32);
  g.energy = clamp(g.energy - 5, 0, 100);
  g.mood = clamp(g.mood + 12, 0, 100);

  if (ctx.AudioSys) ctx.AudioSys.sfxGood();
  if (ctx.world && ctx.world.launchFireworkBurst) ctx.world.launchFireworkBurst(digSpot.x, 3.0, digSpot.z);
  ui.addPopup3D(digSpot.x, 2.5, digSpot.z, `⛏️ UNEARTHED ${art.icon} ${art.name}!`, '#fde047');
  ui.addToast(`⛏️ Dug up ${art.icon} ${art.name} (${art.rarity})! Donate at Nature Museum!`, 'gold');
  ui.updateHUD();
  saveGame();
}

export function openMuseumHeritageModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  if (!g.almanac) g.almanac = { crops: {}, trees: {}, animals: {}, fish: {}, bugs: {}, artifacts: {}, donated: {} };
  if (!g.almanac.donated) g.almanac.donated = {};

  let donCount = 0;
  let html = `<p style="font-size:17px;color:#fde68a;margin-bottom:8px;">⛏️ <b>NORTH HERITAGE ARTIFACT &amp; FOSSIL WING</b><br><span style="color:#cbd5e1;font-size:15px;">Dig glowing golden Star Cracks in Town, Farm &amp; Grand Baguio using your Shovel (Pala), then donate them here to display in 3D glass cases!</span></p><div class="item-list">`;

  HERITAGE_ARTIFACTS.forEach(art => {
    const k = 'art_' + art.id;
    const donated = !!g.almanac.donated[k];
    if (donated) donCount++;
    const have = g.inventory[k] || 0;
    html += `<div class="item-row">
      <div class="item-info">
        <div class="item-name">${art.icon} ${art.name} <span style="font-size:14px;color:#38bdf8;">[${art.rarity}]</span> ${donated ? '<span style="color:#4ade80;">✓ ON DISPLAY</span>' : ''}</div>
        <div class="item-desc">${art.desc}</div>
      </div>
      ${donated
        ? `<button class="px-btn" disabled>DISPLAYED</button>`
        : (have > 0
          ? `<button class="px-btn green" data-donart="${art.id}">DONATE (+₱${Math.round(art.price * 0.75)})</button>`
          : `<button class="px-btn" disabled>UNDISCOVERED</button>`)}
    </div>`;
  });
  html += `</div><p style="margin-top:8px;font-size:15px;color:#38d9a9;">Heritage Wing Completion: <b>${donCount}/${HERITAGE_ARTIFACTS.length}</b> · Total Museum Donations: <b>${countMuseumDonations()}</b></p>`;

  ui.openModal('🏛️ HERITAGE ARTIFACTS GALLERY', html);
  document.querySelectorAll('[data-donart]').forEach(btn => {
    btn.onclick = () => {
      const art = HERITAGE_ARTIFACTS.find(a => a.id === btn.dataset.donart);
      const k = 'art_' + art.id;
      if (!art || (g.inventory[k] || 0) <= 0 || g.almanac.donated[k]) return;
      g.inventory[k]--;
      g.almanac.donated[k] = true;
      const grant = Math.round(art.price * 0.75);
      g.money += grant; g.dailyIncome += grant;
      g.karma += 3; g.mood = clamp(g.mood + 15, 0, 100);
      addHeart('clara', 'Curator Ate Clara', 1);
      gainXP(40);
      if (countMuseumDonations() >= 3) unlockAch('curator');
      if (ctx.world && ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🏛️ Donated ${art.name}! +₱${grant} Heritage Grant!`, 'gold');
      ui.updateHUD(); saveGame(); openMuseumHeritageModal();
    };
  });
}

export function openLigawanDateModal(npcKey) {
  const g = ctx.game;
  const ui = ctx.ui;
  const configs = {
    bea: {
      name: 'Ate Bea', avatar: '👩🏻‍🎓', reqHearts: 3, cost: 160,
      title: '💕 SUNSET HALO-HALO & CINEPLEX LIGAWAN DATE',
      story: 'Naglakad kayo ni Ate Bea sa golden takipsilim ng Plaza Maligaya, nag-share ng Special Halo-Halo, at nanood ng romance movie sa Makati Cineplex! "Salamat Jun-Jun — ikaw ang paborito kong kasama sa barangay!" 💖'
    },
    clara: {
      name: 'Curator Ate Clara', avatar: '👩🏽‍🏫', reqHearts: 3, cost: 180,
      title: '💕 STARLIGHT MUSEUM & SESSION ROAD COFFEE DATE',
      story: 'Nag-kape kayo ni Ate Clara habang pinagmamasdan ang mga kumikislap na alitaptap at bituin! "Ang saya ng Museum dahil sa mga tuklas mo, Jun-Jun. Tara ulit sa susunod!" 💖'
    },
    kuyaboy: {
      name: 'Chef Kuya Boy', avatar: '🍢', reqHearts: 3, cost: 140,
      title: '🔥 BARRIO BARKADA GRILL & VIDEOKE HANGOUT',
      story: 'Nag-midnight ihaw feast kayo ni Kuya Boy — unli isaw, BBQ, at kantahan ng OPM classic hits hanggang umaga! "Solid ka talaga tol! Best barkada forever!" 🔥'
    }
  };
  const cfg = configs[npcKey];
  if (!cfg) return;
  const curH = g.hearts[npcKey] || 0;
  if (curH < cfg.reqHearts && !g.creativeMode) {
    ui.addToast(`💕 Reach ${cfg.reqHearts} Hearts with ${cfg.name} first (Current: ${curH}/5 — give Sampaguita or Bouquets!).`, 'warn');
    return;
  }
  const cost = g.creativeMode ? 0 : cfg.cost;
  if (g.money < cost) { ui.addToast(`Kulang ₱${cost} para sa date!`, 'warn'); return; }
  g.money -= cost; g.dailyExpense += cost;
  if (!g.datesDone) g.datesDone = {};
  g.datesDone[npcKey] = true;
  g.hearts[npcKey] = 5;
  g.mood = 100;
  g.energy = clamp(g.energy + 25, 0, 100);
  g.karma += 3;
  gainXP(45);
  if (ctx.AudioSys) ctx.AudioSys.sfxGood();
  ui.openModal(cfg.title, `
    <div style="text-align:center;font-size:48px;margin:4px 0;">${cfg.avatar} 💖 🧑🏽</div>
    <p style="font-size:19px;line-height:1.4;color:#fef3c7;">${cfg.story}</p>
    <div style="margin-top:12px;padding:8px 10px;background:rgba(240,101,149,0.18);border:1px solid #f06595;border-radius:8px;font-size:16px;color:#fbcfe8;">
      💖 Max Friendship/Romance (5/5 Hearts!) · +100% Saya · +25 Lakas · +3 Karma!
    </div>
  `);
  ui.updateHUD(); saveGame();
}

export function hostHandaanParty() {
  const g = ctx.game;
  const ui = ctx.ui;
  if (g.handaanDay === g.day && !g.creativeMode) {
    ui.addToast('🎉 You already hosted a Barangay Handaan today! Host again tomorrow!', 'warn');
    return;
  }
  const cost = g.creativeMode ? 0 : 450;
  if (g.money < cost) { ui.addToast('Kulang ₱450 para sa lechon kawali, pancit at lumpia!', 'warn'); return; }
  g.money -= cost; g.dailyExpense += cost;
  g.handaanDay = g.day;
  g.hunger = 100; g.energy = clamp(g.energy + 35, 0, 100); g.mood = 100; g.karma += 5;
  ['nanay', 'bea', 'kuyaboy', 'alingnena', 'clara'].forEach(k => {
    g.hearts[k] = Math.min(5, (g.hearts[k] || 0) + 1);
  });
  gainXP(50);
  if (ctx.AudioSys) ctx.AudioSys.sfxGood();
  if (ctx.world && ctx.world.launchFireworkBurst) ctx.world.launchFireworkBurst(g.player.x, 12, g.player.z);
  g.gcMessages.unshift({ who: '👩🏽 Nanay Rosa', txt: 'Ang saya ng Handaan natin, Jun-Jun! Busog lahat ng kapitbahay sa Pancit, Lumpia at Buko Salad! 🎉' });
  ui.showMessengerPopup('👩🏽', 'Nanay Rosa', 'Ang saya ng Handaan natin! Busog lahat ng kapitbahay! 🎉');
  ui.openModal('🎉 BARANGAY HANDAAN PARTY!', `
    <div style="text-align:center;font-size:42px;margin:4px 0;">🍲 🍢 🎤 🎆</div>
    <p style="font-size:19px;line-height:1.4;color:#fef3c7;">
      Punong-puno ang bakuran ni Nanay ng tawanan, videoke, pancit bihon, lumpiang shanghai, at malamig na buko juice! Dumating sina Nanay Rosa, Ate Bea, Kuya Boy, Aling Nena, at Curator Ate Clara!
    </p>
    <p style="margin-top:8px;color:#4ade80;font-size:17px;">✨ ALL Neighbors +1 Heart · 100% Gutom &amp; Saya · +35 Lakas · +5 Karma!</p>
  `);
  ui.updateHUD(); saveGame();
}

export function openPetTricksModal() {
  const g = ctx.game;
  const ui = ctx.ui;
  if (!g.petTricks) g.petTricks = { sit: true, spin: false, highfive: false, fetch: false };
  if (!g.petAcc) g.petAcc = { bandana: false, mini_buri: false, gold_bow: false };

  const tricks = [
    { id: 'sit',      name: '🐾 Sit & Wag Tail',      cost: 0,   desc: 'Bantay sits happily! (+10 Saya)' },
    { id: 'spin',     name: '🌀 360° Fiesta Spin',    cost: 120, desc: 'Bantay spins in joyful circles! (+15 Saya)' },
    { id: 'highfive', name: '✋ Paw High-Five',       cost: 160, desc: 'Cute high-five! (+18 Saya, +1 Karma)' },
    { id: 'fetch',    name: '🦴 Lucky Coin Fetch',    cost: 240, desc: 'Bantay fetches buried coins (+₱35–₱75 once per day!)' }
  ];

  let html = `<p style="font-size:17px;color:#fde68a;margin-bottom:6px;">🐕 <b>BANTAY &amp; MUNING — PET TRICKS &amp; 3D ACCESSORIES</b><br><span style="color:#94a3b8;font-size:15px;">Your adopted pets also roam happily inside your Backyard Farm!</span></p><div class="item-list">`;
  tricks.forEach(tr => {
    const learned = !!g.petTricks[tr.id];
    html += `<div class="item-row">
      <div class="item-info"><div class="item-name">${tr.name}</div><div class="item-desc">${tr.desc}</div></div>
      ${learned
        ? `<button class="px-btn green" data-dotrick="${tr.id}">DO TRICK!</button>`
        : `<button class="px-btn blue" data-learntrick="${tr.id}">TRAIN (${g.creativeMode ? 'FREE' : '₱' + tr.cost})</button>`}
    </div>`;
  });
  html += `</div><div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.14);">
    <div style="font-size:17px;color:#38bdf8;margin-bottom:6px;">👒 <b>3D Pet Accessories</b> (Visible on Bantay &amp; Muning in Town + Farm!):</div>
    <div class="item-list">`;
  PET_ACCESSORIES.forEach(pa => {
    const owned = !!g.petAcc[pa.id];
    const eq = g.activePetAcc === pa.id;
    html += `<div class="item-row">
      <div class="item-info"><div class="item-name">${pa.name} ${eq ? '<span style="color:#4ade80;">● WORN</span>' : ''}</div><div class="item-desc">${pa.desc}</div></div>
      ${owned
        ? `<button class="px-btn ${eq ? 'primary' : 'green'}" data-eqpacc="${pa.id}">${eq ? 'REMOVE' : 'EQUIP 3D'}</button>`
        : `<button class="px-btn purple" data-buypacc="${pa.id}">${g.creativeMode ? 'FREE' : '₱' + pa.price}</button>`}
    </div>`;
  });
  html += `</div></div>`;

  ui.openModal('🐾 PET TRICKS & 3D WARDROBE', html);

  document.querySelectorAll('[data-learntrick]').forEach(btn => {
    btn.onclick = () => {
      const tr = tricks.find(x => x.id === btn.dataset.learntrick);
      const cost = g.creativeMode ? 0 : tr.cost;
      if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.petTricks[tr.id] = true;
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`🐾 Bantay learned ${tr.name}!`, 'gold');
      ui.updateHUD(); saveGame(); openPetTricksModal();
    };
  });
  document.querySelectorAll('[data-dotrick]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dotrick;
      g.mood = clamp(g.mood + 15, 0, 100);
      if (id === 'highfive' && g.flags.highFiveDay !== g.day) {
        g.flags.highFiveDay = g.day;
        g.karma += 1;
      }
      if (id === 'fetch') {
        if (g.flags.fetchDay !== g.day) {
          g.flags.fetchDay = g.day;
          const find = 35 + Math.floor(Math.random() * 41);
          g.money += find; g.dailyIncome += find;
          ui.addToast(`🦴 Good boy Bantay! Fetched ₱${find} shiny coins!`, 'gold');
        } else {
          ui.addToast('🦴 Bantay happily fetched the stick! (+15 Saya)', 'gold');
        }
      } else {
        ui.addToast(`🐾 Bantay performed ${id.toUpperCase()}! Good boy! (+15 Saya)`, 'gold');
      }
      if (ctx.world && ctx.world.aspinMesh) {
        ctx.world.aspinMesh.rotation.y += Math.PI * 1.5;
      }
      if (ctx.AudioSys) ctx.AudioSys.sfxBark();
      ui.updateHUD();
    };
  });
  document.querySelectorAll('[data-buypacc]').forEach(btn => {
    btn.onclick = () => {
      const pa = PET_ACCESSORIES.find(x => x.id === btn.dataset.buypacc);
      const cost = g.creativeMode ? 0 : pa.price;
      if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
      g.money -= cost; g.dailyExpense += cost;
      g.petAcc[pa.id] = true; g.activePetAcc = pa.id;
      if (ctx.world && ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
      if (ctx.AudioSys) ctx.AudioSys.sfxGood();
      ui.addToast(`👒 Equipped ${pa.name} on your pets in 3D!`, 'gold');
      ui.updateHUD(); saveGame(); openPetTricksModal();
    };
  });
  document.querySelectorAll('[data-eqpacc]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.eqpacc;
      g.activePetAcc = g.activePetAcc === id ? null : id;
      if (ctx.world && ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
      ui.addToast(g.activePetAcc ? `👒 Pets wearing ${id}!` : 'Removed pet accessory.');
      saveGame(); openPetTricksModal();
    };
  });
}

// =========================================================================
// GRAND 3X BAGUIO CITY INTERACTION HANDLER (ALL 10 LANDMARKS!)
// =========================================================================
export function handleGrandBaguioSpot(id) {
  const g = ctx.game;
  const ui = ctx.ui;

  if (id === 'bag_bus') {
    if (ctx.AudioSys) ctx.AudioSys.sfxHorn();
    ui.exitInterior();
    return true;
  }
  if (id === 'bag_lake') {
    ui.showDialogue('Burnham Park Boatman', 'Lagoon Swan Boats', '🚣',
      'Malamig ang simoy ng hangin sa expanded Burnham Lagoon! Sakay na sa Swan Boat — ₱60 lang, +45 Saya at +15 Lakas!', [
        { label: '🚣 Ride Swan Boat (₱60)', style: 'green', action: () => {
          if (g.money < 60 && !g.creativeMode) { ui.addToast('Kulang ₱60!', 'warn'); return; }
          if (!g.creativeMode) { g.money -= 60; g.dailyExpense += 60; }
          g.mood = clamp(g.mood + 45, 0, 100); g.energy = clamp(g.energy + 15, 0, 100);
          g.timeMin += 35; gainXP(20);
          if (ctx.AudioSys) ctx.AudioSys.sfxGood();
          ui.addToast('🦢 Romantic Swan Boat cruise across Burnham Lagoon! +45 Saya!', 'gold');
          ui.updateHUD(); saveGame();
        }},
        { label: 'Mamaya na', style: '' }
      ]);
    return true;
  }
  if (id === 'bag_stall') {
    ui.openGenericShop('🍓 BAGUIO PUBLIC MARKET · PASALUBONG', 'Fresh La Trinidad strawberries, steaming Strawberry Taho & Good Shepherd Lengua de Gato!', ['straw_taho', 'strawberry', 'lengua', 'seed_benguet_berry', 'seed_ube'], false, 'std');
    return true;
  }
  if (id === 'bag_ukay') {
    const html = `
      <p style="font-size:17px;color:#f0abfc;margin-bottom:8px;">🧥 <b>HARRISON ROAD NIGHT MARKET &amp; UKAY-UKAY STRIP</b></p>
      <p style="font-size:16px;margin-bottom:8px;">Find cozy jackets, street snacks &amp; rare Cordillera treasures under the glowing Harrison Road market tents!</p>
      <div class="item-list">
        ${Object.values(OUTFITS).filter(o => o.price > 0).map(o => {
          const owned = !!g.ownedOutfits[o.id];
          const disc = Math.round(o.price * 0.75);
          return `<div class="item-row">
            <div class="item-info"><div class="item-name">${o.name} ${owned ? '(OWNED)' : ''}</div><div class="item-desc">${o.desc}</div></div>
            <button class="px-btn ${owned ? 'green' : 'purple'}" data-baguk="${o.id}" data-cost="${disc}">${owned ? 'WEAR' : '₱' + disc + ' (SALE!)'}</button>
          </div>`;
        }).join('')}
        <div class="item-row">
          <div class="item-info"><div class="item-name">🧣 Baguio Knitted Red Scarf (3D Wearable!)</div><div class="item-desc">Cozy pine-city scarf worn on Jun-Jun in 3D!</div></div>
          <button class="px-btn blue" id="bag-scarf">${ctx.playerAccState.scarf ? 'TOGGLE OFF' : 'WEAR / BUY (₱80)'}</button>
        </div>
      </div>`;
    ui.openModal('🧥 HARRISON NIGHT MARKET', html);
    document.querySelectorAll('[data-baguk]').forEach(btn => {
      btn.onclick = () => {
        const oid = btn.dataset.baguk;
        const cost = g.creativeMode ? 0 : Number(btn.dataset.cost);
        if (!g.ownedOutfits[oid]) {
          if (g.money < cost) { ui.addToast(`Kulang ₱${cost}!`, 'warn'); return; }
          g.money -= cost; g.dailyExpense += cost; g.ownedOutfits[oid] = true;
        }
        g.outfit = oid;
        if (ctx.world) ctx.world.applyPlayerOutfit();
        ui.addToast(`🧥 Wearing ${OUTFITS[oid].name}!`, 'gold');
        ui.updateHUD(); saveGame(); ui.closeModal();
      };
    });
    const scBtn = document.getElementById('bag-scarf');
    if (scBtn) scBtn.onclick = () => {
      if (!ctx.playerAccState.scarf && g.money < 80 && !g.creativeMode) { ui.addToast('Kulang ₱80!', 'warn'); return; }
      if (!ctx.playerAccState.scarf && !g.creativeMode) { g.money -= 80; g.dailyExpense += 80; }
      ctx.playerAccState.scarf = !ctx.playerAccState.scarf;
      if (ctx.world) ctx.world.syncPlayerAccessories();
      ui.addToast(ctx.playerAccState.scarf ? '🧣 Cozy Baguio Scarf equipped!' : 'Scarf tucked away.');
      ui.updateHUD(); saveGame(); ui.closeModal();
    };
    return true;
  }
  if (id === 'bag_session') {
    g.flags.baguioSessionVisited = true;
    if (g.flags.baguioMinesViewed) unlockAch('baguio_explorer');
    ui.openGenericShop('☕ SESSION ROAD HERITAGE CAFÉ', 'Sip steaming Cordillera Benguet Coffee & fresh pastries along cobblestone Session Road!', ['barako', 'straw_taho', 'ensaymada', 'lengua', 'bibingka'], false, 'std');
    return true;
  }
  if (id === 'bag_cathedral') {
    const doneToday = !g.creativeMode && g.flags.bagCathedralDay === g.day;
    ui.showDialogue('Baguio Cathedral Overlook', 'Our Lady of Atonement', '⛪',
      'Mula sa sikat na pink twin-spires ng Baguio Cathedral, tanaw ang buong Session Road at mga bundok ng Cordillera! Gusto mo bang magdasal at humingi ng basbas?', [
        { label: doneToday ? '🙏 Already received daily blessing today' : '🙏 Pray & Admire View (FREE 1×/day · +30 Saya, +4 Karma)', style: 'green', action: () => {
          if (doneToday) { ui.addToast('⛪ Peace & quiet at Baguio Cathedral (Daily blessing already received).', ''); return; }
          g.flags.bagCathedralDay = g.day;
          g.mood = clamp(g.mood + 30, 0, 100); g.energy = clamp(g.energy + 20, 0, 100);
          g.karma += 4; g.timeMin += 25; gainXP(25);
          if (ctx.AudioSys) ctx.AudioSys.sfxBell();
          ui.addToast('⛪ Peace & mountain blessing at Baguio Cathedral! +30 Saya, +4 Karma!', 'gold');
          ui.updateHUD(); saveGame();
        }},
        { label: 'Salamat po', style: '' }
      ]);
    return true;
  }
  if (id === 'bag_minesview') {
    g.flags.baguioMinesViewed = true;
    if (g.flags.baguioSessionVisited) unlockAch('baguio_explorer');
    const isEvening = (g.timeMin >= 1020 || g.timeMin < 360);
    ui.showDialogue('Mines View Brass Telescope', 'Cordillera Mountain Panorama', '🔭',
      isEvening
        ? '✨ NAPAKAGANDA! Libo-libong gintong ilaw ng mga bahay at kalsada ang kumikislap sa rolling hills at kabundukan ng Baguio at La Trinidad sa ilalim ng malamig na gabi!'
        : '🌄 Tanaw mula rito ang mga makukulay na terraced hillside villages sa rolling Cordillera mountains! Balik ka pagsapit ng 5:00 PM / gabi para makita ang kumikislap na city lights sa bundok!', [
        { label: '🌙 Toggle Sunset/Night Mountain Lights!', style: 'purple', action: () => {
          g.timeMin = isEvening ? 10 * 60 : 20 * 60;
          if (g.flags.bagMinesXpDay !== g.day) {
            g.flags.bagMinesXpDay = g.day;
            g.mood = clamp(g.mood + 35, 0, 100); gainXP(25);
          }
          if (ctx.world) ctx.world.syncSceneMode();
          ui.addToast(isEvening ? '☀️ Switched to Crisp Baguio Morning!' : '🌃 Switched to Twinkling Baguio Night Lights!', 'gold');
          ui.updateHUD(); saveGame();
        }},
        { label: '📸 Enter Photo Mode', style: 'blue', action: () => { if (ui.togglePhotoMode) ui.togglePhotoMode(); } },
        { label: 'Ganda ng view!', style: '' }
      ]);
    return true;
  }
  if (id === 'bag_wright') {
    ui.showDialogue('Wright Park Pony Guide', 'Pine Stables & Reflection Pool', '🐴',
      'Gusto mo bang sumakay sa mga cute na Baguio Pony (meron pang pink-mane tourist pony!) sa palibot ng Wright Park pine trail? ₱80 lang!', [
        { label: '🐴 Scenic Pony Ride (₱80 · +40 Saya, +20 XP)', style: 'green', action: () => {
          if (g.money < 80 && !g.creativeMode) { ui.addToast('Kulang ₱80!', 'warn'); return; }
          if (!g.creativeMode) { g.money -= 80; g.dailyExpense += 80; }
          g.mood = clamp(g.mood + 40, 0, 100); g.timeMin += 30; gainXP(25);
          if (ctx.AudioSys) ctx.AudioSys.sfxGood();
          ui.addToast('🐴 Yeehaw! Scenic Wright Park pony ride under the pine trees!', 'gold');
          ui.updateHUD(); saveGame();
        }},
        { label: 'Next time!', style: '' }
      ]);
    return true;
  }
  if (id === 'bag_johnhay') {
    const doneToday = !g.creativeMode && g.flags.bagJohnHayDay === g.day;
    ui.showDialogue('Camp John Hay Ranger', 'Yellow Trail Pine Picnic Grove', '🌲',
      'Ang bango ng mga pine needles at malamig ang hamog sa Camp John Hay! Pahinga muna sa red-checkered picnic table — libre ang fresh mountain air!', [
        { label: doneToday ? '🌲 Already rested at Pine Grove today' : '🌲 Pine Mist Picnic & Rest (1×/day · +45 Lakas, +35 Saya)', style: 'green', action: () => {
          if (doneToday) { ui.addToast('🌲 Already had today’s refreshing Camp John Hay picnic!', ''); return; }
          g.flags.bagJohnHayDay = g.day;
          g.energy = clamp(g.energy + 45, 0, 100); g.mood = clamp(g.mood + 35, 0, 100);
          g.timeMin += 35; gainXP(20);
          if (ctx.AudioSys) ctx.AudioSys.sfxGood();
          ui.addToast('🌲 Refreshed by Camp John Hay cool pine breeze! +45 Lakas!', 'gold');
          ui.updateHUD(); saveGame();
        }},
        { label: 'Maglalakad pa ako', style: '' }
      ]);
    return true;
  }
  if (id === 'bag_branch') {
    openFranchiseEmpireModal();
    return true;
  }
  return false;
}
