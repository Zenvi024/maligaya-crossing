// =========================================================================
// SHOPS, SMARTPHONE OS, DAY PROGRESSION & INTERACTION HANDLERS
// ZERO silent money deductions: EVERY spend opens a clean choice modal!
// =========================================================================

import {
  ITEMS, HOME_RECIPES, ACHIEVEMENTS, CAREERS, OUTFITS, MARKET_STATES, DIFFICULTIES, getActiveFestival
} from '../data.js';
import {
  ctx, clamp, formatTime, defaultState, priceWithMods, workPayBonus, studyGainBonus,
  unlockAch, gainXP, addHeart, advanceFarmDay, serializeState, applyLoadedState, encodeSaveCode,
  decodeSaveCode, parseSavePayload, downloadSaveJsonFile, getCloudSyncConfig,
  pushSaveToSupabase, pullSaveFromSupabase,
  saveToSlot, loadFromSlot, getSlotMeta, saveGame, resetPlayerAccessories
} from '../state.js';
import { mountShopVignette } from './vignettes.js';
import { attachFarmAndShopsUI } from './farm_ui.js';
import {
  openMasterPlanModal, openFranchiseEmpireModal, openHomeDecorModal, openVehicleShowroomModal,
  digStarCrack, openMuseumHeritageModal, openLigawanDateModal, hostHandaanParty,
  openPetTricksModal, handleGrandBaguioSpot
} from './endgame_ui.js';

