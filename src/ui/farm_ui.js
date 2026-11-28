// =========================================================================
// BACKYARD FARMING, 10 NEW SHOPS, NATURE MUSEUM, ALMANAC, GIFTING & BAGSAKAN
// =========================================================================

import {
  CROPS, FRUIT_TREES, LIVESTOCK_TYPES, ARTISAN_RECIPES, YARD_DECOR_ITEMS,
  FISH_SPECIES, BUG_SPECIES, HERITAGE_ARTIFACTS, ITEMS
} from '../data.js';
import {
  ctx, clamp, priceWithMods, unlockAch, gainXP, addHeart,
  recordAlmanac, countMuseumDonations, saveGame
} from '../state.js';
import { mountShopVignette } from './vignettes.js';
import { openHomeDecorModal, openLigawanDateModal, openMuseumHeritageModal } from './endgame_ui.js';

export function attachFarmAndShopsUI(ui) {
  const syncFarm = () => {
    if (ctx.world && ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
    ui.updateHUD();
    saveGame();
  };

  // =======================================================================
  // 1. BACKYARD FARM — CROP FIELD (36 PLOTS)
  // =======================================================================
  ui.openFarmPlotsModal = () => {
    const g = ctx.game;
    const f = g.farm;
    const maxPlots = f.upgrades.expandedPlots ? 36 : 18;
    const ownedSeeds = Object.keys(CROPS).filter(cid => (g.inventory['seed_' + cid] || 0) > 0);
    const ripeCount = f.plots.slice(0, maxPlots).filter(p => p.crop && CROPS[p.crop] && p.age >= CROPS[p.crop].growDays).length;
    const dryCount = f.plots.slice(0, maxPlots).filter(p => p.crop && !p.watered).length;

    ui.openModal(`🌾 BAHAY KUBO CROP BEDS (${maxPlots}/36 Plots · Regadera Lv.${f.upgrades.waterCanLv})`, (body) => {
      body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;align-items:center;">
          <button class="px-btn green" id="fp-harv-all" ${ripeCount ? '' : 'disabled'}>🧺 HARVEST ALL RIPE (${ripeCount})</button>
          <button class="px-btn blue" id="fp-wat-all" ${dryCount ? '' : 'disabled'}>💧 WATER ALL DRY (${dryCount})</button>
          <select id="fp-seed-sel" style="background:#0f172a;color:#fde047;border:2px solid #ffd166;border-radius:5px;padding:4px 6px;font-family:'VT323',monospace;font-size:17px;">
            ${ownedSeeds.length ? ownedSeeds.map(cid => `<option value="${cid}">${CROPS[cid].icon} ${CROPS[cid].name} Seeds (×${g.inventory['seed_' + cid]})</option>`).join('') : '<option value="">No Seeds — Visit Aling Rosa Nursery!</option>'}
          </select>
          <button class="px-btn primary" id="fp-plant-all" ${ownedSeeds.length ? '' : 'disabled'}>🌱 PLANT EMPTY</button>
        </div>
        <div style="font-size:15px;color:#93c5fd;margin-bottom:8px;">
          Fertilizer: <strong>${g.inventory.fertilizer || 0}</strong> ·
          ${f.upgrades.sprinklers ? '💦 Auto-Sprinklers ON!' : 'Tip: Buy Sprinklers & Greenhouse at Kuya Danny Hardware!'}
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;" id="fp-grid"></div>`;

      const harvestPlot = (pl) => {
        const def = CROPS[pl.crop];
        if (!def) return 0;
        const qty = pl.star ? 2 : 1;
        const itemId = 'crop_' + def.id;
        g.inventory[itemId] = (g.inventory[itemId] || 0) + qty;
        recordAlmanac('crops', def.id);
        unlockAch('magsasaka');
        pl.crop = null; pl.age = 0; pl.fertilized = false; pl.star = false;
        return qty;
      };

      body.querySelector('#fp-harv-all').addEventListener('click', () => {
        let tot = 0;
        for (let i = 0; i < maxPlots; i++) {
          const pl = f.plots[i];
          if (pl.crop && CROPS[pl.crop] && pl.age >= CROPS[pl.crop].growDays) tot += harvestPlot(pl);
        }
        if (tot > 0) {
          gainXP(tot * 10); g.mood = clamp(g.mood + 10, 0, 100);
          ctx.AudioSys.sfxGood();
          ui.addToast(`🌾 Harvested ${tot} fresh backyard crops into your Bag!`, 'gold');
          syncFarm(); ui.openFarmPlotsModal();
        }
      });

      body.querySelector('#fp-wat-all').addEventListener('click', () => {
        let cnt = 0;
        const limit = f.upgrades.waterCanLv >= 3 ? 36 : (f.upgrades.waterCanLv === 2 ? 18 : 10);
        for (let i = 0; i < maxPlots && cnt < limit; i++) {
          if (f.plots[i].crop && !f.plots[i].watered) { f.plots[i].watered = true; cnt++; }
        }
        if (cnt > 0) {
          g.energy = clamp(g.energy - Math.max(2, Math.ceil(cnt / (f.upgrades.waterCanLv * 2))), 0, 100);
          ctx.AudioSys.sfxClick();
          ui.addToast(`💧 Watered ${cnt} crop beds! Soil turned dark & rich!`, 'gold');
          syncFarm(); ui.openFarmPlotsModal();
        }
      });

      body.querySelector('#fp-plant-all').addEventListener('click', () => {
        const cid = body.querySelector('#fp-seed-sel').value;
        if (!cid || !(g.inventory['seed_' + cid] > 0)) return;
        let planted = 0;
        for (let i = 0; i < maxPlots && g.inventory['seed_' + cid] > 0; i++) {
          if (!f.plots[i].crop) {
            f.plots[i].crop = cid; f.plots[i].age = 0; f.plots[i].fertilized = false; f.plots[i].star = false;
            if (f.upgrades.sprinklers || g.weather === 'rain' || g.weather === 'typhoon') f.plots[i].watered = true;
            g.inventory['seed_' + cid]--;
            planted++;
          }
        }
        if (planted > 0) {
          ctx.AudioSys.sfxGood(); gainXP(planted * 4);
          ui.addToast(`🌱 Planted ${planted} ${CROPS[cid].name} seeds!`, 'gold');
          syncFarm(); ui.openFarmPlotsModal();
        } else {
          ui.addToast('All unlocked plots already have crops planted!', 'warn');
        }
      });

      const grid = body.querySelector('#fp-grid');
      for (let i = 0; i < maxPlots; i++) {
        const pl = f.plots[i];
        const def = pl.crop ? CROPS[pl.crop] : null;
        const ripe = def && pl.age >= def.growDays;
        const card = document.createElement('div');
        card.style.cssText = `background:${ripe ? 'rgba(22,163,74,0.28)' : 'rgba(255,255,255,0.05)'};border:1px solid ${ripe ? '#4ade80' : '#334155'};border-radius:6px;padding:6px;font-size:15px;`;
        card.innerHTML = `<div style="font-weight:bold;color:#ffd166;">#${i + 1} ${def ? def.icon + ' ' + def.name : '🟫 Empty'}</div>
          <div style="font-size:13.5px;color:#cbd5e1;">${def ? (ripe ? (pl.star ? '⭐ GOLD RIPE!' : '✨ RIPE!') : `Day ${Math.floor(pl.age)}/${def.growDays} · ${pl.watered ? '💧Wet' : '🏜️Dry'}${pl.fertilized ? ' 🌱' : ''}`) : 'Ready to plant'}</div>`;
        const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:4px;margin-top:4px;flex-wrap:wrap;';
        if (ripe) {
          const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'HARVEST';
          b.addEventListener('click', () => { harvestPlot(pl); gainXP(12); ctx.AudioSys.sfxGood(); syncFarm(); ui.openFarmPlotsModal(); });
          row.appendChild(b);
        } else if (def) {
          if (!pl.watered) {
            const wB = document.createElement('button'); wB.className = 'px-btn blue'; wB.textContent = '💧';
            wB.addEventListener('click', () => { pl.watered = true; ctx.AudioSys.sfxClick(); syncFarm(); ui.openFarmPlotsModal(); });
            row.appendChild(wB);
          }
          if (!pl.fertilized && (g.inventory.fertilizer || 0) > 0) {
            const fB = document.createElement('button'); fB.className = 'px-btn purple'; fB.textContent = '🌱 FERT';
            fB.addEventListener('click', () => { g.inventory.fertilizer--; pl.fertilized = true; ctx.AudioSys.sfxGood(); syncFarm(); ui.openFarmPlotsModal(); });
            row.appendChild(fB);
          }
        } else if (ownedSeeds.length) {
          const pB = document.createElement('button'); pB.className = 'px-btn primary'; pB.textContent = 'PLANT';
          pB.addEventListener('click', () => {
            const cid = body.querySelector('#fp-seed-sel').value;
            if (!cid || !(g.inventory['seed_' + cid] > 0)) return;
            pl.crop = cid; pl.age = 0; pl.watered = !!(f.upgrades.sprinklers || g.weather === 'rain');
            g.inventory['seed_' + cid]--; ctx.AudioSys.sfxClick(); syncFarm(); ui.openFarmPlotsModal();
          });
          row.appendChild(pB);
        }
        card.appendChild(row);
        grid.appendChild(card);
      }
    });
  };

  // =======================================================================
  // 2. BACKYARD FRUIT ORCHARD (5 PERMANENT TREES)
  // =======================================================================
  ui.openFarmOrchardModal = () => {
    const g = ctx.game;
    const f = g.farm;
    ui.openModal('🥭 BACKYARD FRUIT ORCHARD (5 Permanent Tree Slots)', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Permanent tropical fruit trees bear fresh harvests every 2 days! Shake ripe trees or plant new saplings right here.</p><div class="item-list" id="or-l"></div>`;
      const list = body.querySelector('#or-l');
      f.trees.forEach((tr, idx) => {
        const def = tr.type ? FRUIT_TREES[tr.type] : null;
        const r = document.createElement('div'); r.className = 'item-row';
        if (def) {
          const mature = tr.age >= def.growDays;
          r.innerHTML = `<div class="item-info"><div class="item-name">Slot #${idx + 1}: ${def.icon} ${def.name}</div>
            <div class="item-desc">${mature ? (tr.hasFruit ? '✨ Loaded with ripe fruit! Ready to shake & harvest!' : '🌿 Regrowing fresh fruit...') : `🌱 Sapling growing (${tr.age}/${def.growDays} days)`}</div></div>`;
          const b = document.createElement('button');
          b.className = 'px-btn ' + (tr.hasFruit ? 'green' : '');
          b.textContent = tr.hasFruit ? 'HARVEST ×2' : 'GROWING';
          b.disabled = !tr.hasFruit;
          b.addEventListener('click', () => {
            tr.hasFruit = false;
            const itemId = 'tree_' + def.id;
            g.inventory[itemId] = (g.inventory[itemId] || 0) + 2;
            recordAlmanac('trees', def.id); unlockAch('magsasaka'); gainXP(18);
            ctx.AudioSys.sfxGood();
            ui.addToast(`${def.icon} Harvested 2× Fresh ${def.name.replace(' Tree', '').replace(' Palm', '')}!`, 'gold');
            syncFarm(); ui.openFarmOrchardModal();
          });
          r.appendChild(b);
        } else {
          r.innerHTML = `<div class="item-info"><div class="item-name">Slot #${idx + 1}: ⭕ Empty Stone Orchard Ring</div>
            <div class="item-desc">Plant a permanent Calamansi, Mangga, Saging, Papaya, or Buko sapling!</div></div>`;
          const sel = document.createElement('select');
          sel.style.cssText = 'background:#0f172a;color:#fde047;border:1px solid #ffd166;border-radius:4px;font-family:VT323,monospace;font-size:16px;padding:3px;';
          Object.values(FRUIT_TREES).forEach(ft => {
            const opt = document.createElement('option');
            opt.value = ft.id; opt.textContent = `${ft.icon} ${ft.name} (₱${ft.price})`;
            sel.appendChild(opt);
          });
          const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = 'PLANT';
          b.addEventListener('click', () => {
            const ft = FRUIT_TREES[sel.value];
            if (g.money < ft.price) { ui.addToast(`Kailangan ₱${ft.price} para sa ${ft.name}!`, 'warn'); return; }
            g.money -= ft.price;
            tr.type = ft.id; tr.age = 0; tr.hasFruit = false;
            recordAlmanac('trees', ft.id); ctx.AudioSys.sfxGood();
            ui.addToast(`🌱 Planted ${ft.icon} ${ft.name} in your backyard orchard!`, 'gold');
            syncFarm(); ui.openFarmOrchardModal();
          });
          r.appendChild(sel); r.appendChild(b);
        }
        list.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 3. COZY LIVESTOCK CARE (CHICKENS, PIGLETS, DUCKS, GOATS & CARABAO)
  // =======================================================================
  ui.openLivestockModal = (zoneFilter = 'all') => {
    const g = ctx.game;
    const f = g.farm;
    const mapZone = { coop: ['manok'], pigpen: ['baboy'], pond: ['itik'], pasture: ['kambing', 'kalabaw'], all: ['manok', 'baboy', 'itik', 'kambing', 'kalabaw'] };
    const allowed = mapZone[zoneFilter] || mapZone.all;
    const reqKey = zoneFilter !== 'all' ? zoneFilter : null;

    if (reqKey && !f.upgrades[reqKey]) {
      ui.openModal('🔨 STRUCTURE NOT BUILT YET!', (body) => {
        body.innerHTML = `<p style="margin-top:0;">Visit <strong>Kuya Danny's Hardware</strong> (Deep South Agri-Market Strip) to build your <strong>${reqKey.toUpperCase()}</strong> first, then adopt animals at <strong>Mang Ernesto's Agrivet</strong>!</p>
          <button class="px-btn primary" id="go-hw">🔨 OPEN HARDWARE BLUEPRINTS</button>`;
        body.querySelector('#go-hw').addEventListener('click', () => { ui.closeModal(); ui.openHardwareShop(); });
      });
      return;
    }

    const listAnimals = f.animals.filter(a => allowed.includes(a.type));
    ui.openModal(`🐾 BACKYARD LIVESTOCK CARE (${zoneFilter.toUpperCase()})`, (body) => {
      body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <button class="px-btn green" id="an-col-all">🥚 COLLECT ALL PRODUCE</button>
          <button class="px-btn blue" id="an-feed-all">🌾 FEED ALL (Patuka: ${g.inventory.chicken_feed || 0} · Darakan: ${g.inventory.hog_feed || 0})</button>
          <button class="px-btn purple" id="an-pet-all">❤️ PET / BATHE ALL</button>
        </div>
        <div class="item-list" id="an-list"></div>
        ${listAnimals.length === 0 ? '<p style="color:#93c5fd;">No animals here yet! Visit <strong>Mang Ernesto\'s Agrivet</strong> in Deep South Looban to buy Sisiw, Biik, Ducklings, Goats &amp; Mini Carabao!</p>' : ''}`;

      const collectOne = (an) => {
        const def = LIVESTOCK_TYPES[an.type];
        if (!an.ready || !def) return false;
        an.ready = false;
        const qty = (an.hearts || 0) >= 4 ? 2 : 1;
        g.inventory[def.produceId] = (g.inventory[def.produceId] || 0) + qty;
        unlockAch('poultry_king');
        return qty;
      };

      body.querySelector('#an-col-all').addEventListener('click', () => {
        let tot = 0;
        listAnimals.forEach(an => { const q = collectOne(an); if (q) tot += q; });
        if (tot > 0) {
          gainXP(tot * 10); ctx.AudioSys.sfxGood();
          ui.addToast(`🥚 Collected ${tot} fresh farm animal products!`, 'gold');
          syncFarm(); ui.openLivestockModal(zoneFilter);
        } else ui.addToast('No produce ready yet — feed your animals and sleep to tomorrow!', 'warn');
      });

      body.querySelector('#an-feed-all').addEventListener('click', () => {
        let fedCnt = 0;
        listAnimals.forEach(an => {
          if (an.fed) return;
          const fk = (an.type === 'manok' || an.type === 'itik') ? 'chicken_feed' : 'hog_feed';
          if ((g.inventory[fk] || 0) > 0 || g.creativeMode) {
            if (!g.creativeMode) g.inventory[fk]--;
            an.fed = true; fedCnt++;
          }
        });
        if (fedCnt > 0) {
          ctx.AudioSys.sfxGood(); unlockAch('poultry_king');
          ui.addToast(`🌾 Fed ${fedCnt} happy animals!`, 'gold');
          syncFarm(); ui.openLivestockModal(zoneFilter);
        } else ui.addToast('Out of feed! Buy Patuka / Darakan at Mang Ernesto Agrivet!', 'warn');
      });

      body.querySelector('#an-pet-all').addEventListener('click', () => {
        let pCnt = 0;
        listAnimals.forEach(an => {
          if (!an.petted) { an.petted = true; an.hearts = Math.min(5, (an.hearts || 0) + 1); pCnt++; }
        });
        if (pCnt > 0) {
          g.mood = clamp(g.mood + pCnt * 4, 0, 100); ctx.AudioSys.sfxGood();
          ui.addToast(`💖 Petted & bathed ${pCnt} animals! Hearts increased!`, 'gold');
          syncFarm(); ui.openLivestockModal(zoneFilter);
        } else ui.addToast('All animals here were already petted today!', '');
      });

      const ul = body.querySelector('#an-list');
      listAnimals.forEach(an => {
        const def = LIVESTOCK_TYPES[an.type];
        const adult = an.age >= def.adultDays;
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info">
          <div class="item-name">${def.icon} ${an.name} (${adult ? 'Adult' : 'Baby · Day ' + an.age + '/' + def.adultDays}) · ${'❤️'.repeat(Math.max(1, an.hearts || 1))}</div>
          <div class="item-desc">${an.fed ? '✅ Fed' : '🍽️ Hungry'} · ${an.petted ? '💖 Happy' : '🖐️ Needs Pet/Bath'} · ${an.ready ? `✨ ${def.produceIcon} ${def.produceName} READY!` : 'Growing / Resting'}</div>
        </div>`;
        if (an.ready) {
          const cb = document.createElement('button'); cb.className = 'px-btn green'; cb.textContent = 'COLLECT';
          cb.addEventListener('click', () => { collectOne(an); gainXP(12); ctx.AudioSys.sfxGood(); syncFarm(); ui.openLivestockModal(zoneFilter); });
          r.appendChild(cb);
        }
        if (an.type === 'baboy' && adult) {
          const prize = def.hogSellValue + (an.hearts || 0) * 60;
          const sb = document.createElement('button'); sb.className = 'px-btn primary'; sb.textContent = `SELL HOG ₱${prize}`;
          sb.addEventListener('click', () => {
            f.animals = f.animals.filter(x => x.id !== an.id);
            g.money += prize; gainXP(45); ctx.AudioSys.sfxGood();
            ui.addToast(`🐷 Sold Prize Barangay Hog "${an.name}" for ₱${prize.toLocaleString()}!`, 'gold');
            syncFarm(); ui.openLivestockModal(zoneFilter);
          });
          r.appendChild(sb);
        }
        ul.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 4. ARTISAN CRAFTING SHED ("GAWAAN")
  // =======================================================================
  ui.openArtisanModal = () => {
    const g = ctx.game;
    ui.openModal('🫙 ARTISAN GAWAAN — Craft High-Value Pinoy Farm Goods!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Turn raw backyard produce into luxury Filipino artisan goods worth <strong>2×–3× more Pesos</strong>!</p><div class="item-list" id="art-l"></div>`;
      const list = body.querySelector('#art-l');
      ARTISAN_RECIPES.forEach(ar => {
        const can = Object.entries(ar.req).every(([k, v]) => (g.inventory[k] || 0) >= v);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${ar.name}</div><div class="item-desc">${ar.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'CRAFT'; b.disabled = !can;
        b.addEventListener('click', () => {
          Object.entries(ar.req).forEach(([k, v]) => { g.inventory[k] -= v; });
          const q = ar.qty || 1;
          g.inventory[ar.outId] = (g.inventory[ar.outId] || 0) + q;
          gainXP(22); ctx.AudioSys.sfxGood();
          ui.addToast(`✨ Crafted ${ar.name}!`, 'gold');
          saveGame(); ui.openArtisanModal();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 5. PALENGKE SHIPPING CRATE & YARD DECOR MANAGER
  // =======================================================================
  ui.openShippingAndDecorModal = () => {
    const g = ctx.game;
    const f = g.farm;
    const hasCarabao = f.animals.some(a => a.type === 'kalabaw');
    const shippableTypes = ['produce', 'fish', 'bug', 'artifact'];
    const artisanIds = ['salted_egg', 'atchara_jar', 'calamansi_bottle', 'bananacue_pack', 'ube_halaya', 'kesong_puti', 'aged_bagoong', 'sukang_iloko'];
    const shippable = Object.entries(g.inventory).filter(([id, qty]) => qty > 0 && ITEMS[id] && (shippableTypes.includes(ITEMS[id].type) || artisanIds.includes(id)));
    const queuedVal = (f.shippingBin || []).reduce((s, e) => s + Math.round(e.unitPrice * e.qty * (hasCarabao ? 1.25 : 1)), 0);

    ui.openModal('📦 PALENGKE SHIPPING CRATE & 🌺 YARD DECOR', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Drop farm produce, fish, bugs &amp; artisan goods here for <strong>automatic morning payout</strong>! ${hasCarabao ? '<strong style="color:#4ade80;">🐃 Mini Kalabaw +25% Bonus ACTIVE!</strong>' : ''}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;background:rgba(255,209,102,0.1);padding:8px;border-radius:6px;">
          <span>Queued for Tomorrow: <strong style="color:#ffd166;">₱${queuedVal.toLocaleString()}</strong></span>
          <button class="px-btn green" id="sh-all" ${shippable.length ? '' : 'disabled'}>📦 SHIP ALL PRODUCE</button>
        </div>
        <div class="item-list" id="sh-l"></div>
        <div style="margin:12px 0 6px;font-size:17px;color:#f472b6;font-weight:bold;">🌺 YOUR 3D YARD &amp; FARM DECORATIONS (Animal Crossing Toggle!)</div>
        <div class="item-list" id="yd-l"></div>`;

      body.querySelector('#sh-all').addEventListener('click', () => {
        shippable.forEach(([id, qty]) => {
          f.shippingBin.push({ itemId: id, qty, unitPrice: ITEMS[id].price });
          g.inventory[id] = 0;
        });
        ctx.AudioSys.sfxGood();
        ui.addToast('📦 Loaded all produce into the Palengke Shipping Crate! Payout arrives tomorrow morning!', 'gold');
        syncFarm(); ui.openShippingAndDecorModal();
      });

      const shL = body.querySelector('#sh-l');
      if (!shippable.length) shL.innerHTML = '<div style="color:#94a3b8;font-size:16px;">No produce in your bag right now. Harvest crops, collect eggs, or fish in Maligaya Creek!</div>';
      shippable.forEach(([id, qty]) => {
        const it = ITEMS[id];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} (×${qty})</div><div class="item-desc">₱${it.price} each${hasCarabao ? ' (+25% Kalabaw!)' : ''}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn blue'; b.textContent = `SHIP ALL`;
        b.addEventListener('click', () => {
          f.shippingBin.push({ itemId: id, qty, unitPrice: it.price });
          g.inventory[id] = 0; ctx.AudioSys.sfxCoin();
          syncFarm(); ui.openShippingAndDecorModal();
        });
        r.appendChild(b); shL.appendChild(r);
      });

      const ydL = body.querySelector('#yd-l');
      YARD_DECOR_ITEMS.forEach(yd => {
        const active = !!(f.yardDecor && f.yardDecor[yd.id]);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${yd.name}</div><div class="item-desc">${active ? '✅ Displayed in your Backyard Farm &amp; Bahay Yard!' : 'Buy at Muebles ni Mang Cesar (Deep South) to place in 3D!'}</div></div>`;
        if (active) {
          const b = document.createElement('button'); b.className = 'px-btn'; b.textContent = 'HIDE';
          b.addEventListener('click', () => { f.yardDecor[yd.id] = false; syncFarm(); ui.openShippingAndDecorModal(); });
          r.appendChild(b);
        }
        ydL.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 6. ALL 10 NEW COZY SHOPS & NATURE MUSEUM CURATOR!
  // =======================================================================
  ui.openAgrivetShop = () => {
    const g = ctx.game;
    const f = g.farm;
    ui.openModal("🐔 MANG ERNESTO'S AGRIVET & POULTRY SUPPLY", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Magandang araw! Adopt baby chicks (Sisiw), pink piglets (Biik), ducklings, goats &amp; Mini Carabao for your Backyard Farm!"</p><div class="item-list" id="ag-l"></div>`;
      mountShopVignette(body, 'agrivet');
      const list = body.querySelector('#ag-l');

      // Animal Feed packs first
      ['chicken_feed', 'hog_feed'].forEach(fid => {
        const it = ITEMS[fid];
        const p = priceWithMods(it.price, 'raw');
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} (Owned: ${g.inventory[fid] || 0})</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `₱${p} (+5)`; b.disabled = g.money < p;
        b.addEventListener('click', () => {
          g.money -= p; g.inventory[fid] = (g.inventory[fid] || 0) + 5;
          ctx.AudioSys.sfxBuy(); ui.addToast(`🌾 Bought +5 ${it.name}!`, 'gold');
          saveGame(); ui.openAgrivetShop();
        });
        r.appendChild(b); list.appendChild(r);
      });

      // Livestock adoption!
      const cuteNames = { manok: ['Putak', 'Tilaok', 'Chicka', 'Puti'], itik: ['Kwak', 'Bibe', 'Pato'], baboy: ['Biik', 'Tabachoy', 'Porky', 'Rosas'], kambing: ['Meee', 'Puti', 'Kiko'], kalabaw: ['Kaloy', 'Bantugan'] };
      Object.values(LIVESTOCK_TYPES).forEach(lv => {
        const unlocked = !!f.upgrades[lv.reqUpgrade];
        const ownedCnt = f.animals.filter(a => a.type === lv.id).length;
        const cap = lv.id === 'kalabaw' ? 2 : 6;
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${lv.icon} ${lv.name} (Owned: ${ownedCnt}/${cap})</div>
          <div class="item-desc">${unlocked ? lv.desc : `🔒 Requires ${lv.reqUpgrade.toUpperCase()} — build at Kuya Danny Hardware!`}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary';
        b.textContent = unlocked ? (ownedCnt >= cap ? 'FULL' : `ADOPT ₱${lv.price}`) : 'LOCKED';
        b.disabled = !unlocked || ownedCnt >= cap || g.money < lv.price;
        b.addEventListener('click', () => {
          g.money -= lv.price;
          const nmPool = cuteNames[lv.id] || ['Alaga'];
          const nm = nmPool[ownedCnt % nmPool.length] + (ownedCnt >= nmPool.length ? ' ' + (ownedCnt + 1) : '');
          f.animals.push({ id: f.nextAnimalId++, type: lv.id, name: nm, age: 0, fed: true, petted: true, ready: false, hearts: 1 });
          recordAlmanac('animals', lv.id); unlockAch('poultry_king');
          ctx.AudioSys.sfxGood();
          ui.addToast(`${lv.icon} Adopted "${nm}" into your Backyard Farm!`, 'gold');
          syncFarm(); ui.openAgrivetShop();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openNurseryShop = () => {
    const g = ctx.game;
    ui.openModal("🌱 ALING ROSA'S BINHI & PLANT NURSERY", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Kumpletong Bahay Kubo seeds, organic fertilizer, at Bug Net para sa Backyard Bukid mo!"</p><div class="item-list" id="nr-l"></div>`;
      mountShopVignette(body, 'nursery');
      const list = body.querySelector('#nr-l');

      // Fertilizer & Bug Net
      const addSpecial = (id, qty = 1) => {
        const it = ITEMS[id];
        const isGear = it.type === 'gear';
        const owned = isGear && g.gear[id];
        const p = priceWithMods(it.price, 'raw');
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}${!isGear ? ` (Bag: ${g.inventory[id] || 0})` : ''}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn blue'; b.textContent = owned ? 'OWNED ✓' : `₱${p}`;
        b.disabled = owned || g.money < p;
        b.addEventListener('click', () => {
          g.money -= p;
          if (isGear) g.gear[id] = true; else g.inventory[id] = (g.inventory[id] || 0) + qty;
          ctx.AudioSys.sfxBuy(); ui.addToast(`Bought ${it.icon} ${it.name}!`, 'gold');
          saveGame(); ui.openNurseryShop();
        });
        r.appendChild(b); list.appendChild(r);
      };
      addSpecial('fertilizer', 3);
      addSpecial('bug_net', 1);

      // All Bahay Kubo + Endgame Mythic Greenhouse Seeds (1x or 5x bundle!)
      Object.values(CROPS).forEach(c => {
        const sid = 'seed_' + c.id;
        const lockedMythic = !!c.mythic && !(g.farm && g.farm.upgrades && g.farm.upgrades.greenhouse) && !g.creativeMode;
        const p1 = g.creativeMode ? 0 : priceWithMods(c.seedPrice, 'raw');
        const p5 = g.creativeMode ? 0 : Math.round(p1 * 4.5);
        const r = document.createElement('div'); r.className = 'item-row';
        if (c.mythic) r.style.borderColor = '#facc15';
        r.innerHTML = `<div class="item-info"><div class="item-name">${c.icon} ${c.name} Seeds ${c.mythic ? '<span style="color:#fde047;">★ MYTHIC</span>' : ''} (Bag: ${g.inventory[sid] || 0})</div>
          <div class="item-desc">${lockedMythic ? '🔒 Build Bamboo Shade Greenhouse at Hardware to unlock Mythic Seeds!' : `${c.desc} · Grows ${c.growDays}d → Sells ₱${c.sellPrice}`}</div></div>`;
        const b1 = document.createElement('button'); b1.className = 'px-btn green'; b1.textContent = lockedMythic ? 'LOCKED' : `×1 ₱${p1}`; b1.disabled = lockedMythic || g.money < p1;
        b1.addEventListener('click', () => { g.money -= p1; g.inventory[sid] = (g.inventory[sid] || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.openNurseryShop(); });
        const b5 = document.createElement('button'); b5.className = 'px-btn primary'; b5.textContent = lockedMythic ? '🔒' : `×5 ₱${p5}`; b5.disabled = lockedMythic || g.money < p5;
        b5.addEventListener('click', () => { g.money -= p5; g.inventory[sid] = (g.inventory[sid] || 0) + 5; ctx.AudioSys.sfxBuy(); saveGame(); ui.openNurseryShop(); });
        r.appendChild(b1); r.appendChild(b5); list.appendChild(r);
      });
    });
  };

  ui.openHardwareShop = () => {
    const g = ctx.game;
    const up = g.farm.upgrades;
    const projects = [
      { k: 'pigpen',        cost: 450,  n: '🐷 Build Backyard Pigpen (Kulungan ng Baboy)',      d: 'Unlocks adopting pink Piglets (Biik) that grow into ₱920+ Prize Hogs!' },
      { k: 'pond',          cost: 480,  n: '🦆 Dig Backyard Duck Pond (Itikan)',                d: 'Unlocks swimming Itik Ducks laying Duck Eggs for Salted Eggs & Balut!' },
      { k: 'pasture',       cost: 650,  n: '🐃 Build North Grazing Pasture (Kambing & Kalabaw)',d: 'Unlocks Dairy Goats & Mini Carabao (+25% farm sell bonus!).' },
      { k: 'expandedPlots', cost: 550,  n: '🌾 Expand Crop Beds (18 → 36 Plots!)',               d: 'Doubles your Backyard Farm into a massive 36-plot plantation!' },
      { k: 'sprinklers',    cost: 720,  n: '💦 Install Brass Auto-Sprinklers',                  d: 'Automatically waters ALL 36 crop plots every single morning!' },
      { k: 'greenhouse',    cost: 850,  n: '🏡 Build Typhoon-Proof Bamboo Shade Greenhouse',    d: 'Shields crops from Typhoons & unlocks 4 Rare MYTHIC Seeds at Nursery!' },
      { k: 'helperHired',   cost: 1800, n: '👨🏽‍🌾 Hire Kuya Enteng (3D Farm Helper!)',         d: 'Appears in 3D in your Backyard Farm! Auto-waters crops, feeds livestock & ships daily eggs/milk!' }
    ];
    ui.openModal("🔨 KUYA DANNY'S HARDWARE & PANDAY", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Boss Jun-Jun! Build real 3D farm structures behind Bahay #14, grab a Shovel (Pala) for Fossil Dig Spots, or hire Kuya Enteng!"</p><div class="item-list" id="hw-l"></div>`;
      mountShopVignette(body, 'hardware');
      const list = body.querySelector('#hw-l');

      // Barangay Shovel (Pala) for Animal Crossing Star-Crack Dig Spots!
      const shOwned = !!g.gear.shovel;
      const shCost = g.creativeMode ? 0 : priceWithMods(ITEMS.shovel.price);
      const sr = document.createElement('div'); sr.className = 'item-row'; sr.style.borderColor = '#fde047';
      sr.innerHTML = `<div class="item-info"><div class="item-name">⛏️ ${ITEMS.shovel.name} ${shOwned ? '<span style="color:#4ade80;">✓ OWNED</span>' : ''}</div><div class="item-desc">${ITEMS.shovel.desc}</div></div>`;
      const sb = document.createElement('button'); sb.className = 'px-btn ' + (shOwned ? '' : 'green');
      sb.textContent = shOwned ? 'OWNED ✓' : `₱${shCost}`;
      sb.disabled = shOwned || g.money < shCost;
      sb.addEventListener('click', () => {
        g.money -= shCost; g.gear.shovel = true;
        ctx.AudioSys.sfxGood(); ui.addToast('⛏️ Bought Barangay Shovel (Pala)! Dig glowing Star Cracks for Fossils!', 'gold');
        syncFarm(); ui.openHardwareShop();
      });
      sr.appendChild(sb); list.appendChild(sr);

      // Regadera Watering Can Upgrade
      const wcLv = up.waterCanLv || 1;
      const wcCost = g.creativeMode ? 0 : (wcLv === 1 ? 240 : 480);
      const wr = document.createElement('div'); wr.className = 'item-row';
      wr.innerHTML = `<div class="item-info"><div class="item-name">💧 Upgrade Regadera Watering Can (Current: Lv.${wcLv})</div>
        <div class="item-desc">${wcLv >= 3 ? 'MAX GOLD REGADERA! Waters all 36 plots effortlessly!' : 'Waters way more plots per click with less Energy drain!'}</div></div>`;
      const wb = document.createElement('button'); wb.className = 'px-btn blue';
      wb.textContent = wcLv >= 3 ? 'MAXED ✓' : `UPGRADE ₱${wcCost}`;
      wb.disabled = wcLv >= 3 || g.money < wcCost;
      wb.addEventListener('click', () => {
        g.money -= wcCost; up.waterCanLv = wcLv + 1;
        ctx.AudioSys.sfxGood(); ui.addToast(`💧 Upgraded Regadera to Level ${up.waterCanLv}!`, 'gold');
        syncFarm(); ui.openHardwareShop();
      });
      wr.appendChild(wb); list.appendChild(wr);

      projects.forEach(pr => {
        const done = !!up[pr.k];
        const cost = g.creativeMode ? 0 : pr.cost;
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${done ? '✅' : '🔨'} ${pr.n}</div><div class="item-desc">${pr.d}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn ' + (done ? '' : 'primary');
        b.textContent = done ? 'BUILT ✓' : `₱${cost}`;
        b.disabled = done || g.money < cost;
        b.addEventListener('click', () => {
          g.money -= cost; up[pr.k] = true; gainXP(40);
          ctx.AudioSys.sfxGood(); ui.addToast(`🔨 Unlocked ${pr.n} in your Backyard Farm!`, 'gold');
          syncFarm(); ui.openHardwareShop();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openKakaninShop = () => {
    const g = ctx.game;
    ui.openModal("🟣 LOLA CARING'S KAKANIN & KAPEHAN", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Halika apo! Mainit na Bibingka, Puto Bumbong at Batangas Barako! I also pay <strong>+30% BONUS</strong> for your farm Ube, Saging &amp; Buko!"</p><div class="item-list" id="kk-l"></div>`;
      mountShopVignette(body, 'kakanin');
      const list = body.querySelector('#kk-l');
      ['bibingka', 'putobumbong', 'sapinsapin', 'barako'].forEach(id => {
        const it = ITEMS[id]; const p = priceWithMods(it.price);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `₱${p}`; b.disabled = g.money < p;
        b.addEventListener('click', () => { g.money -= p; g.inventory[id] = (g.inventory[id] || 0) + 1; ctx.AudioSys.sfxBuy(); ui.addToast(`Bought ${it.icon} ${it.name}!`, 'gold'); saveGame(); ui.openKakaninShop(); });
        r.appendChild(b); list.appendChild(r);
      });
      // Premium Direct Farm Sell to Lola Caring!
      ['crop_ube', 'tree_saging', 'tree_buko'].forEach(pid => {
        const qty = g.inventory[pid] || 0;
        if (!qty) return;
        const it = ITEMS[pid];
        const bonusP = Math.round(it.price * 1.3);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">💰 Sell ${it.icon} ${it.name} (×${qty}) to Lola Caring</div><div class="item-desc">+30% Kakanin Buyer Bonus: ₱${bonusP} each!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `SELL +₱${bonusP * qty}`;
        b.addEventListener('click', () => { g.money += bonusP * qty; g.inventory[pid] = 0; ctx.AudioSys.sfxGood(); ui.addToast(`💰 Lola Caring bought your harvest for ₱${bonusP * qty}!`, 'gold'); saveGame(); ui.openKakaninShop(); });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openBukoShop = () => {
    const g = ctx.game;
    ui.openModal("🥥 KUYA ELMER'S BUKO & FRUIT STAND", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Presko sa creekside! Fresh Buko Juice &amp; Mango Shake! I pay <strong>+25% BONUS</strong> for backyard orchard fruits!"</p><div class="item-list" id="bk-l"></div>`;
      mountShopVignette(body, 'buko');
      const list = body.querySelector('#bk-l');
      ['buko_juice', 'mango_shake'].forEach(id => {
        const it = ITEMS[id]; const p = priceWithMods(it.price);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `₱${p}`; b.disabled = g.money < p;
        b.addEventListener('click', () => { g.money -= p; g.inventory[id] = (g.inventory[id] || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.openBukoShop(); });
        r.appendChild(b); list.appendChild(r);
      });
      Object.keys(FRUIT_TREES).forEach(tk => {
        const pid = 'tree_' + tk; const qty = g.inventory[pid] || 0;
        if (!qty) return;
        const it = ITEMS[pid]; const bp = Math.round(it.price * 1.25);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">💰 Sell ${it.icon} ${it.name} (×${qty})</div><div class="item-desc">+25% Orchard Bonus: ₱${bp} each!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `SELL +₱${bp * qty}`;
        b.addEventListener('click', () => { g.money += bp * qty; g.inventory[pid] = 0; ctx.AudioSys.sfxGood(); saveGame(); ui.openBukoShop(); });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openFurnitureShop = () => {
    const g = ctx.game;
    const yd = g.farm.yardDecor;
    ui.openModal('🪑 MUEBLES NI MANG CESAR — 3D YARD & INDOOR DECOR', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Animal Crossing style! Every item you buy appears <strong>instantly in 3D</strong> in your Backyard Farm, Bahay Yard, or inside Bahay #14!</p>
        <div style="margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;">
          <button class="px-btn purple" id="fn-indoor">🛋️ OPEN BAHAY #14 INDOOR DECOR &amp; 3RD-FLOOR MANSION →</button>
        </div>
        <div class="item-list" id="fn-l"></div>`;
      body.querySelector('#fn-indoor').addEventListener('click', () => openHomeDecorModal());
      mountShopVignette(body, 'furniture');
      const list = body.querySelector('#fn-l');
      YARD_DECOR_ITEMS.forEach(it => {
        const owned = !!yd[it.id];
        const cost = g.creativeMode ? 0 : it.price;
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.name}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn ' + (owned ? '' : 'primary');
        b.textContent = owned ? 'PLACED ✓' : `₱${cost}`;
        b.disabled = owned || g.money < cost;
        b.addEventListener('click', () => {
          g.money -= cost; yd[it.id] = true; g.mood = clamp(g.mood + 12, 0, 100); gainXP(25);
          ctx.AudioSys.sfxGood(); ui.addToast(`🌺 Placed ${it.name} in your Backyard Farm & Yard!`, 'gold');
          syncFarm(); ui.openFurnitureShop();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openFlowerShop = () => {
    const g = ctx.game;
    ui.openModal('💐 SAMPAGUITA & BULAKLAK CORNER', (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Bili na po ng mabangong Sampaguita at Bulaklak! Gift them to Nanay Rosa, Ate Bea, Kuya Boy, Padre Tomas, or Conyo Kyle for big Heart boosts!"</p><div class="item-list" id="fl-l"></div>`;
      mountShopVignette(body, 'flowers');
      const list = body.querySelector('#fl-l');
      ['sampaguita_lei', 'flower_bouquet'].forEach(id => {
        const it = ITEMS[id]; const p = priceWithMods(it.price);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} (Bag: ${g.inventory[id] || 0})</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `₱${p}`; b.disabled = g.money < p;
        b.addEventListener('click', () => { g.money -= p; g.inventory[id] = (g.inventory[id] || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.openFlowerShop(); });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openBaitShop = () => {
    const g = ctx.game;
    ui.openModal("🎣 TATAY MARIO'S PAMINGWIT & BAIT HUT", (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Maligaya Creek is teeming with Tilapia, Hito, Bangus &amp; legendary Golden Koi! Grab a Pamingwit rod &amp; fish right off the stone bridges!"</p><div class="item-list" id="bt-l"></div>`;
      mountShopVignette(body, 'baitshop');
      const list = body.querySelector('#bt-l');
      ['fishing_rod', 'bug_net', 'fish_bait'].forEach(id => {
        const it = ITEMS[id];
        const isGear = it.type === 'gear';
        const owned = isGear && g.gear[id];
        const p = priceWithMods(it.price);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}${!isGear ? ` (Bag: ${g.inventory[id] || 0})` : ''}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn blue'; b.textContent = owned ? 'OWNED ✓' : (id === 'fish_bait' ? `₱${p} (+5)` : `₱${p}`);
        b.disabled = owned || g.money < p;
        b.addEventListener('click', () => {
          g.money -= p;
          if (isGear) g.gear[id] = true; else g.inventory[id] = (g.inventory[id] || 0) + 5;
          ctx.AudioSys.sfxBuy(); ui.addToast(`Bought ${it.icon} ${it.name}!`, 'gold');
          saveGame(); ui.openBaitShop();
        });
        r.appendChild(b); list.appendChild(r);
      });

      // Sell caught Fish directly!
      FISH_SPECIES.forEach(fs => {
        const fid = 'fish_' + fs.id; const qty = g.inventory[fid] || 0;
        if (!qty) return;
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">💰 Sell ${fs.icon} ${fs.name} (×${qty})</div><div class="item-desc">Fresh Creek Catch: ₱${fs.price} each! (Keep 1 to donate to Museum!)</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `SELL +₱${fs.price * qty}`;
        b.addEventListener('click', () => { g.money += fs.price * qty; g.inventory[fid] = 0; ctx.AudioSys.sfxGood(); saveGame(); ui.openBaitShop(); });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  ui.openBalutCartShop = () => {
    const g = ctx.game;
    ui.openModal('🥚 DUSK BALUT, PENOY & CHICHARON KARITON', (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Baluuuut! Penoy! Mainit pa! Got fresh Backyard Duck Eggs? I buy them at <strong>+35% BONUS</strong>!"</p><div class="item-list" id="bl-l"></div>`;
      mountShopVignette(body, 'balut');
      const list = body.querySelector('#bl-l');
      ['balut_snack', 'chicharon'].forEach(id => {
        const it = ITEMS[id]; const p = priceWithMods(it.price);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name}</div><div class="item-desc">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = `₱${p}`; b.disabled = g.money < p;
        b.addEventListener('click', () => { g.money -= p; g.inventory[id] = (g.inventory[id] || 0) + 1; ctx.AudioSys.sfxBuy(); saveGame(); ui.openBalutCartShop(); });
        r.appendChild(b); list.appendChild(r);
      });
      const dQty = g.inventory.duck_egg || 0;
      if (dQty > 0) {
        const bp = Math.round(ITEMS.duck_egg.price * 1.35);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">🦆 Sell Fresh Duck Eggs (×${dQty})</div><div class="item-desc">+35% Balut Maker Bonus: ₱${bp} each!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = `SELL +₱${bp * dQty}`;
        b.addEventListener('click', () => { g.money += bp * dQty; g.inventory.duck_egg = 0; ctx.AudioSys.sfxGood(); saveGame(); ui.openBalutCartShop(); });
        r.appendChild(b); list.appendChild(r);
      }
    });
  };

  // =======================================================================
  // 7. MALIGAYA NATURE MUSEUM CURATOR (ANIMAL CROSSING DONATIONS!)
  // =======================================================================
  ui.openMuseumCuratorModal = () => {
    const g = ctx.game;
    const don = (g.almanac && g.almanac.donated) || {};
    const donatableIds = [
      ...FISH_SPECIES.map(f => 'fish_' + f.id),
      ...BUG_SPECIES.map(b => 'bug_' + b.id),
      ...Object.keys(CROPS).slice(0, 6).map(c => 'crop_' + c),
      ...HERITAGE_ARTIFACTS.map(a => 'art_' + a.id)
    ];
    const readyToDonate = donatableIds.filter(id => !don[id] && (g.inventory[id] || 0) > 0);
    const totalDon = countMuseumDonations();

    ui.openModal(`🏛️ CURATOR ATE CLARA — NATURE MUSEUM (${totalDon}/${donatableIds.length} Donated)`, (body) => {
      body.innerHTML = `<p style="margin-top:0;">"Mabuhay, Jun-Jun! Donate your caught Fish, Bugs, Crops &amp; unearthed Fossils and watch them appear <strong>LIVE in 3D</strong>!"</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <button class="px-btn primary" id="ms-herit">⛏️ HERITAGE ARTIFACTS WING</button>
          <button class="px-btn purple" id="ms-gift">🎁 GIFT ATE CLARA (${g.hearts.clara || 1}/5 ❤️)</button>
          <button class="px-btn green" id="ms-date">💕 LIGAWAN DATE</button>
        </div>
        <div class="item-list" id="ms-l"></div>`;
      body.querySelector('#ms-herit').addEventListener('click', () => openMuseumHeritageModal());
      body.querySelector('#ms-gift').addEventListener('click', () => ui.openGiftModal('clara', 'Curator Ate Clara'));
      body.querySelector('#ms-date').addEventListener('click', () => openLigawanDateModal('clara'));
      mountShopVignette(body, 'museum');
      const list = body.querySelector('#ms-l');
      if (!readyToDonate.length) {
        list.innerHTML = `<div style="color:#93c5fd;font-size:17px;">No new specimens in your Bag to donate right now! Catch Fish in Maligaya Creek, swipe Butterflies/Fireflies with your Bug Net, dig Star Cracks with your Shovel, or harvest Backyard Crops!</div>`;
      }
      readyToDonate.forEach(id => {
        const it = ITEMS[id];
        const grant = Math.max(90, Math.round(it.price * 1.4));
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} Donate ${it.name}</div><div class="item-desc">Unlocks 3D Museum Exhibit! Grant: +₱${grant} · +2 Karma · +30 XP</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'DONATE';
        b.addEventListener('click', () => {
          g.inventory[id]--;
          if (!g.almanac.donated) g.almanac.donated = {};
          g.almanac.donated[id] = true;
          g.money += grant; g.karma += 2; gainXP(30);
          addHeart('clara', 'Curator Ate Clara', 1);
          if (countMuseumDonations() >= 3) unlockAch('curator');
          if (ctx.world && ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
          ctx.AudioSys.sfxGood();
          ui.addToast(`🏛️ Donated ${it.icon} ${it.name} to Maligaya Nature Museum! +₱${grant}!`, 'gold');
          saveGame(); ui.openMuseumCuratorModal();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 8. SMARTPHONE ALMANAC ENCYCLOPEDIA APP
  // =======================================================================
  ui.openAlmanacModal = () => {
    const g = ctx.game;
    const alm = g.almanac || { crops: {}, trees: {}, animals: {}, fish: {}, bugs: {}, artifacts: {}, donated: {} };
    const mkSec = (title, entries, dict) => {
      const got = entries.filter(e => dict && dict[e.id]).length;
      return `<div style="margin:8px 0 4px;font-weight:bold;color:#ffd166;">${title} (${got}/${entries.length})</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;">
          ${entries.map(e => `<span style="padding:3px 7px;border-radius:5px;font-size:15px;background:${dict && dict[e.id] ? 'rgba(34,197,94,0.22)' : 'rgba(15,23,42,0.75)'};border:1px solid ${dict && dict[e.id] ? '#4ade80' : '#334155'};color:${dict && dict[e.id] ? '#f8fafc' : '#64748b'};">${dict && dict[e.id] ? e.icon + ' ' + e.name : '❓ ???'}</span>`).join('')}
        </div>`;
    };
    ui.openModal('📖 JUN-JUN ALMANAC & COLLECTION LOG', (body) => {
      body.innerHTML = mkSec('🌾 Bahay Kubo & Mythic Crops', Object.values(CROPS), alm.crops)
        + mkSec('🥭 Orchard Fruit Trees', Object.values(FRUIT_TREES), alm.trees)
        + mkSec('🐾 Backyard Livestock', Object.values(LIVESTOCK_TYPES), alm.animals)
        + mkSec('🐟 Maligaya Creek Fish', FISH_SPECIES, alm.fish)
        + mkSec('🦋 Barangay Bugs & Butterflies', BUG_SPECIES, alm.bugs)
        + mkSec('⛏️ Pinoy Fossils & Heritage Artifacts', HERITAGE_ARTIFACTS, alm.artifacts)
        + `<div style="margin-top:8px;padding:8px;background:rgba(56,189,248,0.12);border-radius:6px;font-size:16px;color:#bae6fd;">🏛️ Nature Museum Specimens Donated: <strong>${countMuseumDonations()}/23</strong></div>`;
    });
  };

  // =======================================================================
  // 9. NPC GIFTING MODAL (FLOWERS, SAMPAGUITA, KAKANIN & FRESH PRODUCE!)
  // =======================================================================
  ui.openGiftModal = (npcKey, npcName) => {
    const g = ctx.game;
    const giftIds = ['sampaguita_lei', 'flower_bouquet', 'bibingka', 'putobumbong', 'sapinsapin', 'ube_halaya', 'crop_kamatis', 'crop_ube', 'tree_mangga', 'farm_egg'];
    const avail = giftIds.filter(id => (g.inventory[id] || 0) > 0 && ITEMS[id]);
    ui.openModal(`🎁 GIVE A GIFT TO ${npcName.toUpperCase()}`, (body) => {
      body.innerHTML = `<p style="margin-top:0;">Current Hearts: <strong style="color:#f06595;">${'❤️'.repeat(g.hearts[npcKey] || 0)} (${g.hearts[npcKey] || 0}/5)</strong>. Pick a thoughtful Filipino gift!</p><div class="item-list" id="gf-l"></div>`;
      const list = body.querySelector('#gf-l');
      if (!avail.length) list.innerHTML = `<div style="color:#94a3b8;">No gifts in your bag! Buy Sampaguita Leis / Bouquets at Sampaguita Corner, Kakanin at Lola Caring, or harvest crops from your Backyard Farm!</div>`;
      avail.forEach(id => {
        const it = ITEMS[id];
        const heartGain = id === 'flower_bouquet' || id === 'ube_halaya' ? 3 : (id === 'sampaguita_lei' ? 2 : 1);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} ${it.name} (Bag: ${g.inventory[id]})</div><div class="item-desc">Awards +${heartGain} ❤️ Hearts &amp; +2 Karma!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = 'GIFT ❤️';
        b.addEventListener('click', () => {
          g.inventory[id]--; g.karma += 2; gainXP(20);
          addHeart(npcKey, npcName, heartGain);
          ctx.AudioSys.sfxGood(); ui.closeModal();
          ui.addToast(`💐 ${npcName} loved your ${it.name}! (+${heartGain} Hearts & +2 Karma!)`, 'gold');
          saveGame();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };

  // =======================================================================
  // 10. SUNDAY BARANGAY BAGSAKAN (FARMERS' MARKET HARVEST CONTEST!)
  // =======================================================================
  ui.openBagsakanFestival = () => {
    const g = ctx.game;
    const f = g.farm;
    const entries = Object.entries(g.inventory).filter(([id, qty]) => qty > 0 && ITEMS[id] && (ITEMS[id].type === 'produce' || ['ube_halaya', 'atchara_jar', 'salted_egg'].includes(id)));
    const hasBigHog = f.animals.some(a => (a.type === 'baboy' && a.age >= 3) || a.type === 'kalabaw');

    ui.openModal('🏆 SUNDAY BARANGAY BAGSAKAN — HARVEST CONTEST!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Welcome to the weekly <strong>Plaza Maligaya Bagsakan Festival</strong>! Submit your finest homegrown crop, artisan delicacy, or showcase your Prize Hog / Mini Carabao for grand Peso prizes!</p>
        ${g.bagsakanWonDay === g.day ? '<div style="color:#4ade80;font-weight:bold;margin-bottom:8px;">🏆 You already won today\'s Bagsakan Ribbon! Come back next Sunday!</div>' : ''}
        <div class="item-list" id="bgk-l"></div>`;
      const list = body.querySelector('#bgk-l');

      if (hasBigHog && g.bagsakanWonDay !== g.day) {
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">🐃 Showcase Prize Livestock (Adult Hog / Mini Kalabaw)</div><div class="item-desc">Guaranteed 1st Place Blue Ribbon! Prize: +₱950 · +5 Karma!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn green'; b.textContent = 'ENTER CONTEST';
        b.addEventListener('click', () => {
          g.bagsakanWonDay = g.day; g.money += 950; g.karma += 5; g.mood = 100;
          unlockAch('bagsakan_champ'); gainXP(60);
          if (ctx.world) ctx.world.launchFireworkBurst(0, 18, 10);
          ctx.AudioSys.sfxGood(); ui.closeModal();
          ui.addToast('🏆 1ST PLACE AT SUNDAY BAGSAKAN! Won ₱950 & +5 Karma!', 'gold');
          saveGame();
        });
        r.appendChild(b); list.appendChild(r);
      }

      entries.forEach(([id, qty]) => {
        const it = ITEMS[id];
        const prize = Math.min(850, Math.max(260, it.price * 3));
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${it.icon} Enter ${it.name} (Bag: ${qty})</div><div class="item-desc">Estimated Bagsakan Prize: ₱${prize} + Medal &amp; Karma!</div></div>`;
        const b = document.createElement('button'); b.className = 'px-btn primary'; b.textContent = 'SUBMIT';
        b.disabled = g.bagsakanWonDay === g.day;
        b.addEventListener('click', () => {
          g.inventory[id]--; g.bagsakanWonDay = g.day; g.money += prize; g.karma += 3; g.mood = 100;
          unlockAch('bagsakan_champ'); gainXP(45);
          if (ctx.world) ctx.world.launchFireworkBurst(0, 18, 10);
          ctx.AudioSys.sfxGood(); ui.closeModal();
          ui.addToast(`🏆 Won Sunday Bagsakan Contest with ${it.icon} ${it.name}! +₱${prize}!`, 'gold');
          saveGame();
        });
        r.appendChild(b); list.appendChild(r);
      });
    });
  };
}