export function attachModalsAndInteractions(ui) {
  attachFarmAndShopsUI(ui);
  ui.openMasterPlanModal = openMasterPlanModal;
  ui.openFranchiseEmpireModal = openFranchiseEmpireModal;
  ui.openHomeDecorModal = openHomeDecorModal;
  ui.openVehicleShowroomModal = openVehicleShowroomModal;
  ui.openPetTricksModal = openPetTricksModal;
  ui.hostHandaanParty = hostHandaanParty;

  // Smooth Scene Fade Transitions
  ui.flashFade = (cb) => {
    const fd = document.getElementById('scene-fade');
    if (!fd) { cb(); return; }
    fd.style.opacity = '1';
    setTimeout(() => { cb(); setTimeout(() => { fd.style.opacity = '0'; }, 80); }, 200);
  };

  ui.enterInterior = (mode, sx, sz, msg) => {
    ui.flashFade(() => {
      const g = ctx.game;
      if (g.sceneMode === 'town') g.savedTownPos = { x: g.player.x, z: g.player.z };
      g.sceneMode = mode;
      g.player.x = sx; g.player.z = sz; g.player.y = 0; g.player.yaw = Math.PI;
      if (mode === 'mall') unlockAch('mall_rat');
      if (mode === 'farm') g.flags.visitedFarm = true;
      if (mode === 'baguio') g.flags.baguioVisited = true;
      ctx.world.syncSceneMode();
      ctx.AudioSys.sfxGood();
      ui.addToast(msg, 'gold');
      saveGame();
      ui.updateHUD();
    });
  };

  ui.exitInterior = () => {
    ui.flashFade(() => {
      const g = ctx.game;
      g.sceneMode = 'town';
      g.player.x = g.savedTownPos.x;
      g.player.z = g.savedTownPos.z;
      g.player.y = 0;
      ctx.world.syncSceneMode();
      ctx.AudioSys.sfxClick();
      ui.addToast('☀️ Lumabas ka pabalik sa Maligaya Crossing!', '');
      saveGame();
      ui.updateHUD();
    });
  };

  // ---- BUSINESS ----
  ui.openMyBusinessMenu = () => {
    const g = ctx.game;
    const lv = g.business.level;
    const names = ['Empty Plaza Lot (For Rent)', 'Lv 1: Siomai Cart (₱200/day)', 'Lv 2: Milk Tea Kiosk (₱480/day)', 'Lv 3: 24H Franchise HQ (₱900/day)'];
    const costs = [800, 1400, 2400];
    ui.openModal('🧋 YOUR OWN BUSINESS — Plaza Maligaya HQ', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Status: <strong style="color:#ffd166;">${names[lv]}</strong> · Pending: <strong style="color:#38d9a9;">₱${g.business.pendingProfit.toLocaleString()}</strong> · Stock Crates: <strong style="color:#38bdf8;">${g.business.stock || 0}</strong> (2x profit!)</p>
        <div style="margin-bottom:8px;"><button class="px-btn purple" id="biz-emp-btn">🏢 MULTI-CITY FRANCHISE BRANCHES (MAKATI &amp; BAGUIO) + AUTO-STAFF →</button></div>
        <div class="item-list" id="biz-list"></div>`;
      body.querySelector('#biz-emp-btn').addEventListener('click', () => openFranchiseEmpireModal());
      const list = body.querySelector('#biz-list');
      if (lv > 0) {
        const hasCrate = (g.inventory.wholesale || 0) > 0;
        const sr = document.createElement('div'); sr.className = 'item-row';
        sr.innerHTML = `<div class="item-info"><div class="item-name">📦 Restock Wholesale Crate (${g.inventory.wholesale || 0} in bag)</div><div class="item-desc">Doubles tomorrow's passive profit! Buy crates at Palengke or Supermart!</div></div>`;
        const sb = document.createElement('button'); sb.className = 'px-btn blue'; sb.textContent = 'STOCK +1'; sb.disabled = !hasCrate;
        sb.addEventListener('click', () => { g.inventory.wholesale--; g.business.stock = (g.business.stock || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.closeModal(); ui.openMyBusinessMenu(); });
        sr.appendChild(sb); list.appendChild(sr);

        const farmIds = Object.keys(g.inventory).filter(k => (g.inventory[k] || 0) > 0 && ITEMS[k] && ITEMS[k].type === 'produce');
        const totalFarmQty = farmIds.reduce((s, k) => s + (g.inventory[k] || 0), 0);
        const suppliedToday = !g.creativeMode && g.flags.bizSupplyDay === g.day;
        const fr = document.createElement('div'); fr.className = 'item-row'; fr.style.borderColor = '#4ade80';
        fr.innerHTML = `<div class="item-info"><div class="item-name">🌾 Supply Fresh Backyard Farm Produce (${totalFarmQty} in bag · 1×/day)</div><div class="item-desc">Trade 2 farm crops/eggs for +1 Stock Crate + ₱90 Farm-to-Table Bonus!</div></div>`;
        const fb = document.createElement('button'); fb.className = 'px-btn green'; fb.textContent = suppliedToday ? 'DONE TODAY' : 'SUPPLY 2'; fb.disabled = suppliedToday || totalFarmQty < 2;
        fb.addEventListener('click', () => {
          let need = 2;
          for (const fk of farmIds) {
            const take = Math.min(need, g.inventory[fk] || 0);
            g.inventory[fk] -= take; need -= take;
            if (need <= 0) break;
          }
          g.flags.bizSupplyDay = g.day;
          g.business.stock = (g.business.stock || 0) + 1;
          g.money += 90; g.dailyIncome = (g.dailyIncome || 0) + 90;
          ctx.AudioSys.sfxGood(); ui.addToast('🌾 Farm-to-Table Restock! +1 Crate & +₱90! (1×/day)', 'gold');
          saveGame(); ui.closeModal(); ui.openMyBusinessMenu();
        });
        fr.appendChild(fb); list.appendChild(fr);
      }
      if (lv > 0 && g.business.pendingProfit > 0) {
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">💰 Collect Daily Profits (₱${g.business.pendingProfit.toLocaleString()})</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'COLLECT';
        b.addEventListener('click', () => { g.money += g.business.pendingProfit; g.business.pendingProfit = 0; ctx.AudioSys.sfxGood(); saveGame(); ui.closeModal(); ui.openMyBusinessMenu(); });
        r.appendChild(b); list.appendChild(r);
      }
      if (lv < 3) {
        const cost = g.creativeMode ? 0 : costs[lv];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">🚀 ${lv === 0 ? 'Rent Lot & Open Siomai Cart' : 'Upgrade to ' + names[lv + 1]}</div><div class="item-desc">Visually upgrades your 3D stall &amp; earns passive daily profit!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `₱${cost.toLocaleString()}`; b.disabled = g.money < cost;
        b.addEventListener('click', () => {
          g.money -= cost; g.business.level++; unlockAch('negosyante'); ctx.world.syncTownUpgrades();
          ctx.AudioSys.sfxGood(); ui.addToast(`🧋 Business upgraded to Level ${g.business.level}!`, 'gold');
          saveGame(); ui.closeModal(); ui.openMyBusinessMenu();
        });
        r.appendChild(b); list.appendChild(r);
      }
    });
  };

  // ---- HOME KITCHEN ----
  ui.openHomeKitchen = () => {
    const g = ctx.game;
    ui.openModal('🍳 Bahay Kitchen — FREE Home-Cooked Meals!', (body) => {
      const hasEspresso = !!(g.gear && g.gear.espresso_maker);
      const espUsed = !g.creativeMode && g.flags.espressoDay === g.day;
      body.innerHTML = `<p style="margin-top:0;">Magluto nang <strong>LIBRE</strong> gamit ang raw ingredients mula sa Palengke! Mas nakakabusog kaysa fastfood!</p>
        <div style="font-size:16px;color:#8ce99a;margin-bottom:8px;">Pantry: 🌾 Bigas (${g.inventory.raw_rice || 0}) · 🥚 Itlog (${g.inventory.raw_egg || 0}) · 🥩 Pork (${g.inventory.raw_pork || 0}) · 🥬 Gulay (${g.inventory.raw_veg || 0})</div>
        <div class="item-list" id="cook-list"></div>`;
      const list = body.querySelector('#cook-list');
      if (hasEspresso) {
        const er = document.createElement('div'); er.className = 'item-row'; er.style.borderColor = '#fbbf24';
        er.innerHTML = `<div class="item-info"><div class="item-name">☕ Fresh Barako Espresso Shot (1×/day FREE!)</div><div class="item-desc">From your GadjetHub Espresso Machine! +35 Lakas · +15 Saya · 10 mins</div></div>`;
        const eb = document.createElement('button'); eb.className = 'px-btn primary'; eb.textContent = espUsed ? 'BREWED ✓' : 'BREW FREE'; eb.disabled = espUsed;
        eb.addEventListener('click', () => {
          g.flags.espressoDay = g.day;
          g.energy = clamp(g.energy + 35, 0, 100); g.mood = clamp(g.mood + 15, 0, 100);
          ctx.AudioSys.sfxGood(); ui.closeModal();
          ui.addToast('☕ Fresh Barako Espresso! +35 Lakas & +15 Saya!', 'gold');
          ui.advanceTime(10); saveGame();
        });
        er.appendChild(eb); list.appendChild(er);
      }
      HOME_RECIPES.forEach(rc => {
        const canCook = Object.entries(rc.req).every(([k, v]) => (g.inventory[k] || 0) >= v);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${rc.name}</div><div class="item-desc">${rc.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'COOK FREE!'; b.disabled = !canCook;
        b.addEventListener('click', () => {
          Object.entries(rc.req).forEach(([k, v]) => g.inventory[k] -= v);
          g.hunger = clamp(g.hunger + rc.hunger, 0, 100);
          g.energy = clamp(g.energy + rc.energy, 0, 100);
          g.mood = clamp(g.mood + rc.mood, 0, 100);
          unlockAch('home_chef'); gainXP(20); ctx.AudioSys.sfxGood(); ui.closeModal();
          ui.addPopup3D(g.player.x, 2.8, g.player.z, `🍳 Sarap ng luto! +${rc.hunger} Gutom`, '#ff922b');
          ui.advanceTime(25); saveGame();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // ---- HOME RENOVATIONS ----
  ui.openHomeRenovations = () => {
    const g = ctx.game;
    ui.openModal('🛋️ Bahay ni Nanay — 3D Home Renovations', (body) => {
      const renos = [
        { k: 'bed',         icon: '🛏️', name: 'Real Framed Bed & Mattress',    price: 450,  desc: 'Replaces banig in 3D! +22 Mood every morning!' },
        { k: 'tv',          icon: '📺', name: 'Flat-Screen TV for Nanay',      price: 700,  desc: 'Adds 3D wall TV! +2 Nanay Hearts & daily Mood!' },
        { k: 'aircon',      icon: '❄️', name: 'Split-Type Aircon Unit',        price: 900,  desc: 'Adds 3D AC! Brownout-proof + +25% Home Study!' },
        { k: 'pc',          icon: '🖥️', name: 'Gaming & Study PC Setup',       price: 1200, desc: 'Adds 3D PC on Desk! Do Encoding Gigs from Home!' },
        { k: 'secondFloor', icon: '🏠', name: '2nd-Story Concrete Expansion',  price: 1800, desc: 'Visibly builds a full 2nd floor & terrace on Bahay ni Nanay in 3D town!' }
      ];
      body.innerHTML = `<p style="margin-top:0;">Visible 3D upgrades inside Bahay #14! Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list" id="reno-list"></div>`;
      const list = body.querySelector('#reno-list');
      renos.forEach(rn => {
        const own = !!g.homeReno[rn.k];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${rn.icon} ${rn.name} ${own ? '(INSTALLED)' : ''}</div><div class="item-desc">${rn.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn ' + (own ? '' : 'green'); b.textContent = own ? 'DONE' : `₱${rn.price.toLocaleString()}`; b.disabled = own || g.money < rn.price;
        b.addEventListener('click', () => {
          g.money -= rn.price; g.homeReno[rn.k] = true;
          if (rn.k === 'tv') g.hearts.nanay = Math.min(5, g.hearts.nanay + 2);
          ctx.world.syncBahayRenoMeshes();
          if (Object.values(g.homeReno).filter(Boolean).length >= 2) unlockAch('renovator');
          ctx.AudioSys.sfxGood(); ui.addToast(`🛋️ Installed ${rn.name} in 3D!`, 'gold');
          saveGame(); ui.closeModal(); ui.openHomeRenovations();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // ---- CAREER SELECTOR ----
  ui.openCareerSelector = () => {
    const g = ctx.game;
    ui.openModal('🎓 CHOOSE YOUR POST-GRADUATION CAREER PATH!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Congrats, Graduate! Piliin ang career track mo — simula na ng Act III–VI Multi-Month Storyline!</p><div class="item-list" id="car-list"></div>`;
      const list = body.querySelector('#car-list');
      CAREERS.forEach(c => {
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${c.icon} ${c.name}</div><div class="item-desc">${c.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = g.career === c.id ? 'ACTIVE' : 'CHOOSE'; b.disabled = g.career === c.id;
        b.addEventListener('click', () => {
          g.career = c.id;
          if (c.id === 'councilor') g.karma += 5;
          unlockAch('graduate'); ctx.AudioSys.sfxGood();
          ui.addToast(`🎓 Career Path: ${c.name}! Welcome to Act III!`, 'gold');
          saveGame(); ui.closeModal();
          setTimeout(() => { if (ui.playActCutscene) ui.playActCutscene(3, 'intro'); }, 350);
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // ---- SMARTPHONE OS ----
  ui.openSmartphone = (tab = 'home') => {
    const g = ctx.game;
    ctx.phoneModalOpen = true;
    ui.openModal('📱 Jun-Jun OS · Smartphone', (body) => {
      const achCount = Object.keys(g.achievements).length;
      body.innerHTML = `<div class="phone-shell">
        <div class="phone-status">
          <span>📶 5G · Globe/Smart</span>
          <strong style="color:#f8fafc;">${formatTime(g.timeMin)}</strong>
          <span>🔋 ${g.gear.powerbank ? '100%' : '88%'}</span>
        </div>
        <div id="phone-view"></div>
        ${tab !== 'home' ? `<div class="phone-homebar"><button class="px-btn" id="ph-home-btn" style="padding:5px 22px;">⬅ HOME SCREEN</button></div>` : `<div class="phone-homebar" style="color:#64748b;font-size:13px;">Jun-Jun OS v4.1 · Tap any app</div>`}
      </div>`;
      const hb = body.querySelector('#ph-home-btn');
      if (hb) hb.addEventListener('click', () => { ctx.AudioSys.sfxClick(); ui.openSmartphone('home'); });
      const pv = body.querySelector('#phone-view');

      if (tab === 'home') {
        const apps = [
          ['gcash',   'ph-gcash', '💙', 'G-Cash'],
          ['deliver', 'ph-del',   '🛵', 'LalaBilis'],
          ['tracker', 'ph-trk',   '📊', 'Pera & Tuition'],
          ['almanac', 'ph-alm',   '📖', 'Almanac'],
          ['farm',    'ph-farm',  '🌾', 'Bukid Status'],
          ['gc',      'ph-gc',    '💬', 'Brgy GC'],
          ['music',   'ph-mus',   '🎵', 'OPM Music'],
          ['ach',     'ph-ach',   '🏆', `Medalya (${achCount})`]
        ];
        pv.innerHTML = `<div class="phone-app-grid">${apps.map(([id, eid, ico, lbl]) =>
          `<button class="phone-app-tile" id="${eid}" data-app="${id}"><span class="phone-app-ico">${ico}</span><span class="phone-app-lbl">${lbl}</span></button>`
        ).join('')}</div>`;
        pv.querySelectorAll('.phone-app-tile').forEach(btn => btn.addEventListener('click', () => {
          ctx.AudioSys.sfxClick();
          const a = btn.dataset.app;
          if (a === 'almanac') { ui.closeModal(); ui.openAlmanacModal(); }
          else if (a === 'farm') { ui.closeModal(); ui.openFarmPlotsModal(); }
          else ui.openSmartphone(a);
        }));
        return;
      }

      if (tab === 'tracker') {
        const rem = Math.max(0, g.billsTarget - g.billsPaid);
        const daysLeft = Math.max(1, 7 - g.day);
        const pace = Math.ceil(rem / daysLeft);
        const pct = Math.min(100, Math.round((g.billsPaid / Math.max(1, g.billsTarget)) * 100));
        const net = (g.dailyIncome || 0) - (g.dailyExpense || 0);
        pv.innerHTML = `<div style="background:#172554;padding:10px 12px;border-radius:10px;margin-bottom:8px;">
          <div style="font-size:14px;color:#93c5fd;">🎯 Day 7 Tuition &amp; Meralco Progress (${pct}%)</div>
          <div class="bar-bg" style="height:10px;margin:6px 0;"><div class="bar-fill" style="width:${pct}%;background:#38d9a9;"></div></div>
          <div style="font-size:15px;color:#ffd166;">Paid: ₱${g.billsPaid.toLocaleString()} / ₱${g.billsTarget.toLocaleString()} · Needed/Day: <strong>₱${pace.toLocaleString()}</strong></div>
        </div>
        <div class="eod-grid">
          <div class="eod-stat"><div class="eod-k">Today's Income</div><div class="eod-v" style="color:#4ade80;">+₱${(g.dailyIncome || 0).toLocaleString()}</div></div>
          <div class="eod-stat"><div class="eod-k">Today's Spend</div><div class="eod-v" style="color:#f87171;">-₱${(g.dailyExpense || 0).toLocaleString()}</div></div>
        </div>
        <div class="item-row" style="margin-top:6px;"><div class="item-info"><div class="item-name">Net Cashflow Today: <span style="color:${net >= 0 ? '#4ade80' : '#f87171'};">${net >= 0 ? '+' : ''}₱${net.toLocaleString()}</span></div><div class="item-desc">Study Readiness: ${Math.round(g.study)}% / 100%</div></div></div>`;
        return;
      }

      if (tab === 'gcash') {
        const rem = Math.max(0, g.billsTarget - g.billsPaid);
        pv.innerHTML = `<div style="background:#1e3a8a;padding:12px;border-radius:8px;margin-bottom:10px;">
          <div style="font-size:15px;color:#93c5fd;">G-Cash Balance</div>
          <div class="px-font" style="font-size:16px;color:#ffd166;margin-top:4px;">₱${g.money.toLocaleString()}</div>
          <div style="font-size:15px;color:#8ce99a;margin-top:4px;">Savings: ₱${g.bankSavings.toLocaleString()} · Biz Profit: ₱${g.business.pendingProfit.toLocaleString()}</div></div>
        <div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🧾 Pay Bills Remotely (₱100)</div></div><button class="px-btn green" id="gc-p" ${g.money < 100 || rem <= 0 ? 'disabled' : ''}>PAY ₱100</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🧋 Collect Business Profit (₱${g.business.pendingProfit.toLocaleString()})</div></div><button class="px-btn primary" id="gc-b" ${g.business.pendingProfit <= 0 ? 'disabled' : ''}>COLLECT</button></div>
        </div>`;
        pv.querySelector('#gc-p').addEventListener('click', () => { const a = Math.min(100, rem); g.money -= a; g.billsPaid += a; ctx.AudioSys.sfxBuy(); saveGame(); ui.openSmartphone('gcash'); });
        pv.querySelector('#gc-b').addEventListener('click', () => { g.money += g.business.pendingProfit; g.business.pendingProfit = 0; ctx.AudioSys.sfxGood(); saveGame(); ui.openSmartphone('gcash'); });
      } else if (tab === 'deliver') {
        if (g.delivery) {
          pv.innerHTML = `<div class="mg-order-box">${g.delivery.phase === 'pickup' ? `📦 STEP 1 — Pick up order at <strong>${g.delivery.fromName}</strong> (Gold ring on Minimap)` : `🛵 STEP 2 — Deliver to <strong>${g.delivery.toName}</strong> (Green ring on Minimap · +₱${g.delivery.pay})`}</div>`;
        } else if (g.deliveryCooldown > 0) {
          pv.innerHTML = `<div class="mg-order-box">⏳ Waiting for new customer orders... Next gig ready in <strong>${Math.ceil(g.deliveryCooldown)}s</strong>!</div>`;
        } else {
          const gigs = [
            { fromName: 'Maligaya Supermall', fromX: 67, fromZ: 1.5, toName: 'Pamantasan ng Bayan', toX: 52, toZ: 31, pay: workPayBonus(160), time: 75 },
            { fromName: 'Aling Bebang Karinderya', fromX: 18, fromZ: -16, toName: 'Bahay District', toX: -64, toZ: -16, pay: workPayBonus(175), time: 75 },
            { fromName: 'Aling Vicky Panaderia', fromX: -47, fromZ: -16, toName: 'Maligaya Supermall', toX: 67, toZ: 1.5, pay: workPayBonus(200), time: 80 },
            { fromName: 'Palengke Market', fromX: -64, fromZ: 2.0, toName: 'Tropa Comshop', toX: 49, toZ: -16, pay: workPayBonus(195), time: 80 },
            { fromName: '🛵 Habal-Habal Pickup (Waiting Shed)', fromX: 22, fromZ: -2.0, toName: 'South Subdivision (Labada)', toX: 42, toZ: 68, pay: workPayBonus(250), time: 85 }
          ];
          pv.innerHTML = `<p style="margin-top:0;font-size:16px;color:#b8c0d9;">Pick up at Store (Gold Ring) → Drop off at Customer (Green Ring). Costs -10 Lakas + 35s cooldown!</p><div class="item-list" id="dl"></div>`;
          gigs.forEach(gig => {
            const r = document.createElement('div'); r.className = 'item-row';
            r.innerHTML = `<div class="item-info"><div class="item-name">📦 ${gig.fromName} ➔ ${gig.toName}</div><div class="item-desc">Pay: ₱${gig.pay} · Time: ${gig.time}s</div></div>`;
            const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = 'ACCEPT'; b.disabled = !g.creativeMode && g.energy < 10;
            b.addEventListener('click', () => {
              g.delivery = { ...gig, phase: 'pickup', timeLeft: gig.time };
              ctx.AudioSys.sfxGood(); ui.closeModal(); ui.addToast(`📦 Pick up order at ${gig.fromName} first!`, 'gold');
            });
            r.appendChild(b); pv.querySelector('#dl').appendChild(r);
          });
        }
      } else if (tab === 'gc') {
        pv.innerHTML = `<div style="max-height:250px;overflow-y:auto;">${g.gcMessages.map(m => `<div class="gc-msg"><strong style="color:#ffd166;">${m.who}:</strong> ${m.txt}</div>`).join('')}</div>`;
      } else if (tab === 'ach') {
        pv.innerHTML = `<p style="margin-top:0;font-size:16px;color:#b8c0d9;">Every unlocked Medalya appears as a 3D Golden Trophy on your shelf inside Bahay ni Nanay!</p><div class="item-list">${ACHIEVEMENTS.map(a => `<div class="item-row" style="opacity:${g.achievements[a.id] ? 1 : 0.5}"><div class="item-info"><div class="item-name">${g.achievements[a.id] ? '🏆' : '🔒'} ${a.icon} ${a.name}</div><div class="item-desc">${a.desc}</div></div></div>`).join('')}</div>`;
      } else if (tab === 'music') {
        pv.innerHTML = `<div class="mg-grid"><button class="mg-choice" id="m-auto">📻 Auto</button><button class="mg-choice" id="m-day">☀️ Rondalla Day</button><button class="mg-choice" id="m-night">🌙 Lo-Fi Night</button><button class="mg-choice" id="m-mall">🏬 Mall Pop</button></div>`;
        ['auto', 'day', 'night', 'mall'].forEach(m => pv.querySelector('#m-' + m).addEventListener('click', () => { ctx.AudioSys.trackMode = m; ctx.AudioSys.sfxClick(); ui.addToast(`🎵 Track: ${m.toUpperCase()}`, 'gold'); }));
      }
    });
  };

  // ---- SKILLS & HEARTS ----
  ui.openSkillsAndHearts = () => {
    const g = ctx.game;
    ui.openModal('⭐ Skill Trees & ❤️ Friendship Hearts', (body) => {
      const skMeta = [
        { k: 'talino',   n: '🧠 Talino',   d: '+15% Study/lv' },
        { k: 'diskarte', n: '💼 Diskarte', d: '+15% Pay/lv' },
        { k: 'karisma',  n: '❤️ Karisma',  d: '-6% Prices & Hearts' },
        { k: 'tibay',    n: '⚡ Tibay',    d: '-12% Drain & Speed' }
      ];
      body.innerHTML = `<p style="margin-top:0;">SP: <strong style="color:#ffd166;">${g.skillPoints}</strong> (XP ${g.xp}/100)</p><div class="item-list" id="sk-l"></div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:10px;font-size:16px;">
          <div class="item-row">👩🏽 Nanay: ${'❤️'.repeat(g.hearts.nanay || 0) || '🤍'}</div>
          <div class="item-row">👩🏻‍🎓 Bea: ${'❤️'.repeat(g.hearts.bea || 0) || '🤍'}</div>
          <div class="item-row">🍢 Kuya Boy: ${'❤️'.repeat(g.hearts.kuyaboy || 0) || '🤍'}</div>
          <div class="item-row">🏪 Aling Nena: ${'❤️'.repeat(g.hearts.alingnena || 0) || '🤍'}</div></div>`;
      skMeta.forEach(s => {
        const lv = g.skills[s.k], r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${s.n} (Lv ${lv}/3)</div><div class="item-desc">${s.d}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = lv >= 3 ? 'MAX' : '+1'; b.disabled = lv >= 3 || g.skillPoints <= 0;
        b.addEventListener('click', () => { g.skillPoints--; g.skills[s.k]++; ctx.AudioSys.sfxGood(); saveGame(); ui.closeModal(); ui.openSkillsAndHearts(); });
        r.appendChild(b); body.querySelector('#sk-l').appendChild(r);
      });
    });
  };

  // ---- PALENGKE ----
  ui.openPalengkeMenu = () => {
    const g = ctx.game;
    const isNight = g.timeMin >= 18 * 60;
    ui.openModal(isNight ? '🌙 Palengke & NIGHT MARKET!' : '🧺 Aling Tessa Palengke (Raw Ingredients & Tawad)', (body) => {
      body.innerHTML = `<p style="margin-top:0;">📈 Today: <strong style="color:#fde047;">${g.market.label}</strong> · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list" id="pal-l"></div>`;
      mountShopVignette(body, 'palengke');
      const list = body.querySelector('#pal-l');
      ['raw_rice', 'raw_egg', 'raw_pork', 'raw_veg', 'wholesale'].forEach(id => {
        const it = ITEMS[id], pr = priceWithMods(it.price, 'raw');
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `₱${pr}`; b.disabled = g.money < pr;
        b.addEventListener('click', () => { g.money -= pr; g.inventory[id] = (g.inventory[id] || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.closeModal(); ui.openPalengkeMenu(); });
        r.appendChild(b); list.appendChild(r);
      });
      const tR = document.createElement('div'); tR.className = 'item-row';
      tR.innerHTML = `<div class="item-info"><div class="item-name">🧺 Tawad Bundle (2 Bigas + 1 Pork + 1 Egg)</div><div class="item-desc">Tumawad ng ₱42!</div></div>`;
      const tB = document.createElement('button'); tB.className = 'px-btn primary'; tB.textContent = 'TAWAD ₱42'; tB.disabled = g.money < 42;
      tB.addEventListener('click', () => {
        if (Math.random() < 0.58 + g.skills.karisma * 0.14) {
          g.money -= 42;
          g.inventory.raw_rice = (g.inventory.raw_rice || 0) + 2;
          g.inventory.raw_pork = (g.inventory.raw_pork || 0) + 1;
          g.inventory.raw_egg = (g.inventory.raw_egg || 0) + 1;
          unlockAch('tawad_boss'); gainXP(25); ctx.AudioSys.sfxGood();
          ui.addToast('🙌 Tawad Success! Cook for free at home!', 'gold');
        } else { ctx.AudioSys.sfxBad(); ui.addToast('😅 "Lugi ako suki!" Try again!', 'warn'); }
        saveGame(); ui.closeModal();
      });
      tR.appendChild(tB); list.appendChild(tR);

      const produceIds = Object.keys(g.inventory).filter(k => (g.inventory[k] || 0) > 0 && ITEMS[k] && (ITEMS[k].type === 'produce' || ['salted_egg', 'atchara_jar', 'calamansi_bottle', 'bananacue_pack', 'ube_halaya'].includes(k)));
      if (produceIds.length) {
        const totVal = produceIds.reduce((s, k) => s + Math.round(ITEMS[k].price * 1.15) * g.inventory[k], 0);
        const fR = document.createElement('div'); fR.className = 'item-row'; fR.style.borderColor = '#4ade80';
        fR.innerHTML = `<div class="item-info"><div class="item-name">🌾 Sell All Backyard Farm Harvest (+15% Palengke Rate)</div><div class="item-desc">Instant cash payout for all crops, eggs, milk &amp; artisan goods in your bag!</div></div>`;
        const fB = document.createElement('button'); fB.className = 'px-btn green'; fB.textContent = `SELL +₱${totVal.toLocaleString()}`;
        fB.addEventListener('click', () => {
          produceIds.forEach(k => { g.inventory[k] = 0; });
          g.money += totVal; ctx.AudioSys.sfxGood();
          ui.addToast(`🌾 Sold Backyard Farm Harvest at Palengke for +₱${totVal.toLocaleString()}!`, 'gold');
          saveGame(); ui.closeModal(); ui.openPalengkeMenu();
        });
        fR.appendChild(fB); list.appendChild(fR);
      }

      if (isNight) {
        const pR = document.createElement('div'); pR.className = 'item-row'; pR.style.borderColor = '#f06595';
        pR.innerHTML = `<div class="item-info"><div class="item-name">🎲 Night Market Color Game Table</div><div class="item-desc">Play the fair 3-Dice Filipino Perya Color Game! Pick a color &amp; roll!</div></div>`;
        const pB = document.createElement('button'); pB.className = 'px-btn purple'; pB.textContent = 'PLAY 🎲';
        pB.addEventListener('click', () => {
          ui.closeModal();
          if (ctx.minigames && ctx.minigames.startColorGame) ctx.minigames.startColorGame();
        });
        pR.appendChild(pB); list.appendChild(pR);
      }
    });
  };

  // ---- BARANGAY HALL ----
  ui.openBarangayHallMenu = () => {
    const g = ctx.game;
    ui.openModal('🏛️ Barangay Maligaya Hall — Civic & Beautification Projects', (body) => {
      const canS = !g.flags.stipendClaimed && g.study >= 50;
      const canE = g.flags.barangayErrandDay !== g.day;
      const canEco = !g.ecoPatrol && (g.creativeMode || g.flags.ecoPatrolDay !== g.day);
      const canFlood = g.weather === 'typhoon' && g.flags.floodRescueDay !== g.day;
      body.innerHTML = `<p style="margin-top:0;">Kapitan Tiago · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list" id="bh-l"></div>`;
      mountShopVignette(body, 'barangay');
      const list = body.querySelector('#bh-l');
      if (canFlood) {
        const r = document.createElement('div'); r.className = 'item-row'; r.style.borderColor = '#38bdf8';
        r.innerHTML = `<div class="item-info"><div class="item-name">🌊 TYPHOON BAYANIHAN RESCUE!</div><div class="item-desc">Help evacuate neighbors! +₱350 · +4 Karma · -20 Lakas</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn blue'; b.textContent = 'RESCUE!'; b.disabled = !g.creativeMode && g.energy < 20;
        b.addEventListener('click', () => {
          g.flags.floodRescueDay = g.day; g.money += workPayBonus(350, false, true); g.karma += 4;
          g.energy = clamp(g.energy - 20, 0, 100); gainXP(40); ctx.AudioSys.sfxGood();
          ui.addToast('🌊 Bayanihan Hero! +₱350 & +4 Karma!', 'gold'); saveGame(); ui.closeModal(); ui.advanceTime(90);
        });
        r.appendChild(b); list.appendChild(r);
      }
      const rEco = document.createElement('div'); rEco.className = 'item-row'; rEco.style.borderColor = '#4ade80';
      rEco.innerHTML = `<div class="item-info"><div class="item-name">♻️ Physical Barangay Eco-Patrol Cleanup Run (1×/day)</div><div class="item-desc">Physically collect 6 glowing street hotspots across town! Earn +₱160 · +3 Karma · -14 Lakas · 35 mins</div></div>`;
      const bEco = document.createElement('button'); bEco.className = 'px-btn green'; bEco.textContent = g.ecoPatrol ? 'ACTIVE' : (canEco ? 'START RUN' : 'DONE');
      bEco.disabled = !canEco || (!g.creativeMode && g.energy < 14);
      bEco.addEventListener('click', () => { ui.closeModal(); ui.startEcoPatrol(); });
      rEco.appendChild(bEco); list.appendChild(rEco);

      const r0 = document.createElement('div'); r0.className = 'item-row'; r0.style.borderColor = '#ffd166';
      r0.innerHTML = `<div class="item-info"><div class="item-name">🗳️ ${g.kapitanWon ? 'Kapitan Jun-Jun Town Master Plan (5 3D Mega-Projects!)' : 'Run for Barangay Captain Election!'}</div><div class="item-desc">Build Fiesta Concert Stage, Night Food Park, Solar E-Jeep Fleet &amp; Golden Welcome Arches in 3D!</div></div>`;
      const b0 = document.createElement('button'); b0.className = 'px-btn primary'; b0.textContent = g.kapitanWon ? 'MASTER PLAN' : 'CAMPAIGN';
      b0.addEventListener('click', () => openMasterPlanModal());
      r0.appendChild(b0); list.appendChild(r0);

      const r1 = document.createElement('div'); r1.className = 'item-row';
      r1.innerHTML = `<div class="item-info"><div class="item-name">🏅 Barangay Stipend (₱400)</div><div class="item-desc">Req: 50%+ Aral (${Math.round(g.study)}%)</div></div>`;
      const b1 = document.createElement('button'); b1.className = 'px-btn green'; b1.textContent = g.flags.stipendClaimed ? 'CLAIMED' : 'CLAIM'; b1.disabled = !canS;
      b1.addEventListener('click', () => { g.flags.stipendClaimed = true; g.money += 400; g.karma += 1; ctx.AudioSys.sfxGood(); ui.addToast('🏅 Barangay Stipend claimed! +₱400!', 'gold'); saveGame(); ui.closeModal(); });
      r1.appendChild(b1); list.appendChild(r1);

      const r2 = document.createElement('div'); r2.className = 'item-row';
      r2.innerHTML = `<div class="item-info"><div class="item-name">🧹 Linis-Kalsada Errand (+₱${workPayBonus(130, false, true)})</div><div class="item-desc">-18 Lakas · +1 Karma · 90 mins</div></div>`;
      const b2 = document.createElement('button'); b2.className = 'px-btn primary'; b2.textContent = canE ? 'TULONG' : 'DONE'; b2.disabled = !canE || (!g.creativeMode && g.energy < 18);
      b2.addEventListener('click', () => {
        const pay = workPayBonus(130, false, true);
        g.flags.barangayErrandDay = g.day; g.money += pay; g.energy = clamp(g.energy - 18, 0, 100); g.karma += 1;
        unlockAch('first_pay'); ctx.AudioSys.sfxCoin(); ui.addToast(`🧹 Linis-Kalsada done! +₱${pay} & +1 Karma!`, 'gold');
        saveGame(); ui.closeModal(); ui.advanceTime(90);
      });
      r2.appendChild(b2); list.appendChild(r2);

      [
        { k: 'solar',  n: '☀️ Fund Solar LED Streetlamps', p: 1500, d: 'Stays ON even during Brownouts! (+4 Karma)' },
        { k: 'court',  n: '🏀 Pro Painted Basketball Court', p: 1800, d: 'Upgrades 3D court & raises Liga Prize to ₱800!' },
        { k: 'garden', n: '🌺 Plaza Garden & Golden Arch', p: 2200, d: 'Transforms 3D Plaza Maligaya (+10 daily Mood)!' }
      ].forEach(pr => {
        const done = !!g.townProj[pr.k];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${pr.n} ${done ? '(BUILT!)' : ''}</div><div class="item-desc">${pr.d}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn purple'; b.textContent = done ? 'DONE' : `₱${pr.p.toLocaleString()}`; b.disabled = done || g.money < pr.p;
        b.addEventListener('click', () => {
          g.money -= pr.p; g.townProj[pr.k] = true; g.karma += 4; unlockAch('benefactor');
          ctx.world.syncTownUpgrades(); ctx.AudioSys.sfxGood(); ui.addToast(`🌟 Town Upgraded: ${pr.n}!`, 'gold');
          saveGame(); ui.closeModal(); ui.openBarangayHallMenu();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // ---- COMMUTER TRANSPORT ----
  ui.startCommuterRide = (destX, destZ, destName, fare, isTrike) => {
    const g = ctx.game;
    if (g.sceneMode !== 'town') { g.sceneMode = 'town'; ctx.world.syncSceneMode(); }
    g.money -= fare;
    if (isTrike) ctx.AudioSys.sfxTrike(); else ctx.AudioSys.sfxHorn();
    g.commuting = { destX, destZ, destName, timer: 2.2, startX: g.player.x, startZ: g.player.z };
    document.getElementById('commute-title').textContent = isTrike ? '🛺 "TODA EXPRESS — KAPIT LANG!"' : '🚌 "BAYAD PO, MAKIKISUYO!"';
    document.getElementById('commute-sub').textContent = `Bumibiyahe papuntang ${destName}...`;
    document.getElementById('commute-banner').style.display = 'flex';
  };

  ui.finishCommuterRide = () => {
    const g = ctx.game;
    if (!g.commuting) return;
    const c = g.commuting;
    g.commuting = null;
    document.getElementById('commute-banner').style.display = 'none';
    g.player.x = c.destX; g.player.z = c.destZ; g.player.y = 0;
    ui.addToast(`🚌 "Para po!" Nakarating sa ${c.destName}.`, 'gold');
    ui.advanceTime(10); saveGame();
  };

  ui.openVehicleTransport = (label = 'Jeepney', baseFare = 13) => {
    const g = ctx.game;
    const fare = baseFare + (g.market.fareAdd || 0);
    ui.openModal(`🚌 ${label} — Destinasyon (₱${fare})`, (body) => {
      const stops = [
        { name: '🏠 Bahay ni Nanay & Backyard Farm Gate', x: -64,  z: -16.2 },
        { name: '🚆 LRT-2 Maligaya Station',              x: 0,    z: -16.5 },
        { name: '🧺 Palengke & Sampaguita Corner',        x: -64,  z: 2.0 },
        { name: '🧋 Your Business Lot & Plaza',           x: 19.2, z: 2.5 },
        { name: '🏬 MALIGAYA SUPERMALL',                  x: 67,   z: 1.5 },
        { name: '🏀 Fiesta Court & Simbahan',             x: -20,  z: 31.0 },
        { name: '🎓 Pamantasan, Buko & Bait Hut',         x: 34,   z: 31.0 },
        { name: '🌾 Agri-Market (Agrivet, Nursery, Hardware)', x: -58, z: 66.0 },
        { name: '🏛️ Nature Museum, Furniture & Kakanin',  x: 58,   z: 66.0 }
      ];
      body.innerHTML = `<div class="item-list" id="js"></div>`;
      stops.forEach(st => {
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${st.name}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `₱${fare}`; b.disabled = g.money < fare;
        b.addEventListener('click', () => { ui.closeModal(); ui.startCommuterRide(st.x, st.z, st.name, fare, baseFare >= 15); });
        r.appendChild(b); body.querySelector('#js').appendChild(r);
      });
    });
  };

  // ---- GENERIC SHOP ----
  ui.openGenericShop = (title, sub, ids, eatNow = false, cat = 'std', vignette = null) => {
    const g = ctx.game;
    ui.openModal(title, (body) => {
      body.innerHTML = `<p style="margin-top:0;">${sub} · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list" id="gs"></div>`;
      if (vignette) mountShopVignette(body, vignette);
      ids.forEach(id => {
        const it = ITEMS[id], pr = priceWithMods(it.price, cat), own = it.type === 'gear' && g.gear[id];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} ${own ? '(OWNED)' : ''}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn ' + (own ? '' : 'green'); b.textContent = own ? 'MERON NA' : `₱${pr}`; b.disabled = own || g.money < pr;
        b.addEventListener('click', () => {
          g.money -= pr;
          if (it.type === 'gear') g.gear[id] = true;
          else if (eatNow && it.type === 'food') {
            g.hunger = clamp(g.hunger + (it.hunger || 0), 0, 100);
            g.energy = clamp(g.energy + (it.energy || 0), 0, 100);
            g.mood = clamp(g.mood + (it.mood || 0), 0, 100);
          } else {
            g.inventory[id] = (g.inventory[id] || 0) + 1;
          }
          if (title.includes('Aling Nena')) addHeart('alingnena', 'Aling Nena');
          ctx.AudioSys.sfxBuy(); saveGame(); ui.closeModal(); ui.openGenericShop(title, sub, ids, eatNow, cat, vignette);
        });
        r.appendChild(b); body.querySelector('#gs').appendChild(r);
      });
    });
  };

  // ---- SAVE, BACKUP & CROSS-DEVICE CLOUD SYNC CENTER (Slots + IndexedDB + .JSON + Supabase!) ----
  ui.openSaveManager = (fromTitle = false) => {
    const enterLoadedWorld = (msg) => {
      ctx.game.started = true;
      ctx.displayedMoney = ctx.game.money;
      ctx.lastTrackedMoney = ctx.game.money;
      ctx.world.syncSceneMode();
      ctx.world.syncRideMesh();
      ctx.world.syncBahayRenoMeshes();
      ctx.world.syncTownUpgrades();
      ctx.world.applyPlayerOutfit();
      ctx.world.spawnDailyCollectibles();
      if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
      if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
      if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
      if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
      document.body.classList.remove('on-title');
      const ts = document.getElementById('title-screen');
      if (ts) ts.style.display = 'none';
      if (ui.syncTitleSaveBtns) ui.syncTitleSaveBtns();
      if (ui.syncMobileControlMode) ui.syncMobileControlMode();
      ctx.AudioSys.sfxGood();
      ui.closeModal();
      ui.updateHUD();
      if (ui.syncHudLayout) ui.syncHudLayout();
      ui.addToast(msg, 'gold');
    };

    ui.openModal('💾 SAVE, BACKUP & CLOUD SYNC CENTER', (body) => {
      const cfg = getCloudSyncConfig();
      const canSaveHere = !fromTitle && ctx.game.started;
      body.innerHTML = `<div style="background:rgba(16,185,129,0.14);border:1px solid #34d399;border-radius:8px;padding:7px 10px;margin-bottom:10px;font-size:13px;color:#a7f3d0;">
          🛡️ <strong>Auto-Protection Active:</strong> Progress auto-saves to <strong>localStorage + IndexedDB Backup Mirror</strong>. Download a <code>.json</code> file or connect free Supabase Cloud Sync to resume across any phone or PC!
        </div>
        <div class="item-list" id="sl"></div>

        <div style="margin-top:12px;padding:10px;border-radius:8px;background:rgba(15,23,42,0.7);border:1px solid #334155;">
          <div style="font-weight:bold;color:#fde047;margin-bottom:6px;">📦 PORTABLE BACKUP (WORKS 100% OFFLINE · ANY DEVICE)</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <button class="px-btn green" id="b-dl-json" ${canSaveHere ? '' : 'disabled'}>💾 DOWNLOAD .JSON</button>
            <button class="px-btn blue" id="b-up-json">📂 UPLOAD .JSON FILE</button>
            <input type="file" id="f-up-json" accept=".json,application/json,text/plain" style="display:none;" />
          </div>
          <input type="text" id="scb" class="save-code-input" placeholder="Paste Save Code or raw JSON here..." />
          <div style="display:flex;gap:8px;margin-top:6px;">
            <button class="px-btn green" id="b-ex" ${canSaveHere ? '' : 'disabled'}>📤 COPY SAVE CODE</button>
            <button class="px-btn primary" id="b-im">📥 LOAD CODE / JSON</button>
          </div>
        </div>

        <div style="margin-top:10px;padding:10px;border-radius:8px;background:rgba(30,58,138,0.28);border:1px solid #38bdf8;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <span style="font-weight:bold;color:#7dd3fc;">☁️ OPTIONAL CROSS-DEVICE CLOUD SYNC (SUPABASE)</span>
            <button class="px-btn" id="b-cloud-help" style="font-size:12px;padding:4px 8px;">📖 FREE SETUP SQL</button>
          </div>
          <div style="display:grid;gap:6px;">
            <input type="text" id="cl-url" class="save-code-input" placeholder="Supabase URL (e.g. https://xxxx.supabase.co)" value="${cfg.url}" />
            <input type="password" id="cl-key" class="save-code-input" placeholder="Supabase Publishable / Anon Public Key" value="${cfg.anonKey}" />
            <input type="text" id="cl-id" class="save-code-input" placeholder="Personal Sync Passcode (e.g. junjun-maligaya-2026)" value="${cfg.syncId}" />
          </div>
          <div style="display:flex;gap:8px;margin-top:7px;flex-wrap:wrap;">
            <button class="px-btn green" id="b-cl-push" ${canSaveHere ? '' : 'disabled'}>☁️ PUSH TO CLOUD</button>
            <button class="px-btn blue" id="b-cl-pull">⬇️ PULL FROM CLOUD</button>
          </div>
          <div id="cl-status" style="margin-top:6px;font-size:12px;color:#cbd5e1;"></div>
          <div id="cl-guide" style="display:none;margin-top:8px;padding:8px;border-radius:6px;background:rgba(9,13,26,0.85);font-size:12px;color:#e2e8f0;line-height:1.45;">
            <div><strong>1.</strong> Create a free project at <code>supabase.com</code> → open <strong>SQL Editor</strong> and run:</div>
            <pre id="cl-sql" style="margin:5px 0;padding:6px;background:#0f172a;border:1px solid #334155;border-radius:5px;overflow-x:auto;font-size:11px;color:#86efac;">create table if not exists maligaya_saves (
  sync_id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter table maligaya_saves disable row level security;</pre>
            <div><strong>2.</strong> Copy your <strong>Project URL</strong> &amp; <strong>Anon Public Key</strong> from Project Settings → API, pick any secret Sync Passcode, and hit Push/Pull from any browser!</div>
            <button class="px-btn" id="b-copy-sql" style="margin-top:6px;font-size:12px;padding:4px 8px;">📋 COPY SQL</button>
          </div>
        </div>`;

      ['slot1', 'slot2', 'slot3'].forEach((sk, i) => {
        const m = getSlotMeta(sk), r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">💾 Slot ${i + 1}</div><div class="item-desc">${m ? `Day ${m.day} · ₱${(m.money || 0).toLocaleString()} · Aral ${m.study}%${m.creativeMode ? ' · ✨ Creative' : ''}` : 'Empty'}</div></div>`;
        const bw = document.createElement('div'); bw.style.display = 'flex'; bw.style.gap = '5px';
        const sb = document.createElement('button'); sb.className = 'px-btn green'; sb.textContent = 'SAVE'; sb.disabled = !canSaveHere;
        sb.addEventListener('click', () => { saveToSlot(sk); saveGame(); ctx.AudioSys.sfxGood(); ui.addToast(`💾 Saved to Slot ${i + 1}!`, 'gold'); ui.closeModal(); ui.openSaveManager(fromTitle); });
        const lb = document.createElement('button'); lb.className = 'px-btn primary'; lb.textContent = 'LOAD'; lb.disabled = !m;
        lb.addEventListener('click', () => {
          if (loadFromSlot(sk)) enterLoadedWorld(`📂 Loaded Slot ${i + 1} (Day ${ctx.game.day})!`);
        });
        bw.appendChild(sb); bw.appendChild(lb); r.appendChild(bw); body.querySelector('#sl').appendChild(r);
      });

      const cb = body.querySelector('#scb');
      body.querySelector('#b-dl-json').addEventListener('click', () => {
        try {
          const fname = downloadSaveJsonFile();
          ctx.AudioSys.sfxGood();
          ui.addToast(`💾 Downloaded ${fname}! Keep it safe to restore on any device!`, 'gold');
        } catch (e) { ui.addToast('❌ Could not download backup file.', 'warn'); }
      });
      const fileInput = body.querySelector('#f-up-json');
      body.querySelector('#b-up-json').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = parseSavePayload(reader.result);
            applyLoadedState(parsed);
            saveGame();
            enterLoadedWorld(`📂 Restored backup "${file.name}" (Day ${ctx.game.day})!`);
          } catch (e) { ui.addToast('❌ Invalid .json save file!', 'warn'); }
        };
        reader.readAsText(file);
      });
      body.querySelector('#b-ex').addEventListener('click', () => {
        try {
          cb.value = encodeSaveCode(serializeState());
          cb.select();
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cb.value).catch(() => {});
          else try { document.execCommand('copy'); } catch (e) {}
          ui.addToast('📤 Save Code exported & copied!', 'gold');
        } catch (e) { ui.addToast('❌ Export failed', 'warn'); }
      });
      body.querySelector('#b-im').addEventListener('click', () => {
        try {
          const parsed = parseSavePayload(cb.value);
          applyLoadedState(parsed);
          saveGame();
          enterLoadedWorld(`📥 Save loaded (Day ${ctx.game.day})!`);
        } catch (e) { ui.addToast('❌ Invalid Save Code or JSON', 'warn'); }
      });

      const clStatus = body.querySelector('#cl-status');
      const readCloudInputs = () => ({
        url: body.querySelector('#cl-url').value,
        anonKey: body.querySelector('#cl-key').value,
        syncId: body.querySelector('#cl-id').value
      });
      body.querySelector('#b-cloud-help').addEventListener('click', () => {
        const gd = body.querySelector('#cl-guide');
        gd.style.display = gd.style.display === 'none' ? 'block' : 'none';
      });
      body.querySelector('#b-copy-sql').addEventListener('click', () => {
        const sql = body.querySelector('#cl-sql').textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(sql).catch(() => {});
        ui.addToast('📋 Supabase SQL copied to clipboard!', 'gold');
      });
      body.querySelector('#b-cl-push').addEventListener('click', async () => {
        clStatus.style.color = '#93c5fd';
        clStatus.textContent = '⏳ Uploading save to Supabase Cloud...';
        try {
          const res = await pushSaveToSupabase(readCloudInputs());
          clStatus.style.color = '#4ade80';
          clStatus.textContent = `✅ Synced to Cloud! (Day ${res.day} · ₱${(res.money || 0).toLocaleString()})`;
          ctx.AudioSys.sfxGood();
          ui.addToast('☁️ Progress safely backed up to Supabase Cloud!', 'gold');
        } catch (err) {
          clStatus.style.color = '#fca5a5';
          clStatus.textContent = `❌ ${err.message}`;
        }
      });
      body.querySelector('#b-cl-pull').addEventListener('click', async () => {
        clStatus.style.color = '#93c5fd';
        clStatus.textContent = '⏳ Fetching save from Supabase Cloud...';
        try {
          const res = await pullSaveFromSupabase(readCloudInputs());
          enterLoadedWorld(`☁️ Restored Cloud Save (Day ${res.day} · ₱${(res.money || 0).toLocaleString()})!`);
        } catch (err) {
          clStatus.style.color = '#fca5a5';
          clStatus.textContent = `❌ ${err.message}`;
        }
      });
    });
  };

  // ---- ENDING, SLEEP & TIME ----
  ui.triggerEnding = () => {
    const g = ctx.game;
    g.ended = true;
    ui.openModal(g.flags.caughtCheating ? '🚨 DISQUALIFIED: KODIGO' : '🎓 FINALS COMPLETE!', (body) => {
      body.innerHTML = `<p>Bills: ₱${g.billsPaid.toLocaleString()}/₱${g.billsTarget.toLocaleString()} · Aral: ${Math.round(g.study)}% · Exam: ${g.flags.examScore}/5 · Karma: ${g.karma}</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;">
          <button class="px-btn green" id="be">🌴 CONTINUE ENDLESS</button>
          <button class="px-btn primary" id="br">↻ NEW GAME</button>
        </div>`;
      body.querySelector('#be').addEventListener('click', () => { g.ended = false; g.mode = 'sandbox'; g.flags.endlessMode = true; ui.closeModal(); ui.updateHUD(); saveGame(); });
      body.querySelector('#br').addEventListener('click', () => {
        ctx.game = defaultState(); ctx.game.started = true;
        ctx.displayedMoney = ctx.game.money; ctx.lastTrackedMoney = ctx.game.money;
        resetPlayerAccessories();
        ctx.world.syncSceneMode(); ctx.world.syncRideMesh(); ctx.world.syncBahayRenoMeshes();
        ctx.world.syncTownUpgrades(); ctx.world.applyPlayerOutfit(); ctx.world.spawnDailyCollectibles();
        if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
        if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
        ui.closeModal(); ui.updateHUD();
      });
    }, false);
  };

  ui.sleepToNextDay = (collapsed = false) => {
    const g = ctx.game;
    const prevDay = g.day;
    const summaryInfo = {
      prevDay, collapsed,
      income: g.dailyIncome || 0,
      expense: g.dailyExpense || 0,
      studyGain: Math.round(g.study - (g.dailyStudyStart ?? g.study)),
      karmaGain: g.karma - (g.dailyKarmaStart ?? g.karma),
      bizEarned: 0
    };
    g.day++; g.timeMin = 6 * 60 + 30;
    if (g.sceneMode !== 'town') { g.sceneMode = 'town'; ctx.world.syncSceneMode(); }

    g.market = MARKET_STATES[Math.floor(Math.random() * MARKET_STATES.length)];
    g.gcMessages.unshift({ who: '📈 Palengke Alert', txt: `Day ${g.day}: ${g.market.label}` });

    if (g.business.level > 0) {
      const baseP = [0, 200, 480, 900][g.business.level]
        + (g.business.cbdBranch ? 420 : 0)
        + (g.business.baguioBranch ? 480 : 0);
      const stocked = !!g.business.autoStaff || (g.business.stock || 0) > 0;
      if (!g.business.autoStaff && (g.business.stock || 0) > 0) g.business.stock--;
      const earned = Math.round(baseP * (stocked ? 2.0 : 1.0) * (g.career === 'business' ? 1.35 : 1));
      g.business.pendingProfit += earned; summaryInfo.bizEarned = earned;
      ui.showMessengerPopup('👩🏽', 'Nanay Rosa', `Anak! Kumita ang Franchise Empire mo ng +₱${earned.toLocaleString()}! I-collect mo sa G-Cash!`);
    }

    if (g.day > 7 && (g.day - 1) % 7 === 0 && g.mode !== 'sandbox') {
      const baseWeekly = Math.min(1200, 600 + Math.floor(g.day / 14) * 150);
      const solarMult = g.gear && g.gear.solar_panels ? 0.5 : 1.0;
      const addedBill = Math.round(baseWeekly * solarMult);
      g.billsTarget += addedBill;
      ui.showMessengerPopup('⚡', 'Meralco & Household Bill', `New weekly household bill: +₱${addedBill.toLocaleString()}${solarMult < 1 ? ' (50% OFF via Solar Panels!)' : ''}! Pay anytime via G-Cash or Nanay!`);
    }

    if (g.day === 4 || (g.day > 7 && Math.random() < 0.2)) {
      g.weather = 'typhoon'; ctx.AudioSys.sfxThunder();
      ui.showMessengerPopup('👮🏽', 'Kuya Tanod', 'TYPHOON SIGNAL #2! Baha sa kalsada — may Flood Rescue mission sa Barangay Hall!');
    } else if (g.day === 2 || g.day === 5) {
      g.weather = 'rain';
      ui.showMessengerPopup('🗣️', 'Aling Marites', 'Umuulan na naman, Jun-Jun! Magdala ka ng payong ha!');
    } else if (g.day === 3) {
      g.weather = 'brownout';
      ui.showMessengerPopup('⚡', 'Meralco Advisory', 'Scheduled brownout sa Barangay Maligaya ngayong gabi!');
    } else g.weather = 'sunny';

    if (collapsed) {
      const fee = Math.min(g.money, 60); g.money -= fee; g.energy = 65; g.hunger = 55;
      g.player.x = 45.5; g.player.z = 2.5;
    } else {
      g.energy = 100;
      g.hunger = clamp(g.hunger - 12, 15, 100);
      g.mood = clamp(g.mood + (g.homeReno.bed ? 22 : 10) + (g.townProj.garden ? 10 : 0) + (g.homeDecor && g.homeDecor.home_arcade ? 10 : 0) + (g.outfit === 'hoodie' ? 5 : 0), 0, 100);
      g.player.x = -64; g.player.z = -16.2;
    }
    if (g.creativeMode) { g.hunger = 100; g.energy = 100; g.mood = 100; }

    g.dailyIncome = 0; g.dailyExpense = 0; g.dailyStudyStart = g.study; g.dailyKarmaStart = g.karma;
    g.dailyQuests = { sipa: false, carwash: false, halohalo: false, claimed: {} };
    if (g.garden.planted) g.garden.ready = true;
    const farmPayout = advanceFarmDay(g.weather);
    summaryInfo.bizEarned = (summaryInfo.bizEarned || 0) + farmPayout;
    if (farmPayout > 0) {
      ui.showMessengerPopup('🌾', 'Palengke Shipping Crate', `Fresh farm shipment sold overnight for +₱${farmPayout.toLocaleString()}! Check your Backyard Farm!`);
    }
    const fest = getActiveFestival(g.day, g.berMonths);
    if (fest) {
      ui.showMessengerPopup(fest.icon, 'Barangay Festival Calendar', `Today is ${fest.name} Enjoy the festivities in Maligaya Crossing!`);
    }
    g.player.y = 0;
    ctx.world.spawnDailyCollectibles();
    ctx.AudioSys.sfxRooster();
    saveGame(); ui.updateHUD();
    ui.showEndOfDaySummary(summaryInfo);
  };

  ui.advanceTime = (minutes) => {
    const g = ctx.game;
    const df = DIFFICULTIES[g.difficulty] || DIFFICULTIES.normal;
    g.timeMin += minutes;
    if (g.mode !== 'sandbox' && !g.creativeMode) {
      const gymMult = g.gymMember ? 0.85 : 1.0;
      g.hunger = clamp(g.hunger - minutes * 0.075 * df.drainMult * gymMult * (1 - g.skills.tibay * 0.12), 0, 100);
    }
    if (g.creativeMode) { g.hunger = 100; g.energy = 100; g.mood = 100; }
    if (!g.creativeMode && (g.hunger <= 0 || g.energy <= 0)) { ui.sleepToNextDay(true); return; }
    if (g.timeMin >= 23 * 60) { ui.addToast('🌙 11:00 PM Curfew!', 'warn'); ui.sleepToNextDay(false); return; }
    ui.updateHUD();
  };

  // ---- BAG & 6-ACT OVERARCHING MULTI-MONTH STORYLINE ----
  ui.openBagMenu = () => {
    const g = ctx.game;
    ui.openModal('🎒 Bayong / Pantry & Gear', (body) => {
      const gList = Object.keys(g.gear).filter(k => g.gear[k] && ITEMS[k]).map(k => `${ITEMS[k].icon} ${ITEMS[k].name}`);
      body.innerHTML = `<div style="margin-bottom:8px;padding:8px;background:rgba(255,255,255,0.05);border-radius:6px;"><strong>Gear:</strong> ${gList.length ? gList.join(' · ') : 'None'} · <strong>Kalakal:</strong> ${g.kalakal}</div><div class="item-list" id="bg-l"></div>`;
      const ks = Object.keys(g.inventory).filter(k => g.inventory[k] > 0 && ITEMS[k]);
      if (!ks.length) { body.querySelector('#bg-l').innerHTML = '<div class="item-row"><div class="item-info">Empty! Visit Panaderia, Sari-Sari, GadjetHub, Boutique, or Palengke.</div></div>'; return; }
      ks.forEach(id => {
        const it = ITEMS[id], r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} (x${g.inventory[id]})</div><div class="item-desc">${it.desc}</div></div>`;
        if (it.type === 'food') {
          const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'EAT';
          b.addEventListener('click', () => {
            g.inventory[id]--;
            g.hunger = clamp(g.hunger + (it.hunger || 0), 0, 100);
            g.energy = clamp(g.energy + (it.energy || 0), 0, 100);
            g.mood = clamp(g.mood + (it.mood || 0), 0, 100);
            ctx.AudioSys.sfxBuy(); saveGame(); ui.closeModal(); ui.openBagMenu();
          });
          r.appendChild(b);
        } else if (id === 'vip_fireworks') {
          const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = '🎆 LAUNCH!';
          b.addEventListener('click', () => {
            g.inventory[id]--;
            g.mood = clamp(g.mood + 30, 0, 100);
            g.karma += 2;
            ctx.AudioSys.sfxGood();
            ui.closeModal();
            if (ctx.world && ctx.world.triggerFireworksShow) ctx.world.triggerFireworksShow(6);
            ui.addToast('🎆 VIP FIESTA FIREWORKS BOX LAUNCHED! +30 Saya, +2 Karma!', 'gold');
            saveGame(); ui.updateHUD();
          });
          r.appendChild(b);
        }
        body.querySelector('#bg-l').appendChild(r);
      });
    });
  };

  ui.openQuestMenu = () => {
    const g = ctx.game;
    const sp = ui.getStoryProgress();
    const car = g.career ? CAREERS.find(c => c.id === g.career) : null;
    const monthNum = Math.floor((g.day - 1) / 30) + 1;
    const weekNum = Math.floor(((g.day - 1) % 30) / 7) + 1;

    ui.openModal('📜 ANG PANGARAP NI JUN-JUN — 6-ACT MULTI-MONTH STORYLINE', (body) => {
      body.innerHTML = `<div style="margin-bottom:10px;padding:10px 12px;background:rgba(30,58,138,0.4);border:1px solid #38bdf8;border-radius:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:16px;">
        <span>📅 <strong>Month ${monthNum} · Week ${weekNum} · Day ${g.day}</strong></span>
        <span>🎓 Career: <strong style="color:#ffd166;">${car ? car.name : 'Student Iskolar'}</strong></span>
        <span>🛺 TODA Trips: <strong style="color:#4ade80;">${g.todaCompleted || 0}</strong></span>
        <span>🏆 Trophies: <strong style="color:#c084fc;">${Object.keys(g.achievements).length}/${ACHIEVEMENTS.length}</strong></span>
      </div>
      <div class="item-list" id="story-acts-list"></div>`;

      const list = body.querySelector('#story-acts-list');
      sp.acts.forEach(act => {
        const isCurrent = act.num === sp.activeAct.num;
        const borderCol = act.claimed ? '#4ade80' : (act.allDone ? '#facc15' : (isCurrent ? '#38bdf8' : 'rgba(255,255,255,0.14)'));
        const card = document.createElement('div');
        card.className = 'item-row';
        card.style.cssText = `flex-direction:column;align-items:stretch;gap:8px;border:2px solid ${borderCol};opacity:${act.num > sp.activeAct.num + 1 && !act.claimed ? 0.65 : 1};`;
        const stepsHtml = act.steps.map(st => `<div style="font-size:15px;color:${st.done ? '#4ade80' : '#cbd5e1'};">${st.done ? '✅' : '⬜'} ${st.label}</div>`).join('');
        card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div>
            <div class="item-name" style="color:${act.claimed ? '#4ade80' : '#ffd166'};">${act.claimed ? '🏆' : (isCurrent ? '🔥' : '📖')} ${act.title}</div>
            <div class="item-desc">${act.period} · Chapter Reward: <strong style="color:#4ade80;">+₱${act.reward.toLocaleString()}</strong> · +${act.xp} XP · +${act.karma} Karma</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="px-btn blue" data-scene="${act.num}">🎬 SCENE</button>
            ${act.claimed
              ? `<button class="px-btn" disabled>CLAIMED ✓</button>`
              : (act.allDone
                ? `<button class="px-btn green" data-claim="${act.num}">🎁 CLAIM +₱${act.reward.toLocaleString()}</button>`
                : `<button class="px-btn" disabled>${act.doneCount}/${act.total}</button>`)}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:3px;padding-left:6px;">${stepsHtml}</div>`;
        list.appendChild(card);
      });

      body.querySelectorAll('[data-scene]').forEach(btn => {
        btn.addEventListener('click', () => {
          const num = Number(btn.dataset.scene);
          ui.closeModal();
          ui.playActCutscene(num, 'intro');
        });
      });
      body.querySelectorAll('[data-claim]').forEach(btn => {
        btn.addEventListener('click', () => {
          const num = Number(btn.dataset.claim);
          const act = sp.acts.find(a => a.num === num);
          if (!act || !act.allDone || act.claimed) return;
          g.flags['story_claim_' + num] = true;
          g.storyAct = Math.max(g.storyAct || 1, Math.min(6, num + 1));
          g.money += act.reward; g.dailyIncome = (g.dailyIncome || 0) + act.reward;
          g.karma += act.karma; gainXP(act.xp);
          ctx.AudioSys.sfxGood();
          if (ctx.world && ctx.world.triggerFireworksShow && g.sceneMode === 'town') ctx.world.triggerFireworksShow(3);
          ui.addToast(`🏆 ${act.title} COMPLETE! Claimed +₱${act.reward.toLocaleString()} & +${act.karma} Karma!`, 'gold');
          saveGame(); ui.updateHUD(); ui.closeModal();
          ui.playActCutscene(num, 'complete');
        });
      });
    });
  };

  // ---- MASTER [F] INTERACTION ROUTER (Zero silent money deductions!) ----
  ui.handleInteract = () => {
    const g = ctx.game, nt = ctx.nearbyTarget, mg = ctx.minigames;
    if (!g.started || g.paused || g.commuting || !nt) return;
    ctx.AudioSys.sfxClick();
    const t = nt.type;

    if (t === 'vehicle') { ui.openVehicleTransport(nt.name, nt.fare); return; }
    if (t === 'dig_spot') { digStarCrack(nt.obj); return; }

    if (t === 'farmspot') {
      const id = nt.obj.id;
      if (id === 'farm_exit') ui.exitInterior();
      else if (id === 'farm_plots') ui.openFarmPlotsModal();
      else if (id === 'farm_orchard') ui.openFarmOrchardModal();
      else if (id === 'farm_coop') ui.openLivestockModal('coop');
      else if (id === 'farm_pigpen') ui.openLivestockModal('pigpen');
      else if (id === 'farm_pond') ui.openLivestockModal('pond');
      else if (id === 'farm_pasture') ui.openLivestockModal('pasture');
      else if (id === 'farm_artisan') ui.openArtisanModal();
      else if (id === 'farm_shipping') ui.openShippingAndDecorModal();
      else if (id === 'farm_well') {
        ui.openModal('💧 POSONG TUBIG WELL & 🎉 BACKYARD HANDAAN', (b) => {
          const wellUsed = !g.creativeMode && g.flags.wellDay === g.day;
          b.innerHTML = `<div class="item-list">
            <div class="item-row"><div class="item-info"><div class="item-name">💧 Refresh at Posong Tubig (FREE 1×/day)</div><div class="item-desc">Cool backyard water · +18 Lakas · +10 Saya · 15 mins</div></div><button class="px-btn blue" id="fw-ref" ${wellUsed ? 'disabled' : ''}>${wellUsed ? 'USED ✓' : 'REFRESH'}</button></div>
            <div class="item-row" style="border-color:#ffd166;"><div class="item-info"><div class="item-name">🎉 Host Barangay Handaan Yard Party (${g.creativeMode ? 'FREE' : '₱450'})</div><div class="item-desc">Invite ALL neighbors for Pancit, Lumpia &amp; Fireworks! +1 Heart to ALL + 100% Gutom/Saya!</div></div><button class="px-btn primary" id="fw-han">HOST PARTY!</button></div>
          </div>`;
          b.querySelector('#fw-ref').addEventListener('click', () => {
            g.flags.wellDay = g.day;
            g.energy = clamp(g.energy + 18, 0, 100); g.mood = clamp(g.mood + 10, 0, 100);
            ctx.AudioSys.sfxGood(); ui.closeModal();
            ui.addPopup3D(g.player.x, 2.8, g.player.z, '💧 Preskong Posong Tubig! +18 Lakas', '#38bdf8');
            ui.addToast('💧 Refreshed at the Backyard Posong Tubig Well! (+18 Lakas, +10 Saya)', 'gold');
            ui.advanceTime(15); saveGame();
          });
          b.querySelector('#fw-han').addEventListener('click', () => { ui.closeModal(); hostHandaanParty(); });
        });
      }
      return;
    }

    if (t === 'museumspot') {
      const id = nt.obj.id;
      if (id === 'exit_museum') ui.exitInterior();
      else if (id === 'museum_heritage') openMuseumHeritageModal();
      else if (id === 'museum_curator') ui.openMuseumCuratorModal();
      else if (id === 'museum_aqua' || id === 'museum_bugs' || id === 'museum_crops') ui.openMuseumCuratorModal();
      return;
    }

    if (t === 'churchspot') {
      const id = nt.obj.id;
      if (id === 'exit_church') ui.exitInterior();
      else if (id === 'church_altar') ui.openModal('⛪ Main Retablo Altar — Simbahan ng San Isidro', (b) => {
        const prayed = !g.creativeMode && g.flags.prayerDay === g.day;
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🙏 Quiet Prayer &amp; Reflection (FREE 1×/day)</div><div class="item-desc">+18 Saya · +1 Karma · 20 mins · Calm Sunset Peace</div></div><button class="px-btn green" id="ca-p" ${prayed ? 'disabled' : ''}>${prayed ? 'PRAYED ✓' : 'PRAY'}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">⛪ Attend Sunday Mass / Simbang Gabi (₱10 Offering)</div><div class="item-desc">+30 Saya · +3 Karma · 45 mins</div></div><button class="px-btn primary" id="ch-m" ${g.money < 10 ? 'disabled' : ''}>₱10</button></div></div>`;
        b.querySelector('#ca-p').addEventListener('click', () => { g.flags.prayerDay = g.day; g.mood = clamp(g.mood + 18, 0, 100); g.karma += 1; ctx.AudioSys.sfxBell(); ui.addToast('🙏 Peaceful prayer at the Altar! +18 Saya, +1 Karma', 'gold'); ui.advanceTime(20); saveGame(); ui.closeModal(); });
        b.querySelector('#ch-m').addEventListener('click', () => { g.money -= 10; g.mood = clamp(g.mood + 30, 0, 100); g.karma += 3; ctx.AudioSys.sfxBell(); ui.addToast('⛪ Blessed Mass! +30 Saya, +3 Karma!', 'gold'); ui.advanceTime(45); saveGame(); ui.closeModal(); });
      });
      else if (id === 'church_candle') ui.openModal('🕯️ Votive Candle Stand', (b) => {
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">🕯️ Magsindi ng Kandila (₱10)</div><div class="item-desc">Light a candle for Nanay &amp; Finals · +22 Saya · +2 Karma</div></div><button class="px-btn primary" id="cc-l" ${g.money < 10 ? 'disabled' : ''}>₱10</button></div>`;
        b.querySelector('#cc-l').addEventListener('click', () => { g.money -= 10; g.mood = clamp(g.mood + 22, 0, 100); g.karma += 2; ctx.AudioSys.sfxBell(); ui.addToast('🕯️ Candle lit! +22 Saya, +2 Karma', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'church_padre') ui.openModal('👨‍🦳 Padre Tomas — Parish Office & Simbang Gabi', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🥞 Buy Simbang Gabi Bibingka (₱40)</div><div class="item-desc">+48 Gutom, +28 Saya!</div></div><button class="px-btn primary" id="ch-b" ${g.money < 40 ? 'disabled' : ''}>₱40</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎁 Give Gift to Padre Tomas</div><div class="item-desc">Share Sampaguita, Kakanin or Farm Harvest (+Karma!)</div></div><button class="px-btn green" id="ch-g">GIFT</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎄 Toggle Ber-Months Festive Mode</div><div class="item-desc">${g.berMonths ? 'Active!' : 'Activate Simbang Gabi chimes &amp; glowing parols!'}</div></div><button class="px-btn purple" id="ch-f">${g.berMonths ? 'ON' : 'ACTIVATE'}</button></div></div>`;
        b.querySelector('#ch-b').addEventListener('click', () => { g.money -= 40; g.hunger = clamp(g.hunger + 48, 0, 100); g.mood = clamp(g.mood + 28, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🥞 Sarap ng mainit na Bibingka!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ch-g').addEventListener('click', () => ui.openGiftModal('alingnena', 'Padre Tomas'));
        b.querySelector('#ch-f').addEventListener('click', () => { g.berMonths = !g.berMonths; ctx.AudioSys.sfxBell(); ui.addToast(g.berMonths ? '🎄 Maligayang Pasko! Ber-Months ON!' : 'Ber-Months OFF', 'gold'); saveGame(); ui.closeModal(); });
      });
      return;
    }

    if (t === 'bahayspot') {
      const id = nt.obj.id;
      if (id === 'exit_home') ui.exitInterior();
      else if (id === 'farm_door') ui.enterInterior('farm', 0, 19.5, '🌾 Welcome to your Big Backyard Farm (Bukid ni Jun-Jun)!');
      else if (id === 'bed') ui.openModal('🛏️ Matulog — End Day?', (b) => {
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">🌙 Sleep until 6:30 AM Tomorrow</div><div class="item-desc">Restores 100% Lakas, grows watered Farm Crops &amp; Livestock, pays Shipping Crate &amp; Business Profits!</div></div><button class="px-btn green" id="bed-s">SLEEP</button></div>`;
        b.querySelector('#bed-s').addEventListener('click', () => { ui.closeModal(); ui.sleepToNextDay(false); });
      });
      else if (id === 'stove') ui.openHomeKitchen();
      else if (id === 'nanay_in') ui.openModal('👩🏽 Nanay Rosa — Home Hub', (body) => {
        const rem = Math.max(0, g.billsTarget - g.billsPaid);
        const hasMed = (g.inventory.biogesic || 0) > 0 && !g.flags.nanayCured;
        const manoDone = !g.creativeMode && g.flags.manoDay === g.day;
        body.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🛋️ 3D Home Renovations (Bed / AC / PC / TV / 2nd Floor)</div></div><button class="px-btn primary" id="nh-r">RENOVATE</button></div>
          <div class="item-row" style="border-color:#ffd166;"><div class="item-info"><div class="item-name">🏰 3rd-Floor Ancestral Mansion, Garage &amp; 6 3D Interior Decor!</div></div><button class="px-btn purple" id="nh-dec">MANSION &amp; DECOR</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎉 Host Barangay Handaan Party (${g.creativeMode ? 'FREE' : '₱450'})</div><div class="item-desc">+1 Heart to ALL neighbors, 100% Gutom/Saya &amp; Fireworks!</div></div><button class="px-btn blue" id="nh-han">HANDAAN!</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">💸 Pay Bills (Left: ₱${rem.toLocaleString()})</div></div><button class="px-btn green" id="nh-p" ${g.money <= 0 || rem <= 0 ? 'disabled' : ''}>PAY ₱${Math.min(g.money, rem).toLocaleString()}</button></div>
          ${hasMed ? `<div class="item-row" style="border-color:#38d9a9;"><div class="item-info"><div class="item-name">🩺 Give Biogesic to Nanay Rosa</div><div class="item-desc">+3 Karma · +2 Hearts · +20 Saya!</div></div><button class="px-btn blue" id="nh-med">GIVE</button></div>` : ''}
          <div class="item-row"><div class="item-info"><div class="item-name">🎁 Give Gift to Nanay Rosa (Flowers / Kakanin / Harvest)</div></div><button class="px-btn purple" id="nh-gift">GIFT ❤️</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🙏 Mano Po (1×/day · +1 Heart · +10 Saya)</div></div><button class="px-btn" id="nh-m" ${manoDone ? 'disabled' : ''}>${manoDone ? 'DONE ✓' : 'MANO PO'}</button></div></div>`;
        body.querySelector('#nh-r').addEventListener('click', () => ui.openHomeRenovations());
        body.querySelector('#nh-dec').addEventListener('click', () => openHomeDecorModal());
        body.querySelector('#nh-han').addEventListener('click', () => hostHandaanParty());
        body.querySelector('#nh-p').addEventListener('click', () => { const a = Math.min(g.money, rem); g.money -= a; g.billsPaid += a; ctx.AudioSys.sfxGood(); ui.addToast(`🧾 Paid ₱${a.toLocaleString()} toward Tuition/Meralco!`, 'gold'); saveGame(); ui.closeModal(); });
        const medBtn = body.querySelector('#nh-med');
        if (medBtn) medBtn.addEventListener('click', () => { g.inventory.biogesic--; g.flags.nanayCured = true; g.karma += 3; g.hearts.nanay = Math.min(5, g.hearts.nanay + 2); g.mood = clamp(g.mood + 20, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast('🩺 Nanay Rosa feels much better! +3 Karma!', 'gold'); saveGame(); ui.closeModal(); });
        body.querySelector('#nh-gift').addEventListener('click', () => ui.openGiftModal('nanay', 'Nanay Rosa'));
        body.querySelector('#nh-m').addEventListener('click', () => { g.flags.manoDay = g.day; addHeart('nanay', 'Nanay Rosa'); g.mood = clamp(g.mood + 10, 0, 100); ctx.AudioSys.sfxGood(); saveGame(); ui.closeModal(); });
      });
      else if (id === 'desk') ui.openModal('📖 Study Desk' + (g.homeReno.pc ? ' & Gaming PC!' : ''), (body) => {
        const gain = studyGainBonus((g.homeReno.aircon ? 22 : 16) + (g.homeReno.pc ? 6 : 0));
        body.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">📖 Study (+${gain}% Aral · 2 hrs)</div><div class="item-desc">-20 Lakas</div></div><button class="px-btn green" id="dk-s" ${!g.creativeMode && g.energy < 20 ? 'disabled' : ''}>ARAL</button></div>
          ${g.homeReno.pc ? `<div class="item-row"><div class="item-info"><div class="item-name">💻 Work Freelance Encoding from Home!</div><div class="item-desc">-26 Lakas · Earn ₱180–₱350+</div></div><button class="px-btn primary" id="dk-w" ${!g.creativeMode && g.energy < 24 ? 'disabled' : ''}>ENCODE</button></div>` : ''}</div>`;
        body.querySelector('#dk-s').addEventListener('click', () => { g.study = clamp(g.study + gain, 0, 100); g.energy = clamp(g.energy - 20, 0, 100); gainXP(25); ctx.AudioSys.sfxGood(); ui.closeModal(); ui.addToast(`📖 Studied at home! +${gain}% Aral!`, 'gold'); ui.advanceTime(120); saveGame(); });
        const dw = body.querySelector('#dk-w'); if (dw) dw.addEventListener('click', () => mg.startEncodingMinigame());
      });
      return;
    }

    if (t === 'campusspot') {
      const id = nt.obj.id;
      if (id === 'exit_campus') ui.exitInterior();
      else if (id === 'prof') ui.openModal('👨‍🏫 Prof. Santos — Pamantasan ng Bayan', (body) => {
        body.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🏫 Attend Class &amp; Recitation (FREE)</div><div class="item-desc">-18 Lakas · Boosts Aral &amp; XP · 2 hrs</div></div><button class="px-btn primary" id="pr-c" ${!g.creativeMode && g.energy < 18 ? 'disabled' : ''}>PASOK</button></div>
          ${(g.day >= 7 || g.mode === 'sandbox' || g.creativeMode) ? `<div class="item-row"><div class="item-info"><div class="item-name">📝 Take Final Exam / Choose Career Path!</div></div><button class="px-btn green" id="pr-e">EXAM / CAREER</button></div>` : ''}</div>`;
        body.querySelector('#pr-c').addEventListener('click', () => mg.startQuizMinigame(false));
        const pe = body.querySelector('#pr-e'); if (pe) pe.addEventListener('click', () => { if (g.flags.examTaken || g.mode === 'sandbox') ui.openCareerSelector(); else mg.startQuizMinigame(true); });
      });
      else if (id === 'bea_in') ui.openModal('👩🏻‍🎓 Ate Bea — Study Buddy & Ligawan', (b) => {
        const gain = studyGainBonus(15);
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">📚 Study Together with Ate Bea (FREE · 1 hr)</div><div class="item-desc">+${gain}% Aral · -12 Lakas · +10 Saya · +1 Ate Bea Heart (1×/day)</div></div><button class="px-btn green" id="bea-go" ${!g.creativeMode && g.energy < 12 ? 'disabled' : ''}>STUDY</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎁 Give Gift to Ate Bea (${g.hearts.bea || 0}/5 ❤️)</div></div><button class="px-btn purple" id="bea-gift">GIFT ❤️</button></div>
          <div class="item-row" style="border-color:#f06595;"><div class="item-info"><div class="item-name">💕 Sunset Halo-Halo &amp; Cineplex Ligawan Date!</div><div class="item-desc">Requires 3+ Hearts (₱160) · Maxes to 5 Hearts + 100% Saya!</div></div><button class="px-btn primary" id="bea-date">DATE 💕</button></div></div>`;
        b.querySelector('#bea-go').addEventListener('click', () => {
          if (g.flags.beaStudyDay !== g.day) { g.flags.beaStudyDay = g.day; addHeart('bea', 'Ate Bea'); }
          g.energy = clamp(g.energy - 12, 0, 100); g.study = clamp(g.study + gain, 0, 100); g.mood = clamp(g.mood + 10, 0, 100);
          ctx.AudioSys.sfxGood(); ui.addToast(`👩🏻‍🎓 Studied with Ate Bea! +${gain}% Aral!`, 'gold'); ui.closeModal(); ui.advanceTime(60); saveGame();
        });
        b.querySelector('#bea-gift').addEventListener('click', () => ui.openGiftModal('bea', 'Ate Bea'));
        b.querySelector('#bea-date').addEventListener('click', () => openLigawanDateModal('bea'));
      });
      else if (id === 'library_in') ui.openModal('📚 Aircon Campus Library', (b) => {
        const gain = studyGainBonus(16);
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">📖 Quiet Library Session (FREE · 90 mins)</div><div class="item-desc">+${gain}% Aral · -14 Lakas</div></div><button class="px-btn green" id="lib-go" ${!g.creativeMode && g.energy < 14 ? 'disabled' : ''}>READ</button></div>`;
        b.querySelector('#lib-go').addEventListener('click', () => { g.study = clamp(g.study + gain, 0, 100); g.energy = clamp(g.energy - 14, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast(`📚 Library Study +${gain}% Aral!`, 'gold'); ui.closeModal(); ui.advanceTime(90); saveGame(); });
      });
      else if (id === 'shady_guy') ui.showDialogue('Shady Classmate', 'Temptation', '🕶️', 'Gusto mo ng Kodigo sa Finals? ₱100 (+2 score, 40% risk mahuli!)', [
        { label: 'Bili ₱100', style: 'primary', action: () => { if (g.money >= 100) { g.money -= 100; g.flags.kodigoBought = true; g.karma -= 3; ctx.AudioSys.sfxBad(); ui.addToast('🕶️ Bought Kodigo... (-3 Karma)', 'warn'); saveGame(); } else ui.addToast('Kulang ₱100!', 'warn'); } },
        { label: g.flags.shadyPassDay === g.day ? 'Pass! (No thanks)' : 'Pass! (+2 Karma · 1×/day)', style: 'green', action: () => { if (g.flags.shadyPassDay !== g.day) { g.flags.shadyPassDay = g.day; g.karma += 2; ctx.AudioSys.sfxGood(); ui.addToast('✨ Honest Iskolar! +2 Karma!', 'gold'); saveGame(); } else ui.addToast('👍 Already refused shady offers today.', ''); } }
      ]);
      return;
    }

    if (t === 'mallstall') {
      const id = nt.obj.id;
      if (id === 'mallexit') ui.exitInterior();
      else if (id === 'bidabee') ui.openGenericShop('🍗 Bida-Bee Fastfood (Mall)', 'Langhap-sarap!', ['chickenjoy', 'spag', 'kopiko'], true, 'mall', 'mall');
      else if (id === 'bookstore') ui.openGenericShop('📚 Bayani Bookstore (Mall)', 'School supplies!', ['reviewer', 'scicalc', 'powerbank'], false, 'mall', 'mall');
      else if (id === 'arcade') ui.openModal('🎮 Quantum Mall Arcade', (b) => {
        if (g.flags.arcadeWinDay !== g.day) { g.flags.arcadeWinDay = g.day; g.flags.arcadeWins = 0; }
        const cost = g.creativeMode ? 0 : 30;
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">🕹️ Play Arcade Tokens (₱${cost})</div><div class="item-desc">+28 Saya · 22% chance to win ₱85 ticket jackpot (${g.flags.arcadeWins || 0}/3 daily) · 25 mins</div></div><button class="px-btn primary" id="ba" ${g.money < cost ? 'disabled' : ''}>PLAY ₱${cost}</button></div>`;
        mountShopVignette(b, 'mall');
        b.querySelector('#ba').addEventListener('click', () => {
          g.money -= cost; g.mood = clamp(g.mood + 28, 0, 100);
          if ((g.flags.arcadeWins || 0) < 3 && Math.random() < 0.22) {
            g.flags.arcadeWins = (g.flags.arcadeWins || 0) + 1;
            g.money += 85; ctx.AudioSys.sfxGood(); ui.addToast('🎉 Arcade Ticket Jackpot +₱85! +28 Saya!', 'gold');
          } else ui.addToast('🎮 Fun Quantum Arcade session! +28 Saya!', '');
          ui.closeModal(); ui.advanceTime(25); saveGame();
        });
      });
      else if (id === 'supermart') ui.openGenericShop('🛒 Maligaya Supermart', 'Groceries & Raw Ingredients!', ['raw_rice', 'raw_pork', 'raw_egg', 'wholesale', 'biogesic', 'payong', 'minifan'], false, 'mall', 'mall');
      return;
    }

    if (t === 'loc') {
      const id = nt.obj.id;
      if (id === 'mall') ui.enterInterior('mall', 0, 14.5, '❄️ Welcome to Maligaya Supermall!');
      else if (id === 'bahay') ui.enterInterior('bahay', 0, 7.5, '🏠 Welcome home to Bahay ni Nanay!');
      else if (id === 'pamantasan') ui.enterInterior('campus', 0, 9.5, '🎓 Welcome to Pamantasan Classroom & Library!');
      else if (id === 'church') ui.enterInterior('church', 0, 12.5, '⛪ Welcome inside Simbahan ng San Isidro!');
      else if (id === 'museum') ui.enterInterior('museum', 0, 12.2, '🏛️ Welcome to Maligaya Nature Museum & Collector Hall!');
      else if (id === 'agrivet') ui.openAgrivetShop();
      else if (id === 'nursery') ui.openNurseryShop();
      else if (id === 'hardware') ui.openHardwareShop();
      else if (id === 'kakanin') ui.openKakaninShop();
      else if (id === 'buko') ui.openBukoShop();
      else if (id === 'furniture') ui.openFurnitureShop();
      else if (id === 'flowers') ui.openFlowerShop();
      else if (id === 'baitshop') ui.openBaitShop();
      else if (id === 'toda') ui.openModal('🛺 MALIGAYA TODA TRICYCLE TERMINAL', (b) => {
        const trikeCost = g.creativeMode ? 0 : 950;
        const owned = !!(g.rides && g.rides.tricycle);
        b.innerHTML = `<p style="margin-top:0;">Kuya Bert: "Biyahe na tayo boss Jun-Jun! Pick up passengers across town &amp; earn real fares + speed tips!" · Trips Completed: <strong style="color:#4ade80;">${g.todaCompleted || 0}</strong> · Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row" style="border-color:#22c55e;"><div class="item-info"><div class="item-name">🛺 Drive Physical 3D TODA 2-Passenger Shift! (FREE Loaner Trike)</div><div class="item-desc">Pick up &amp; drop off 2 passengers across our 2× City! Auto-returns loaner trike when done · Earn ₱240–₱420+ · -8 Lakas · +12 Saya</div></div><button class="px-btn green" id="td-go" ${g.todaShift || (!g.creativeMode && g.energy < 8) ? 'disabled' : ''}>${g.todaShift ? 'ON SHIFT' : 'START SHIFT!'}</button></div>
            <div class="item-row" style="border-color:#facc15;"><div class="item-info"><div class="item-name">🔑 Buy Your Own Pinoy TODA Tricycle (${owned ? 'OWNED ✓' : '₱' + trikeCost})</div><div class="item-desc">Keep a personal 3D TODA Tricycle in your Garage Switcher [R] to cruise anytime!</div></div><button class="px-btn primary" id="td-buy" ${owned || g.money < trikeCost ? 'disabled' : ''}>${owned ? 'OWNED' : 'BUY ₱' + trikeCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🚙 Open Vehicle Garage &amp; Showroom</div><div class="item-desc">Switch between BMX, E-Bike, TODA Tricycle, Vespa &amp; Owner-Type Jeep!</div></div><button class="px-btn blue" id="td-gar">GARAGE</button></div>
          </div>`;
        mountShopVignette(b, 'toda');
        b.querySelector('#td-go').addEventListener('click', () => { ui.closeModal(); ui.startTodaShift(); });
        b.querySelector('#td-buy').addEventListener('click', () => {
          g.money -= trikeCost; g.rides.tricycle = true; g.riding = 'tricycle'; g.preferredVehicle = 'tricycle';
          if (ctx.world) ctx.world.syncRideMesh();
          ctx.AudioSys.sfxGood(); ui.addToast('🛺 Bought your own 3D Pinoy TODA Tricycle! Press [R] anytime to switch vehicles!', 'gold');
          saveGame(); ui.closeModal();
        });
        b.querySelector('#td-gar').addEventListener('click', () => openVehicleShowroomModal());
      });
      else if (id === 'techshop') ui.openGenericShop(
        '📱 GADGETHUB TECH & LIFESTYLE',
        'Smart gear & home upgrades that boost work pay, study speed, and cut utility bills!',
        ['smartwatch', 'headphones', 'drone_cam', 'espresso_maker', 'solar_panels'],
        false, 'mall', 'techshop'
      );
      else if (id === 'boutique') ui.openGenericShop(
        '💍 ALAHAS & PASALUBONG BOUTIQUE',
        'Fine Filipino gifts, South Sea Pearls, Pine Perfume & VIP Fiesta Fireworks!',
        ['pearl_necklace', 'gold_cufflinks', 'pine_perfume', 'vip_fireworks', 'jeep_miniature'],
        false, 'std', 'boutique'
      );
      else if (id === 'gym') ui.openModal('🥊 BAKAL GYM & BOXING CLUB', (b) => {
        const memCost = g.creativeMode ? 0 : 450;
        const wkCost = g.creativeMode ? 0 : 40;
        const shCost = g.creativeMode ? 0 : 65;
        const wkDone = !g.creativeMode && g.flags.gymWorkoutDay === g.day;
        b.innerHTML = `<p style="margin-top:0;">Coach Rico: "Lakas ng katawan, lakas ng diskarte!" · Membership: <strong style="color:${g.gymMember ? '#4ade80' : '#94a3b8'};">${g.gymMember ? 'ACTIVE (+8% Speed, -15% Hunger Drain)' : 'Walk-In'}</strong> · Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row" style="border-color:#4ade80;"><div class="item-info"><div class="item-name">💪 Lifetime Bakal Gym Membership (${g.gymMember ? 'ACTIVE ✓' : '₱' + memCost})</div><div class="item-desc">Permanent +8% Walk/Sprint Speed &amp; 15% slower Hunger drain!</div></div><button class="px-btn green" id="gy-mem" ${g.gymMember || g.money < memCost ? 'disabled' : ''}>${g.gymMember ? 'MEMBER' : '₱' + memCost}</button></div>
            <div class="item-row" style="border-color:#ef4444;"><div class="item-info"><div class="item-name">🥊 Heavy Bag Boxing Combo Rush (₱${wkCost} · 1×/day)</div><div class="item-desc">Animated punching bag minigame! Win ₱45–₱85 sparring tip · -16 Lakas · +22 Saya · +35 XP · 45 mins</div></div><button class="px-btn primary" id="gy-wk" ${wkDone || g.money < wkCost || (!g.creativeMode && g.energy < 16) ? 'disabled' : ''}>${wkDone ? 'DONE ✓' : 'TRAIN ₱' + wkCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🥤 Choco-Whey Protein Shake (₱${shCost})</div><div class="item-desc">Instant boost! +32 Gutom · +28 Lakas · +10 Saya</div></div><button class="px-btn blue" id="gy-sh" ${g.money < shCost ? 'disabled' : ''}>BUY ₱${shCost}</button></div>
          </div>`;
        mountShopVignette(b, 'gym');
        b.querySelector('#gy-mem').addEventListener('click', () => { g.money -= memCost; g.gymMember = true; g.karma += 1; ctx.AudioSys.sfxGood(); ui.addToast('💪 Welcome to Bakal Gym! Permanent +8% Speed & Stamina!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#gy-wk').addEventListener('click', () => { ui.closeModal(); mg.startGymPunchMinigame(); });
        b.querySelector('#gy-sh').addEventListener('click', () => { g.money -= shCost; g.hunger = clamp(g.hunger + 32, 0, 100); g.energy = clamp(g.energy + 28, 0, 100); g.mood = clamp(g.mood + 10, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🥤 Choco-Whey Protein Shake! +32 Gutom & +28 Lakas!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'hilot') ui.openModal("💆 ATE LORNA'S PINOY HILOT & VENTOSA SPA", (b) => {
        const hiCost = g.creativeMode ? 0 : 110;
        const vnCost = g.creativeMode ? 0 : 85;
        const teaCost = g.creativeMode ? 0 : 35;
        const oilCost = g.creativeMode ? 0 : 65;
        const hiDone = !g.creativeMode && g.flags.gymSpaDay === g.day;
        b.innerHTML = `<p style="margin-top:0;">Ate Lorna: "Relaks ka muna, anak — mainit na langis ng niyog at dahon ng saging!" · Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row" style="border-color:#c084fc;"><div class="item-info"><div class="item-name">💆 Full Traditional Pinoy Hilot Massage (₱${hiCost} · 1×/day)</div><div class="item-desc">Restores 100% Lakas &amp; 100% Saya · 45 mins</div></div><button class="px-btn purple" id="hl-hi" ${hiDone || g.money < hiCost ? 'disabled' : ''}>${hiDone ? 'DONE ✓' : 'SPA ₱' + hiCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🕯️ Warm Ventosa Cupping Therapy (₱${vnCost})</div><div class="item-desc">Deep shoulder relief! +65 Lakas · +55 Saya · +1 Karma · 30 mins</div></div><button class="px-btn blue" id="hl-vn" ${g.money < vnCost ? 'disabled' : ''}>BOOK ₱${vnCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🍵 Hot Ginger Salabat Tea (₱${teaCost})</div><div class="item-desc">Soothing Pinoy brew! +12 Gutom · +30 Lakas · +20 Saya</div></div><button class="px-btn green" id="hl-tea" ${g.money < teaCost ? 'disabled' : ''}>DRINK ₱${teaCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🌿 Buy Sampaguita Hilot Oil Gift (₱${oilCost})</div><div class="item-desc">Packaged herbal gift! +2 Friendship Hearts &amp; +2 Karma when gifted!</div></div><button class="px-btn primary" id="hl-oil" ${g.money < oilCost ? 'disabled' : ''}>BUY ₱${oilCost}</button></div>
          </div>`;
        mountShopVignette(b, 'hilot');
        b.querySelector('#hl-hi').addEventListener('click', () => { g.money -= hiCost; g.flags.gymSpaDay = g.day; g.energy = 100; g.mood = 100; ctx.AudioSys.sfxGood(); ui.addToast('💆 Ate Lorna’s Traditional Hilot! 100% Lakas & 100% Saya restored!', 'gold'); ui.closeModal(); ui.advanceTime(45); saveGame(); });
        b.querySelector('#hl-vn').addEventListener('click', () => { g.money -= vnCost; g.energy = clamp(g.energy + 65, 0, 100); g.mood = clamp(g.mood + 55, 0, 100); g.karma += 1; ctx.AudioSys.sfxGood(); ui.addToast('🕯️ Relaxing Ventosa Cupping! +65 Lakas, +55 Saya & +1 Karma!', 'gold'); ui.closeModal(); ui.advanceTime(30); saveGame(); });
        b.querySelector('#hl-tea').addEventListener('click', () => { g.money -= teaCost; g.hunger = clamp(g.hunger + 12, 0, 100); g.energy = clamp(g.energy + 30, 0, 100); g.mood = clamp(g.mood + 20, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🍵 Mainit na Salabat Tea! +30 Lakas & +20 Saya!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#hl-oil').addEventListener('click', () => { g.money -= oilCost; g.inventory.sampaguita_oil = (g.inventory.sampaguita_oil || 0) + 1; ctx.AudioSys.sfxBuy(); ui.addToast('🌿 Bought Sampaguita Hilot Oil! Gift to Nanay Rosa or any neighbor!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'clawshop') ui.openModal('🕹️ KANTO RETRO CLAW & ARCADE', (b) => {
        if (g.flags.clawDay !== g.day) { g.flags.clawDay = g.day; g.flags.clawPlays = 0; }
        const cost = g.creativeMode ? 0 : 25;
        const plushQty = g.inventory.claw_plush || 0;
        const maxed = !g.creativeMode && (g.flags.clawPlays || 0) >= 5;
        b.innerHTML = `<p style="margin-top:0;">Line up the steel claw over plushies &amp; golden coin capsules! Plays today: <strong style="color:#f472b6;">${g.flags.clawPlays || 0}/5</strong> · Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row" style="border-color:#ec4899;"><div class="item-info"><div class="item-name">🕹️ Play Animated 2D Claw Machine (₱${cost})</div><div class="item-desc">Steer &amp; drop claw to grab Kalabaw Plushies or ₱65–₱120 Coin Capsules! +20 Saya · 10 mins</div></div><button class="px-btn primary" id="cl-go" ${maxed || g.money < cost ? 'disabled' : ''}>${maxed ? 'LIMIT 5/5' : 'PLAY ₱' + cost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🧸 Trade Won Kalabaw Plushies (${plushQty} in bag)</div><div class="item-desc">Exchange spare plushies for ₱85 each, or keep them as +2 Heart NPC gifts!</div></div><button class="px-btn green" id="cl-sell" ${plushQty <= 0 ? 'disabled' : ''}>SELL +₱${plushQty * 85}</button></div>
          </div>`;
        mountShopVignette(b, 'clawshop');
        b.querySelector('#cl-go').addEventListener('click', () => { ui.closeModal(); mg.startClawMachineMinigame(); });
        b.querySelector('#cl-sell').addEventListener('click', () => {
          const val = plushQty * 85;
          g.inventory.claw_plush = 0; g.money += val; g.dailyIncome = (g.dailyIncome || 0) + val;
          ctx.AudioSys.sfxCoin(); ui.addToast(`🧸 Traded ${plushQty} Plushie(s) for +₱${val}!`, 'gold'); saveGame(); ui.closeModal();
        });
      });
      else if (id === 'musicshop') ui.openModal("🎸 MANG TONY'S OPM HARANA & GUITAR SHOP", (b) => {
        if (g.flags.haranaDay !== g.day) { g.flags.haranaDay = g.day; g.flags.haranaPlays = 0; }
        const maxed = !g.creativeMode && (g.flags.haranaPlays || 0) >= 2;
        const gCost = g.creativeMode ? 0 : 420;
        const uCost = g.creativeMode ? 0 : 260;
        const ownG = !!(g.gear && g.gear.acoustic_guitar);
        const ownU = !!(g.gear && g.gear.ukulele_pro);
        b.innerHTML = `<p style="margin-top:0;">Mang Tony: "Harana na sa Plaza, anak! Own a Cebu Guitar for +35% busking tips!" · Sets today: <strong style="color:#fde047;">${g.flags.haranaPlays || 0}/2</strong> · Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row" style="border-color:#facc15;"><div class="item-info"><div class="item-name">🎸 Play OPM Harana Guitar Busking Minigame (${g.flags.haranaPlays || 0}/2 today)</div><div class="item-desc">Strum OPM chords on the fretboard! Earn ₱125–₱240+ tips · -12 Lakas · +22 Saya · +1 Karma · 30 mins</div></div><button class="px-btn primary" id="ms-play" ${maxed || (!g.creativeMode && g.energy < 12) ? 'disabled' : ''}>${maxed ? 'DONE 2/2' : 'BUSK 🎸'}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🎸 Cebu Craft Acoustic Guitar (${ownG ? 'OWNED ✓' : '₱' + gCost})</div><div class="item-desc">Permanent +35% OPM Harana busking tips &amp; +15% Videoke Saya!</div></div><button class="px-btn green" id="ms-g" ${ownG || g.money < gCost ? 'disabled' : ''}>${ownG ? 'OWNED' : 'BUY ₱' + gCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🪕 Tropical Bamboo Ukulele (${ownU ? 'OWNED ✓' : '₱' + uCost})</div><div class="item-desc">Permanent +20% Harana busking tips &amp; +8 morning Saya!</div></div><button class="px-btn blue" id="ms-u" ${ownU || g.money < uCost ? 'disabled' : ''}>${ownU ? 'OWNED' : 'BUY ₱' + uCost}</button></div>
          </div>`;
        mountShopVignette(b, 'musicshop');
        b.querySelector('#ms-play').addEventListener('click', () => { ui.closeModal(); mg.startHaranaBuskingMinigame(); });
        b.querySelector('#ms-g').addEventListener('click', () => { g.money -= gCost; g.gear.acoustic_guitar = true; ctx.AudioSys.sfxGood(); ui.addToast('🎸 Bought Cebu Craft Acoustic Guitar! +35% Harana Busking Tips!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ms-u').addEventListener('click', () => { g.money -= uCost; g.gear.ukulele_pro = true; ctx.AudioSys.sfxGood(); ui.addToast('🪕 Bought Tropical Bamboo Ukulele! +20% Harana Tips!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'lrt') {
        unlockAch('lrt_rider'); ctx.AudioSys.sfxLRT();
        const cbdCost = g.creativeMode ? 0 : 25;
        const bagCost = g.creativeMode ? 0 : 700;
        ui.openModal('🚆 LRT-2 MALIGAYA & PROVINCIAL BUS TERMINAL', (b) => {
          b.innerHTML = `<p style="margin-top:0;">Tap your Beep Card or board the Victory Liner Provincial Bus! Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list">
            <div class="item-row"><div class="item-info"><div class="item-name">🚆 Ride LRT-2 to MAKATI / CUBAO CBD (₱${cbdCost})</div><div class="item-desc">BPO Night Shift, Review Center, Cinema, Condo &amp; CBD Franchise Branch!</div></div><button class="px-btn blue" id="tr-cbd" ${g.money < cbdCost ? 'disabled' : ''}>₱${cbdCost}</button></div>
            <div class="item-row" style="border-color:#4ade80;"><div class="item-info"><div class="item-name">🚌 Victory Liner to GRAND 3× BAGUIO CITY (₱${bagCost})</div><div class="item-desc">Burnham Lagoon, Session Road, Cathedral, Wright Park, John Hay &amp; Mines View Mountain Lights!</div></div><button class="px-btn primary" id="tr-bag" ${g.money < bagCost ? 'disabled' : ''}>₱${bagCost}</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">🚌 Work as Jeepney Konduktor (Sukli Rush!)</div><div class="item-desc">Earn ₱200–₱360 computing Filipino fares! · -22 Lakas</div></div><button class="px-btn green" id="tr-kon" ${!g.creativeMode && g.energy < 22 ? 'disabled' : ''}>WORK</button></div></div>`;
          b.querySelector('#tr-cbd').addEventListener('click', () => { g.money -= cbdCost; ui.closeModal(); ui.enterInterior('cbd', 0, 16, '🚆 Arrived at Makati / Cubao CBD via LRT-2!'); ui.advanceTime(25); });
          b.querySelector('#tr-bag').addEventListener('click', () => { g.money -= bagCost; ui.closeModal(); ui.enterInterior('baguio', 0, 48, '🌲 Welcome to GRAND 3× BAGUIO CITY · Summer Capital of the Philippines!'); ui.advanceTime(90); });
          b.querySelector('#tr-kon').addEventListener('click', () => { ui.closeModal(); mg.startKonduktorMinigame(); });
        });
      }
      else if (id === 'bilyaran') mg.startBilyaranMinigame();
      else if (id === 'perya') ui.openModal('🎡 BARANGAY PERYA — OPEN-AIR FIESTA CARNIVAL', (b) => {
        if (g.flags.ringTossDay !== g.day) { g.flags.ringTossDay = g.day; g.flags.ringTossCnt = 0; }
        const rideCost = (amt) => g.creativeMode ? 0 : amt;
        const fwC = rideCost(25), carC = rideCost(20), vikC = rideCost(30), octC = rideCost(30), rtC = rideCost(25), ccC = rideCost(20);
        const rtMaxed = !g.creativeMode && (g.flags.ringTossCnt || 0) >= 5;
        b.innerHTML = `<p style="margin-top:0;">Maligayang Piyesta! Walk around all 4 rides next to the Basketball Court, try the Pinoy Color Game, or grab Cotton Candy! Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong></p><div class="item-list">
          <div class="item-row" style="border-color:#e879f9;"><div class="item-info"><div class="item-name">🎲 Classic Pinoy Color Game (6-Color Dice Booth)</div><div class="item-desc">Taya na! Pick Red, Blue, Yellow, Green, Pink or White — win up to 4×!</div></div><button class="px-btn purple" id="py-cg">PLAY 🎲</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎡 Ride Giant Ferris Wheel (Tsubibo · ₱${fwC})</div><div class="item-desc">Overlooking Maligaya Crossing &amp; Basketball Court! · +35 Saya · 15 mins</div></div><button class="px-btn primary" id="py-fw" ${g.money < fwC ? 'disabled' : ''}>RIDE ₱${fwC}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎠 Ride Fiesta Carousel (₱${carC})</div><div class="item-desc">Spin on painted festival ponies under glowing lights! · +26 Saya · 10 mins</div></div><button class="px-btn blue" id="py-car" ${g.money < carC ? 'disabled' : ''}>RIDE ₱${carC}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">⛵ Ride Swinging Viking Pirate Ship (₱${vikC})</div><div class="item-desc">Heart-pounding fiesta pendulum swing! · +42 Saya · 15 mins</div></div><button class="px-btn green" id="py-vik" ${g.money < vikC ? 'disabled' : ''}>RIDE ₱${vikC}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🐙 Ride Spinning Fiesta Octopus (₱${octC})</div><div class="item-desc">Whirling, dipping carnival octopus pods! · +40 Saya · 15 mins</div></div><button class="px-btn blue" id="py-oct" ${g.money < octC ? 'disabled' : ''}>RIDE ₱${octC}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎯 Ring Toss &amp; Drop Ball Prize Booth (₱${rtC} · ${g.flags.ringTossCnt || 0}/5 today)</div><div class="item-desc">24% chance for ₱45–₱75 cash prize OR Giant Perya Plushie (+28 Saya) · 10 mins</div></div><button class="px-btn primary" id="py-rt" ${rtMaxed || g.money < rtC ? 'disabled' : ''}>${rtMaxed ? 'LIMIT 5/5' : 'TOSS ₱' + rtC}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍭 Cotton Candy &amp; Butter Popcorn Cart (₱${ccC})</div><div class="item-desc">Sweet pink &amp; blue fiesta fluff! · +24 Gutom, +24 Saya</div></div><button class="px-btn green" id="py-cc" ${g.money < ccC ? 'disabled' : ''}>BUY ₱${ccC}</button></div></div>`;
        mountShopVignette(b, 'perya');
        const doRide = (cost, saya, mins, popup, toast) => {
          g.money -= cost;
          g.mood = clamp(g.mood + saya, 0, 100);
          gainXP(14);
          ctx.AudioSys.sfxGood();
          ui.addPopup3D(g.player.x, 3.2, g.player.z, popup, '#fde047');
          ui.addToast(toast, 'gold');
          ui.advanceTime(mins);
          saveGame();
          ui.closeModal();
        };
        b.querySelector('#py-cg').addEventListener('click', () => { ui.closeModal(); mg.startColorGame(); });
        b.querySelector('#py-fw').addEventListener('click', () => doRide(fwC, 35, 15, '🎡 TSUBIBO VIEW! +35 Saya!', '🎡 What a view of Maligaya Crossing from the Giant Ferris Wheel! +35 Saya!'));
        b.querySelector('#py-car').addEventListener('click', () => doRide(carC, 26, 10, '🎠 FIESTA CAROUSEL! +26 Saya!', '🎠 Breezy fiesta spin on the Carousel! +26 Saya!'));
        b.querySelector('#py-vik').addEventListener('click', () => doRide(vikC, 42, 15, '⛵ VIKING SHIP! +42 Saya!', '⛵ Whoa!! Screaming with laughter on the Swinging Viking Ship! +42 Saya!'));
        b.querySelector('#py-oct').addEventListener('click', () => doRide(octC, 40, 15, '🐙 OCTOPUS RIDE! +40 Saya!', '🐙 Dizzying fun on the Spinning Fiesta Octopus! +40 Saya!'));
        b.querySelector('#py-rt').addEventListener('click', () => {
          g.money -= rtC;
          g.flags.ringTossCnt = (g.flags.ringTossCnt || 0) + 1;
          const r = Math.random();
          if (r < 0.24) {
            const win = 45 + Math.floor(Math.random() * 31);
            g.money += win; g.mood = clamp(g.mood + 18, 0, 100);
            ctx.AudioSys.sfxCoin();
            ui.addPopup3D(g.player.x, 2.8, g.player.z, `🎯 JACKPOT +₱${win}!`, '#4ade80');
            ui.addToast(`🎯 Bullseye Ring Toss! Won ₱${win} cash prize +18 Saya!`, 'gold');
          } else if (r < 0.72) {
            g.mood = clamp(g.mood + 28, 0, 100); g.karma += 1;
            ctx.AudioSys.sfxGood();
            ui.addPopup3D(g.player.x, 2.8, g.player.z, '🧸 GIANT PLUSHIE! +28 Saya!', '#f472b6');
            ui.addToast('🧸 You won a cute Giant Perya Teddy Plushie! +28 Saya, +1 Karma!', 'gold');
          } else {
            g.mood = clamp(g.mood + 10, 0, 100);
            ctx.AudioSys.sfxClick();
            ui.addToast('🎯 So close! Bounced off the bottle rim — +10 Saya for trying!', '');
          }
          gainXP(10); ui.advanceTime(10); saveGame(); ui.closeModal();
        });
        b.querySelector('#py-cc').addEventListener('click', () => {
          g.money -= ccC;
          g.hunger = clamp(g.hunger + 24, 0, 100);
          g.mood = clamp(g.mood + 24, 0, 100);
          ctx.AudioSys.sfxBuy();
          ui.addPopup3D(g.player.x, 2.6, g.player.z, '🍭 COTTON CANDY! +24 Saya!', '#f9a8d4');
          ui.addToast('🍭 Sweet pink Cotton Candy & Butter Popcorn! +24 Gutom, +24 Saya!', 'gold');
          saveGame(); ui.closeModal();
        });
      });
      else if (id === 'carwash') ui.openModal("🚿 Mang Ramon's Car Wash & Vulcanizing", (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🚿 Jeepney Car Wash Rush (+₱${workPayBonus(210)})</div><div class="item-desc">Scrub muddy Sarao Jeepneys! · -18 Lakas</div></div><button class="px-btn primary" id="cw-w" ${!g.creativeMode && g.energy < 18 ? 'disabled' : ''}>WASH</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🔧 Vehicle Turbo Tune-Up (₱350)</div><div class="item-desc">Permanent +20% ride speed on all bikes, Vespa &amp; Owner-Type Jeep!</div></div><button class="px-btn green" id="cw-t" ${g.bikeTuned || g.money < 350 ? 'disabled' : ''}>${g.bikeTuned ? 'TUNED ✓' : '₱350'}</button></div></div>`;
        mountShopVignette(b, 'carwash');
        b.querySelector('#cw-w').addEventListener('click', () => { ui.closeModal(); mg.startCarWashMinigame(); });
        b.querySelector('#cw-t').addEventListener('click', () => { g.money -= 350; g.bikeTuned = true; ctx.AudioSys.sfxGood(); ui.addToast('🔧 Turbo Tuned! +20% Top Speed!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'halohalo') ui.openModal("🍧 Aling Celia's Halo-Halo Stand", (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🍧 Halo-Halo Master Assembly Rush (+₱${workPayBonus(195)})</div><div class="item-desc">Layer 3 perfect Halo-Halo cups! · -16 Lakas</div></div><button class="px-btn primary" id="hh-w" ${!g.creativeMode && g.energy < 16 ? 'disabled' : ''}>WORK</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍧 Buy Special Halo-Halo (₱45)</div><div class="item-desc">+30 Gutom, +25 Saya, +20 Lakas!</div></div><button class="px-btn green" id="hh-b" ${g.money < 45 ? 'disabled' : ''}>₱45</button></div></div>`;
        mountShopVignette(b, 'halohalo');
        b.querySelector('#hh-w').addEventListener('click', () => { ui.closeModal(); mg.startHaloHaloMinigame(); });
        b.querySelector('#hh-b').addEventListener('click', () => { g.money -= 45; g.hunger = clamp(g.hunger + 30, 0, 100); g.mood = clamp(g.mood + 25, 0, 100); g.energy = clamp(g.energy + 20, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🍧 Malamig na Special Halo-Halo!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'labada') ui.openModal('💧 Tubig Refilling & Labada Express', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🧺 Fresh Labada Drop-Off (₱40)</div><div class="item-desc">Bango ng damit! +22 Saya · +1 Karma</div></div><button class="px-btn green" id="lb-l" ${g.money < 40 ? 'disabled' : ''}>₱40</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">💧 5-Gallon Tubig Delivery Shift (+₱${workPayBonus(165)})</div><div class="item-desc">Deliver blue water jugs around South Subd! · -20 Lakas</div></div><button class="px-btn primary" id="lb-w" ${!g.creativeMode && g.energy < 20 ? 'disabled' : ''}>WORK</button></div></div>`;
        mountShopVignette(b, 'labada');
        b.querySelector('#lb-l').addEventListener('click', () => { g.money -= 40; g.mood = clamp(g.mood + 22, 0, 100); g.karma += 1; ctx.AudioSys.sfxGood(); ui.addToast('🧺 Freshly washed clothes! +22 Saya, +1 Karma!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#lb-w').addEventListener('click', () => { const p = workPayBonus(165); g.money += p; g.energy = clamp(g.energy - 20, 0, 100); unlockAch('first_pay'); gainXP(25); ctx.AudioSys.sfxCoin(); ui.addToast(`💧 Delivered 5-Gallon Tubig Jugs! +₱${p}!`, 'gold'); ui.closeModal(); ui.advanceTime(40); saveGame(); });
      });
      else if (id === 'petshop') ui.openModal('🐾 Maligaya Pet Shop & Vet', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row" style="border-color:#ffd166;"><div class="item-info"><div class="item-name">👒 Pet Tricks &amp; 3D Pet Accessories Wardrobe!</div><div class="item-desc">Train Sit, Spin, High-Five, Coin Fetch + Bandana, Tiny Buri Hat &amp; Golden Bowtie!</div></div><button class="px-btn purple" id="ps-tr">TRICKS &amp; HATS</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🐕 Bantay Super-Sniffer Treats (₱150)</div><div class="item-desc">Doubles Bantay's coin-sniffing radius!</div></div><button class="px-btn primary" id="ps-b" ${g.bantayUpgraded || g.money < 150 ? 'disabled' : ''}>${g.bantayUpgraded ? 'UPGRADED ✓' : '₱150'}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🐈 Adopt Muning the Puspin Cat (₱120)</div><div class="item-desc">2nd 3D companion who follows you in Town &amp; Backyard Farm!</div></div><button class="px-btn green" id="ps-c" ${g.catAdopted || g.money < 120 ? 'disabled' : ''}>${g.catAdopted ? 'ADOPTED ✓' : '₱120'}</button></div></div>`;
        mountShopVignette(b, 'petshop');
        b.querySelector('#ps-tr').addEventListener('click', () => openPetTricksModal());
        b.querySelector('#ps-b').addEventListener('click', () => { g.money -= 150; g.bantayUpgraded = true; ctx.AudioSys.sfxBark(); ui.addToast('🐕 Bantay Super-Sniffer unlocked!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ps-c').addEventListener('click', () => { g.money -= 120; g.catAdopted = true; g.karma += 2; if (ctx.world && ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes(); ctx.AudioSys.sfxGood(); ui.addToast('🐈 Adopted Muning the Puspin Cat! She follows you in Town & Farm!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'mybiz') ui.openMyBusinessMenu();
      else if (id === 'palengke') ui.openPalengkeMenu();
      else if (id === 'barangay') ui.openBarangayHallMenu();
      else if (id === 'videoke') ui.openModal('🎤 KANTO RHYTHM VIDEOKE — Pili ng Kanta!', (b) => {
        b.innerHTML = `<p style="margin-top:0;">Hulog ₱5 barya para kumanta at makakuha ng Crowd Tips (up to ₱140) at +26 Saya!</p><div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🎵 "Ang Huling El Bimbo" (Classic OPM)</div><div class="item-desc">4-Lane Rhythm Videoke · ₱5 coin</div></div><button class="px-btn primary" id="vk-1" ${g.money < 5 ? 'disabled' : ''}>SING ₱5</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎵 "My Way" (Barangay Legend Mode)</div><div class="item-desc">4-Lane Rhythm Videoke · ₱5 coin</div></div><button class="px-btn green" id="vk-2" ${g.money < 5 ? 'disabled' : ''}>SING ₱5</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎵 "Tadhana" (Sunset Chill Mix)</div><div class="item-desc">4-Lane Rhythm Videoke · ₱5 coin</div></div><button class="px-btn blue" id="vk-3" ${g.money < 5 ? 'disabled' : ''}>SING ₱5</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎧 Tambay &amp; Makinig lang (FREE)</div><div class="item-desc">+8 Saya · 15 mins</div></div><button class="px-btn" id="vk-4">CHILL</button></div></div>`;
        [['#vk-1', 'Ang Huling El Bimbo'], ['#vk-2', 'My Way'], ['#vk-3', 'Tadhana']].forEach(([sel, title]) =>
          b.querySelector(sel).addEventListener('click', () => { ui.closeModal(); mg.startRhythmVideoke(title); })
        );
        b.querySelector('#vk-4').addEventListener('click', () => { g.mood = clamp(g.mood + 8, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast('🎧 Chilled to OPM hits! +8 Saya!', 'gold'); ui.closeModal(); ui.advanceTime(15); saveGame(); });
      });
      else if (id === 'junkshop') ui.openModal('🚙 Mang Tony Motors, Bikes & Junkshop', (b) => {
        const v = g.kalakal * 20;
        b.innerHTML = `<div class="item-list">
          <div class="item-row" style="border-color:#ffd166;"><div class="item-info"><div class="item-name">🚙 OPEN VEHICLE SHOWROOM &amp; CUSTOM PAINT SHOP!</div><div class="item-desc">Buy &amp; customize BMX, E-Bike, Vintage Vespa Scooter &amp; Pinoy Owner-Type Jeep!</div></div><button class="px-btn primary" id="js-show">SHOWROOM →</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍾 Sell Kalakal (${g.kalakal} · ₱${v})</div></div><button class="px-btn green" id="sk" ${v <= 0 ? 'disabled' : ''}>SELL</button></div></div>`;
        b.querySelector('#js-show').addEventListener('click', () => openVehicleShowroomModal());
        b.querySelector('#sk').addEventListener('click', () => { g.money += v; g.kalakal = 0; ctx.AudioSys.sfxCoin(); ui.addToast(`🍾 Sold kalakal for ₱${v}!`, 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'panaderia') ui.openGenericShop("🥐 Aling Vicky's Panaderia", 'Mainit na tinapay!', ['pandesal', 'ensaymada', 'kopiko'], false, 'std', 'panaderia');
      else if (id === 'sarisari') ui.openGenericShop("🏪 Aling Nena's Sari-Sari", 'Bawal utang!', ['pandesal', 'kopiko', 'kwek', 'pancit', 'biogesic', 'tsinelas', 'payong', 'reviewer', 'powerbank', 'minifan'], false, 'std', 'sarisari');
      else if (id === 'ihaw') ui.openModal("🔥 Kuya Boy's Ihaw-Ihaw — Grill & Streetfood!", (b) => {
        b.innerHTML = `<p style="margin-top:0;">"Mainit pa ang uling, boss! Kain muna o grill shift?" · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🔥 Work Grill Master Shift (Earn ₱160–₱260)</div><div class="item-desc">Flip skewers on time! · -22 Lakas</div></div><button class="px-btn primary" id="ih-w" ${!g.creativeMode && g.energy < 22 ? 'disabled' : ''}>WORK</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍢 Buy Fresh Isaw &amp; Pork BBQ Skewers (₱30)</div><div class="item-desc">With spicy suka! · +26 Gutom, +15 Saya</div></div><button class="px-btn green" id="ih-b1" ${g.money < 30 ? 'disabled' : ''}>₱30</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🟠 Buy Kwek-Kwek (Orange Quail Eggs · ₱25)</div><div class="item-desc">Crispy street classic! · +22 Gutom, +12 Saya</div></div><button class="px-btn green" id="ih-b2" ${g.money < 25 ? 'disabled' : ''}>₱25</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍡 Buy Fishball &amp; Kikiam Cup (₱20)</div><div class="item-desc">Sweet-spicy manong sauce · +16 Gutom, +10 Saya</div></div><button class="px-btn blue" id="ih-b3" ${g.money < 20 ? 'disabled' : ''}>₱20</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🎁 Give Gift to Kuya Boy (${g.hearts.kuyaboy || 0}/5 ❤️)</div></div><button class="px-btn purple" id="ih-gift">GIFT ❤️</button></div>
          <div class="item-row" style="border-color:#fb923c;"><div class="item-info"><div class="item-name">🔥 Barrio Barkada Grill Feast Hangout!</div><div class="item-desc">Requires 3+ Hearts (₱140) · Maxes to 5 Hearts + 100% Saya!</div></div><button class="px-btn primary" id="ih-date">HANGOUT 🔥</button></div></div>`;
        mountShopVignette(b, 'ihaw');
        b.querySelector('#ih-w').addEventListener('click', () => { ui.closeModal(); mg.startIhawMinigame(); });
        b.querySelector('#ih-b1').addEventListener('click', () => { g.money -= 30; g.hunger = clamp(g.hunger + 26, 0, 100); g.mood = clamp(g.mood + 15, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🍢 Sarap ng Isaw & BBQ! +26 Gutom, +15 Saya!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ih-b2').addEventListener('click', () => { g.money -= 25; g.hunger = clamp(g.hunger + 22, 0, 100); g.mood = clamp(g.mood + 12, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🟠 Crispy Kwek-Kwek! +22 Gutom, +12 Saya!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ih-b3').addEventListener('click', () => { g.money -= 20; g.hunger = clamp(g.hunger + 16, 0, 100); g.mood = clamp(g.mood + 10, 0, 100); ctx.AudioSys.sfxBuy(); ui.addToast('🍡 Fishball & Kikiam! +16 Gutom, +10 Saya!', 'gold'); saveGame(); ui.closeModal(); });
        b.querySelector('#ih-gift').addEventListener('click', () => ui.openGiftModal('kuyaboy', 'Kuya Boy'));
        b.querySelector('#ih-date').addEventListener('click', () => openLigawanDateModal('kuyaboy'));
      });
      else if (id === 'karinderya') ui.openModal('🍛 Aling Bebang Karinderya', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🍽️ Turo-Turo Rush Shift</div><div class="item-desc">Serve hot dishes fast! · -28 Lakas</div></div><button class="px-btn primary" id="kw" ${!g.creativeMode && g.energy < 25 ? 'disabled' : ''}>WORK</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🍛 Buy Hot Meals (Turo-Turo Counter)</div><div class="item-desc">Adobo, Sinigang, Special Lugaw</div></div><button class="px-btn green" id="km">MENU</button></div></div>`;
        mountShopVignette(b, 'karinderya');
        b.querySelector('#kw').addEventListener('click', () => mg.startKarinderyaMinigame());
        b.querySelector('#km').addEventListener('click', () => ui.openGenericShop('🍛 Aling Bebang Karinderya', 'Unli Rice!', ['lugaw', 'adobo', 'sinigang'], true, 'std', 'karinderya'));
      });
      else if (id === 'barber') ui.openModal("💈 Kuya Jun's Barbershop — Fresh Gupit!", (b) => {
        b.innerHTML = `<p style="margin-top:0;">"Ano'ng gupit natin ngayon, boss Jun-Jun?" · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p><div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">✂️ Classic Barbers Cut (₱50)</div><div class="item-desc">Clean student look · +25 Saya</div></div><button class="px-btn primary" id="bb-1" ${g.money < 50 ? 'disabled' : ''}>₱50</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">💈 Clean Taper Fade + Massage (₱80)</div><div class="item-desc">Pogi points! · +42 Saya · +1 Karma</div></div><button class="px-btn green" id="bb-2" ${g.money < 80 ? 'disabled' : ''}>₱80</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🪒 Quick Trim &amp; Kwento (₱35)</div><div class="item-desc">Budget refresh · +16 Saya</div></div><button class="px-btn blue" id="bb-3" ${g.money < 35 ? 'disabled' : ''}>₱35</button></div></div>`;
        mountShopVignette(b, 'barber');
        b.querySelector('#bb-1').addEventListener('click', () => { g.money -= 50; g.mood = clamp(g.mood + 25, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast('💈 Fresh Barbers Cut! +25 Saya!', 'gold'); ui.closeModal(); ui.advanceTime(25); saveGame(); });
        b.querySelector('#bb-2').addEventListener('click', () => { g.money -= 80; g.mood = clamp(g.mood + 42, 0, 100); g.karma += 1; ctx.AudioSys.sfxGood(); ui.addToast('💈 Clean Taper Fade! +42 Saya, +1 Karma!', 'gold'); ui.closeModal(); ui.advanceTime(35); saveGame(); });
        b.querySelector('#bb-3').addEventListener('click', () => { g.money -= 35; g.mood = clamp(g.mood + 16, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast('🪒 Quick Trim! +16 Saya!', 'gold'); ui.closeModal(); ui.advanceTime(20); saveGame(); });
      });
      else if (id === 'comshop') ui.openModal('💻 Tropa Piso-Net', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">⌨️ Encoding Gig</div><div class="item-desc">Earn ₱180–₱350+ · -26 Lakas</div></div><button class="px-btn primary" id="ce" ${!g.creativeMode && g.energy < 24 ? 'disabled' : ''}>ENCODE</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">🌐 Online Research (₱25)</div><div class="item-desc">+${studyGainBonus(22)}% Aral · 90 mins</div></div><button class="px-btn green" id="cr" ${g.money < 25 ? 'disabled' : ''}>₱25</button></div></div>`;
        mountShopVignette(b, 'comshop');
        b.querySelector('#ce').addEventListener('click', () => mg.startEncodingMinigame());
        b.querySelector('#cr').addEventListener('click', () => { g.money -= 25; const gain = studyGainBonus(22); g.study = clamp(g.study + gain, 0, 100); ctx.AudioSys.sfxGood(); ui.addToast(`🌐 Online Research +${gain}% Aral!`, 'gold'); ui.closeModal(); ui.advanceTime(90); saveGame(); });
      });
      else if (id === 'ukay') ui.openModal("👕 Aling Lorna's Ukay-Ukay & 3D Accessories", (b) => {
        b.innerHTML = `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;" id="acc-bar"></div><div class="item-list" id="ul"></div>`;
        mountShopVignette(b, 'ukay');
        const aBar = b.querySelector('#acc-bar');
        [['shades', '🕶️ Shades'], ['buri', '👒 Buri Hat'], ['scarf', '🧣 Scarf'], ['sablay', '🎓 Sablay']].forEach(([ak, al]) => {
          const ab = document.createElement('button');
          ab.className = 'px-btn ' + (ctx.playerAccState[ak] ? 'primary' : '');
          ab.textContent = al + (ctx.playerAccState[ak] ? ' ✓' : '');
          ab.addEventListener('click', () => {
            ctx.playerAccState[ak] = !ctx.playerAccState[ak];
            ctx.world.syncPlayerAccessories();
            ctx.AudioSys.sfxClick();
            ab.className = 'px-btn ' + (ctx.playerAccState[ak] ? 'primary' : '');
            ab.textContent = al + (ctx.playerAccState[ak] ? ' ✓' : '');
            saveGame();
          });
          aBar.appendChild(ab);
        });
        Object.values(OUTFITS).forEach(o => {
          const own = !!g.ownedOutfits[o.id], eq = g.outfit === o.id;
          const r = document.createElement('div'); r.className = 'item-row';
          r.innerHTML = `<div class="item-info"><div class="item-name">👕 ${o.name}</div><div class="item-desc">${o.desc}</div></div>`;
          const bt = document.createElement('button');
          bt.className = 'px-btn ' + (eq ? '' : (own ? 'primary' : 'green'));
          bt.textContent = eq ? 'SUOT' : (own ? 'ISUOT' : `₱${o.price}`);
          bt.disabled = eq || (!own && g.money < o.price);
          bt.addEventListener('click', () => {
            if (!own) { g.money -= o.price; g.ownedOutfits[o.id] = true; }
            g.outfit = o.id; ctx.world.applyPlayerOutfit(); ctx.AudioSys.sfxBuy();
            saveGame(); ui.closeModal();
          });
          r.appendChild(bt); b.querySelector('#ul').appendChild(r);
        });
      });
      else if (id === 'clinic') ui.openModal('🏥 Barangay Health Center & Medical Mission', (b) => {
        const canMed = !g.medMission && (g.creativeMode || g.flags.clinicVolDay !== g.day);
        const estPay = workPayBonus(210, false, true);
        b.innerHTML = `<p style="margin-top:0;">Nurse Joy: "Salamat sa tulong, Jun-Jun! Puntahan natin ang 4 na kapitbahay sa Barangay para sa BP check at bitamina!" · Missions Done: <strong style="color:#38d9a9;">${g.medMissionsCompleted || 0}</strong></p>
        <div class="item-list">
          <div class="item-row" style="border-color:#38d9a9;"><div class="item-info"><div class="item-name">🩺 Physical 3D Barangay Medical Mission Patrol (1×/day · +₱${estPay})</div><div class="item-desc">Physically visit 4 waving neighbors with glowing Red Cross beacons across town! +4 Karma · +40 XP · -14 Lakas · +16 Saya · 40 mins</div></div><button class="px-btn primary" id="cv" ${!canMed || (!g.creativeMode && g.energy < 14) ? 'disabled' : ''}>${g.medMission ? 'ACTIVE' : (canMed ? 'START PATROL' : 'DONE ✓')}</button></div>
          <div class="item-row"><div class="item-info"><div class="item-name">💊 Barangay Botika (Pharmacy)</div><div class="item-desc">Buy Enervon-Style Vitamins &amp; Biogesic for Nanay Rosa</div></div><button class="px-btn green" id="cb">BOTIKA</button></div>
        </div>`;
        b.querySelector('#cv').addEventListener('click', () => { ui.closeModal(); ui.startMedMission(); });
        b.querySelector('#cb').addEventListener('click', () => ui.openGenericShop('🏥 Barangay Botika', 'Gamot at Bitamina!', ['vitamins', 'biogesic']));
      });
      else if (id === 'sanglaan') {
        const openSanglaan = () => ui.openModal('🏦 Maligaya Sanglaan & Savings', (b) => {
          b.innerHTML = `<p style="margin-top:0;">Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong> · Savings: <strong style="color:#38d9a9;">₱${g.bankSavings.toLocaleString()}</strong> · Utang: <strong style="color:#f87171;">₱${g.loanDebt.toLocaleString()}</strong></p>
          <div class="item-list">
            <div class="item-row"><div class="item-info"><div class="item-name">💰 Deposit ₱100 to Safe Savings</div></div><button class="px-btn green" id="sd" ${g.money < 100 ? 'disabled' : ''}>DEPOSIT</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">💵 Withdraw ₱100 from Savings</div></div><button class="px-btn blue" id="sw" ${g.bankSavings < 100 ? 'disabled' : ''}>WITHDRAW</button></div>
            <div class="item-row"><div class="item-info"><div class="item-name">💳 Emergency Loan (+₱300 · Repay ₱360)</div></div><button class="px-btn primary" id="sl" ${g.loanDebt > 0 ? 'disabled' : ''}>HIRAM</button></div>
            ${g.loanDebt > 0 ? `<div class="item-row"><div class="item-info"><div class="item-name">✅ Pay Loan (₱${g.loanDebt})</div></div><button class="px-btn green" id="sp" ${g.money <= 0 ? 'disabled' : ''}>BAYAD</button></div>` : ''}
          </div>`;
          mountShopVignette(b, 'sanglaan');
          b.querySelector('#sd').addEventListener('click', () => { g.money -= 100; g.bankSavings += 100; ctx.AudioSys.sfxCoin(); saveGame(); openSanglaan(); });
          b.querySelector('#sw').addEventListener('click', () => { g.bankSavings -= 100; g.money += 100; ctx.AudioSys.sfxCoin(); saveGame(); openSanglaan(); });
          b.querySelector('#sl').addEventListener('click', () => { g.money += 300; g.loanDebt = 360; ctx.AudioSys.sfxCoin(); ui.addToast('💳 Borrowed ₱300 (Repay ₱360)', 'gold'); saveGame(); openSanglaan(); });
          const sp = b.querySelector('#sp');
          if (sp) sp.addEventListener('click', () => { const a = Math.min(g.money, g.loanDebt); g.money -= a; g.loanDebt -= a; ctx.AudioSys.sfxGood(); ui.addToast(`✅ Paid ₱${a} toward loan!`, 'gold'); saveGame(); openSanglaan(); });
        });
        openSanglaan();
      }
    } else if (t === 'farm_gate') ui.enterInterior('farm', 0, 19.5, '🌾 Welcome to your Big Backyard Farm (Bukid ni Jun-Jun)!');
    else if (t === 'balut_cart') ui.openBalutCartShop();
    else if (t === 'bagsakan') ui.openBagsakanFestival();
    else if (t === 'creek_fish') mg.startFishingMinigame();
    else if (t === 'bug_catch') mg.startBugCatchMinigame(nt.zone || 'plaza');
    else if (t === 'bulletin') mg.openBulletinBoard();
    else if (t === 'hoop') mg.startBasketballLiga();
    else if (t === 'taho') {
      ui.openModal('🥛 Manong Taho — "TAHOOOOO!"', (b) => {
        b.innerHTML = `<p style="margin-top:0;">"Mainit-init pa, suki! May dagdag na arnibal at sago!" · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p>
        <div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🥛 Classic Warm Taho Cup (₱20)</div><div class="item-desc">+22 Gutom · +16 Lakas · +18 Saya</div></div><button class="px-btn green" id="th-buy" ${g.money < 20 ? 'disabled' : ''}>BUY ₱20</button></div>
        </div>`;
        b.querySelector('#th-buy').addEventListener('click', () => {
          g.money -= 20; g.hunger = clamp(g.hunger + 22, 0, 100); g.energy = clamp(g.energy + 16, 0, 100); g.mood = clamp(g.mood + 18, 0, 100);
          ctx.AudioSys.sfxTaho(); ui.addToast('🥛 Sarap ng mainit na Taho!', 'gold'); saveGame(); ui.closeModal();
        });
      });
    } else if (t === 'sorbetes_cart') {
      ctx.AudioSys.sfxSorbetesBell();
      ui.openModal('🍦 Manong Sorbetero — "DIRTY ICE CREAM!"', (b) => {
        b.innerHTML = `<p style="margin-top:0;">"Ting-ting-ting! Malamig na Cheese, Ube at Mango Sorbetes, suki!" · Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p>
        <div class="item-list">
          <div class="item-row">
            <div class="item-info"><div class="item-name">🍦 Triple-Scoop Cone (Cheese · Ube · Mango) · ₱15</div><div class="item-desc">+16 Gutom · +22 Saya · +8 Lakas · Instant cool-down!</div></div>
            <button class="px-btn green" id="sb-cone" ${g.money < 15 && !g.creativeMode ? 'disabled' : ''}>BUY ₱15</button>
          </div>
          <div class="item-row">
            <div class="item-info"><div class="item-name">🥖 Classic Ice Cream Sandwich sa Monay Bun · ₱25</div><div class="item-desc">+28 Gutom · +28 Saya · +14 Lakas · Childhood favorite!</div></div>
            <button class="px-btn primary" id="sb-bun" ${g.money < 25 && !g.creativeMode ? 'disabled' : ''}>BUY ₱25</button>
          </div>
        </div>`;
        b.querySelector('#sb-cone').addEventListener('click', () => {
          if (!g.creativeMode) g.money -= 15;
          g.hunger = clamp(g.hunger + 16, 0, 100); g.mood = clamp(g.mood + 22, 0, 100); g.energy = clamp(g.energy + 8, 0, 100);
          ctx.AudioSys.sfxSorbetesBell(); ui.addToast('🍦 Ang lamig ng Cheese-Ube-Mango Sorbetes!', 'gold'); saveGame(); ui.updateHUD(); ui.closeModal();
        });
        b.querySelector('#sb-bun').addEventListener('click', () => {
          if (!g.creativeMode) g.money -= 25;
          g.hunger = clamp(g.hunger + 28, 0, 100); g.mood = clamp(g.mood + 28, 0, 100); g.energy = clamp(g.energy + 14, 0, 100);
          ctx.AudioSys.sfxSorbetesBell(); ui.addToast('🥖 Classic Pinoy Sorbetes sa Monay! Solid sarap!', 'gold'); saveGame(); ui.updateHUD(); ui.closeModal();
        });
      });
    } else if (t === 'dawn_sweeper') {
      if (g.flags.sweepHelpDay === g.day) {
        ui.addToast('🧹 Already helped Barangay Metro Aide sweep today! Come back tomorrow dawn!', '');
      } else if (!g.creativeMode && g.energy < 10) {
        ui.addToast('⚡ Too tired to sweep! Rest or eat breakfast first.', 'warn');
      } else {
        g.flags.sweepHelpDay = g.day;
        const pay = workPayBonus(55);
        g.money += pay; g.karma += 3; g.energy = clamp(g.energy - 8, 0, 100); g.mood = clamp(g.mood + 8, 0, 100);
        gainXP(25);
        ctx.AudioSys.sfxSweep();
        ui.addPopup3D(g.player.x, 2.3, g.player.z, `🧹 +₱${pay} · +3 Karma!`, '#4ade80');
        ui.addToast(`🧹 Helped Metro Aide sweep at dawn! +₱${pay}, +3 Karma & +25 XP!`, 'gold');
        saveGame(); ui.updateHUD();
      }
    } else if (t === 'plaza_zumba') {
      if (g.flags.zumbaDay === g.day) {
        ui.addToast('💃 Already danced Sunset Zumba today! See the Titas again tomorrow at 4:30 PM!', '');
      } else {
        g.flags.zumbaDay = g.day;
        g.mood = clamp(g.mood + 20, 0, 100); g.energy = clamp(g.energy + 14, 0, 100);
        gainXP(20);
        ctx.AudioSys.sfxCheer();
        ui.addPopup3D(g.player.x, 2.4, g.player.z, '💃 +20 Saya · +14 Lakas!', '#f472b6');
        ui.addToast('💃 Danced Sunset Tita Zumba at Plaza Maligaya! +20 Saya, +14 Lakas & +20 XP!', 'gold');
        saveGame(); ui.updateHUD();
      }
    } else if (t === 'karaoke_crowd') {
      if (g.flags.karaokeJamDay === g.day) {
        ui.addToast('🎤 Already jammed with the Karaoke Barkada tonight! Try Kanto Rhythm Videoke for full matches!', '');
      } else {
        g.flags.karaokeJamDay = g.day;
        const tip = 40 + Math.floor(Math.random() * 36);
        g.money += tip; g.mood = clamp(g.mood + 24, 0, 100); g.karma += 1;
        gainXP(22);
        ctx.AudioSys.sfxCheer();
        ui.addPopup3D(g.player.x, 2.4, g.player.z, `🎤 +₱${tip} Tip Jar · +24 Saya!`, '#fde047');
        ui.addToast(`🎤 Belted an OPM classic with the Barkada! +₱${tip} tips & +24 Saya!`, 'gold');
        saveGame(); ui.updateHUD();
      }
    } else if (t === 'aspin') {
      ctx.AudioSys.sfxBark();
      if (!g.petAdopted) {
        ui.showDialogue('Bantay the Aspin', 'Friendly Street Dog', '🐕', "Arf! Arf! Gusto mo bang i-adopt si Bantay? Susundan ka niya sa Town at Backyard Farm at aamuyin ang mga barya para sa'yo!", [
          { label: 'Adopt Bantay! (₱20 dog food)', style: 'green', action: () => { if (g.money < 20 && !g.creativeMode) { ui.addToast('Kailangan ₱20!', 'warn'); return; } if (!g.creativeMode) g.money -= 20; g.petAdopted = true; g.karma += 2; if (ctx.world && ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes(); ctx.AudioSys.sfxGood(); ui.addToast('🐕 Adopted Bantay! He now follows you in Town & Backyard Farm!', 'gold'); saveGame(); } },
          { label: 'Pet lang muna (+6 Saya)', style: '', action: () => { g.mood = clamp(g.mood + 6, 0, 100); } }
        ]);
      } else {
        openPetTricksModal();
      }
    } else if (t === 'garden') {
      if (g.garden.ready) {
        g.garden.ready = false; g.inventory.raw_veg = (g.inventory.raw_veg || 0) + 2;
        ctx.AudioSys.sfxGood(); ui.addPopup3D(-72.5, 2.2, -21, '🥬 Harvested +2 Free Gulay!', '#38d9a9');
        ui.addToast('🌱 Harvested +2 Free Gulay from Bahay Gulayan! Regrows tomorrow!', 'gold'); saveGame();
      } else ui.addToast('🌱 Gulayan is growing! Come back tomorrow morning!', '');
    } else if (t === 'cbdspot') {
      const id = nt.obj.id;
      if (id === 'cbd_lrt') ui.openModal('🚆 LRT-2 Return to Maligaya Crossing', (b) => {
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">🚆 Board LRT-2 Home (₱25)</div><div class="item-desc">Return to Barangay Maligaya Station</div></div><button class="px-btn blue" id="cbd-home" ${g.money < 25 && !g.creativeMode ? 'disabled' : ''}>RIDE ₱25</button></div>`;
        b.querySelector('#cbd-home').addEventListener('click', () => { if (!g.creativeMode) g.money -= 25; ctx.AudioSys.sfxLRT(); ui.closeModal(); ui.exitInterior(); });
      });
      else if (id === 'cbd_branch') openFranchiseEmpireModal();
      else if (id === 'cbd_bpo') { if (!g.creativeMode && g.energy < 28) ui.addToast('Too tired for BPO shift!', 'warn'); else mg.startBPONightShift(); }
      else if (id === 'cbd_review') ui.openModal('📚 Recto Intensive Review Center', (b) => {
        const gain = studyGainBonus(32);
        b.innerHTML = `<div class="item-row"><div class="item-info"><div class="item-name">📖 Intensive Review Session (₱60)</div><div class="item-desc">+${gain}% Aral · +35 XP · -20 Lakas · 2 hrs</div></div><button class="px-btn green" id="cbd-rev" ${g.money < 60 || (!g.creativeMode && g.energy < 20) ? 'disabled' : ''}>ENROLL ₱60</button></div>`;
        b.querySelector('#cbd-rev').addEventListener('click', () => { g.money -= 60; g.energy = clamp(g.energy - 20, 0, 100); g.study = clamp(g.study + gain, 0, 100); gainXP(35); ctx.AudioSys.sfxGood(); ui.addToast(`📚 Recto Review Center! +${gain}% Aral!`, 'gold'); ui.closeModal(); ui.advanceTime(120); saveGame(); });
      });
      else if (id === 'cbd_cinema') ui.openModal('🎬 Makati Cineplex', (b) => {
        b.innerHTML = `<div class="item-list">
          <div class="item-row"><div class="item-info"><div class="item-name">🍿 Watch Indie Film with Ate Bea (₱120)</div><div class="item-desc">Full 100% Saya · +1 Ate Bea Heart · 90 mins</div></div><button class="px-btn primary" id="cbd-cin" ${g.money < 120 ? 'disabled' : ''}>TICKETS ₱120</button></div>
          <div class="item-row" style="border-color:#f06595;"><div class="item-info"><div class="item-name">💕 5-Heart Ligawan Movie Date with Ate Bea!</div><div class="item-desc">Special romance cutscene! (Req 3+ Hearts)</div></div><button class="px-btn purple" id="cbd-date">DATE 💕</button></div></div>`;
        b.querySelector('#cbd-cin').addEventListener('click', () => { g.money -= 120; g.mood = 100; addHeart('bea', 'Ate Bea'); ctx.AudioSys.sfxGood(); ui.addToast('🎬 Cinema Date with Ate Bea! Full 100 Saya & +Heart!', 'gold'); ui.closeModal(); ui.advanceTime(90); saveGame(); });
        b.querySelector('#cbd-date').addEventListener('click', () => openLigawanDateModal('bea'));
      });
      else if (id === 'cbd_condo') ui.openModal('🏙️ Makati Studio Condo', (b) => {
        b.innerHTML = g.condoOwned
          ? `<div class="item-row"><div class="item-info"><div class="item-name">🛏️ Sleep in Your Makati Condo</div><div class="item-desc">Wake up refreshed tomorrow morning!</div></div><button class="px-btn green" id="cbd-slp">SLEEP</button></div>`
          : `<div class="item-row"><div class="item-info"><div class="item-name">🔑 Rent Makati Studio Condo (₱1,800)</div><div class="item-desc">Unlocks sleeping right in Makati CBD!</div></div><button class="px-btn primary" id="cbd-rent" ${g.money < 1800 ? 'disabled' : ''}>RENT ₱1,800</button></div>`;
        const slp = b.querySelector('#cbd-slp'); if (slp) slp.addEventListener('click', () => { ui.closeModal(); ui.sleepToNextDay(false); });
        const rnt = b.querySelector('#cbd-rent'); if (rnt) rnt.addEventListener('click', () => { g.money -= 1800; g.condoOwned = true; ctx.AudioSys.sfxGood(); ui.addToast('🏙️ Rented Makati Studio Condo! You can now sleep in CBD!', 'gold'); saveGame(); ui.closeModal(); });
      });
      else if (id === 'cbd_kyle') {
        const dueledToday = !g.creativeMode && g.flags.kyleDuelDay === g.day;
        ui.showDialogue('Conyo Kyle', 'Campus Rival · Makati CBD', '🕶️', "Bro, you think a Barangay Iskolar can beat me in Philippine Trivia? Put up ₱100 for a real 3-Question Quiz Duel — winner takes ₱300 (once per day)!", [
          { label: dueledToday ? '⏳ Already dueled today (Rematch tomorrow!)' : '⚔️ Start 3-Question Quiz Duel! (₱100 Bet → Win ₱300)', style: 'primary', action: () => mg.startKyleQuizDuel() },
          { label: '🎁 Give Gift to Kyle', style: 'green', action: () => ui.openGiftModal('kuyaboy', 'Conyo Kyle') },
          { label: 'Not now, Kyle', style: '' }
        ]);
      }
    } else if (t === 'baguiospot') {
      handleGrandBaguioSpot(nt.obj.id);
    } else if (t === 'marites') {
      ui.showDialogue('Aling Marites', 'Chismis & Tips', '🗣️', 'Nakita mo na ba ang 3× Grand Baguio City, mga kumikislap na Star Cracks na pwedeng hukayin ng Pala, at ang Barangay Captain Election sa Barangay Hall?!', [{ label: 'Salamat Tita! 😄', style: 'primary' }]);
    } else if (t === 'tanod') {
      ui.showDialogue('Kuya Ben (Tanod)', 'Plaza Security', '👮🏽', 'Bukas ang Fiesta 3-Point Liga sa Court, Nature & Heritage Museum sa South, at pwede kang mag-drive ng Vespa o Owner-Type Jeep sa Town at Baguio!', [{ label: 'Copy po! 🫡', style: 'primary' }]);
    }
  };
}
