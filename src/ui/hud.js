// =========================================================================
// HUD, RESPONSIVE NON-OVERLAPPING LAYOUT, MINIMAP, GPS MAP, RADIAL & GFX
// =========================================================================

import {
  TOWN_MIN_X, TOWN_MAX_X, TOWN_MIN_Z, TOWN_MAX_Z,
  DAYS, CAREERS, OUTFITS, LOCATIONS, MALL_STALLS, BAHAY_SPOTS,
  CAMPUS_SPOTS, CHURCH_SPOTS, CBD_SPOTS, BAGUIO_SPOTS, FARM_SPOTS, MUSEUM_SPOTS,
  CROPS, FRUIT_TREES, YARD_DECOR_ITEMS, QUALITY_PRESETS,
  MASTER_PLAN_PROJECTS, HOME_DECOR_ITEMS, getActiveFestival
} from '../data.js';
import {
  ctx, defaultState, formatTime, saveGame, saveGfxPrefs, resetPlayerAccessories, recordAlmanac
} from '../state.js';
import { bumpModalSession, cleanupModalResources } from './vignettes.js';

const FEST_OVERRIDES = {
  pasko:      { id: 'pasko',      name: '🎄 Pasko & Media Noche Fireworks!', icon: '🎄' },
  bagsakan:   { id: 'bagsakan',   name: '🏆 Sunday Barangay Bagsakan Contest!', icon: '🏆' },
  panagbenga: { id: 'panagbenga', name: '🌸 Panagbenga Flower Petal Parade!', icon: '🌸' },
  lanterns:   { id: 'lanterns',   name: '🏮 Flores de Mayo Sky-Lantern Night!', icon: '🏮' }
};

export function createHudSystem(clearAllKeys) {
  const ui = {};
  const mmCanvas = document.getElementById('minimapCanvas');
  const mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;

  ui.getActiveFest = () => {
    const g = ctx.game;
    return (g && g.festivalOverride && FEST_OVERRIDES[g.festivalOverride]) || getActiveFestival(g.day, g.berMonths);
  };

  ui.syncMobileControlMode = () => {
    document.body.classList.toggle('mobile-dpad', ctx.mobileControlMode === 'dpad');
  };

  ui.toggleMobileDrawer = (force = null) => {
    const dr = document.getElementById('mobile-drawer');
    const chev = document.getElementById('mob-chev');
    if (!dr) return;
    ctx.mobileHudExpanded = force !== null ? !!force : !ctx.mobileHudExpanded;
    dr.classList.toggle('open', ctx.mobileHudExpanded);
    dr.setAttribute('aria-hidden', ctx.mobileHudExpanded ? 'false' : 'true');
    if (chev) chev.textContent = ctx.mobileHudExpanded ? '▴' : '▾';
  };

  // Dynamic responsive anchor measurement — guarantees ZERO overlap at 1280x720, 1440x900 & mobile!
  ui.syncHudLayout = () => {
    const hud = document.getElementById('hud');
    const mm = document.getElementById('minimap-box');
    const root = document.documentElement;
    if (hud) {
      const r = hud.getBoundingClientRect();
      if (r.height > 0) {
        const topOffset = Math.max(58, Math.ceil(r.bottom + 8));
        root.style.setProperty('--hud-bottom', topOffset + 'px');
      }
    }
    if (mm) {
      const mr = mm.getBoundingClientRect();
      if (mr.width > 0) root.style.setProperty('--mm-w', Math.ceil(mr.width) + 'px');
      if (mr.height > 0) root.style.setProperty('--mm-h', Math.ceil(mr.height) + 'px');
    }
  };

  ui.addToast = (msg, type = '') => {
    const b = document.getElementById('toast-box');
    if (!b) return;
    const e = document.createElement('div');
    e.className = 'toast ' + type;
    e.textContent = msg;
    b.appendChild(e);
    while (b.children.length > 4) b.firstElementChild.remove();
    setTimeout(() => { e.style.opacity = '0'; e.style.transition = 'opacity 0.3s'; }, 2800);
    setTimeout(() => e.remove(), 3200);
  };

  ui.addPopup3D = (x, y, z, text, color = '#ffd166') => {
    const layer = document.getElementById('fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = text;
    el.style.color = color;
    layer.appendChild(el);
    ctx.popups.push({ pos: new THREE.Vector3(x, y, z), el, life: 1.5 });
  };

  ui.showDialogue = (sp, rl, av, txt, ch = []) => {
    clearAllKeys();
    ui.toggleMobileDrawer(false);
    ctx.activeDialogue = { sp };
    ctx.game.paused = true;
    document.body.classList.add('dlg-open');
    document.getElementById('dlg-avatar').textContent = av;
    document.getElementById('dlg-speaker').textContent = sp;
    document.getElementById('dlg-role').textContent = rl;
    document.getElementById('dlg-text').textContent = txt;
    const cBox = document.getElementById('dlg-choices');
    cBox.innerHTML = '';
    (ch.length ? ch : [{ label: 'Sige po ▶' }]).forEach(c => {
      const b = document.createElement('button');
      b.className = 'px-btn ' + (c.style || 'primary');
      b.textContent = c.label;
      b.addEventListener('click', () => {
        ctx.AudioSys.sfxClick();
        const fn = c.action;
        ui.closeDialogue();
        if (fn) fn();
      });
      cBox.appendChild(b);
    });
    document.getElementById('dialogue-overlay').classList.add('open');
  };

  ui.closeDialogue = () => {
    ctx.activeDialogue = null;
    document.body.classList.remove('dlg-open');
    document.getElementById('dialogue-overlay').classList.remove('open');
    if (!ctx.activeModal && !ctx.radialOpen) ctx.game.paused = false;
  };

  ui.openModal = (title, htmlOrFn, canClose = true) => {
    clearAllKeys();
    ui.toggleMobileDrawer(false);
    bumpModalSession();
    ctx.activeModal = title;
    ctx.game.paused = true;
    document.body.classList.add('modal-open');
    document.getElementById('modal-title-text').textContent = title;
    document.getElementById('modal-close-btn').style.display = canClose ? 'inline-block' : 'none';
    const body = document.getElementById('modal-body');
    body.innerHTML = '';
    if (typeof htmlOrFn === 'function') htmlOrFn(body);
    else body.innerHTML = htmlOrFn;
    document.getElementById('modal-backdrop').classList.add('open');
  };

  ui.closeModal = () => {
    cleanupModalResources();
    ctx.activeModal = null;
    ctx.phoneModalOpen = false;
    document.body.classList.remove('modal-open');
    document.getElementById('modal-backdrop').classList.remove('open');
    if (!ctx.activeDialogue && !ctx.radialOpen) ctx.game.paused = false;
    ui.updateHUD();
  };

  ui.applyGfxSettings = () => {
    const gs = ctx.gfxSettings;
    const q = QUALITY_PRESETS[gs.quality] || QUALITY_PRESETS.medium;
    const c = document.getElementById('gameCanvas');
    if (c && !ctx.photoMode) {
      c.className = gs.preset ? ('gfx-' + gs.preset) : '';
    }
    if (ctx.world) {
      if (ctx.world.camera) {
        ctx.world.camera.fov = gs.fov;
        ctx.world.camera.updateProjectionMatrix();
      }
      if (ctx.world.renderer) {
        ctx.world.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.maxDpr));
        ctx.world.renderer.shadowMap.enabled = !!gs.shadows;
      }
      if (ctx.world.scene && ctx.world.scene.fog) {
        const sm = ctx.game ? ctx.game.sceneMode : 'town';
        const near = sm === 'baguio' ? 78 : (sm === 'town' ? 58 : (sm === 'farm' ? 52 : 45));
        const far  = sm === 'baguio' ? 235 : (sm === 'town' ? 175 : (sm === 'farm' ? 148 : 135));
        ctx.world.scene.fog.near = gs.fog ? near : 999;
        ctx.world.scene.fog.far  = gs.fog ? far : 1000;
      }
    }
    document.body.classList.remove('ui-compact', 'ui-large');
    if (gs.uiScale === 'compact') document.body.classList.add('ui-compact');
    if (gs.uiScale === 'large') document.body.classList.add('ui-large');
    document.body.classList.toggle('gfx-cinema', !!gs.cinemaGlow);
    ui.syncMobileControlMode();
    saveGfxPrefs();
    requestAnimationFrame(ui.syncHudLayout);
  };

  ui.showMessengerPopup = (avatar, sender, text) => {
    const box = document.getElementById('msg-popups');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'msg-bubble';
    el.innerHTML = `<div class="msg-av">${avatar}</div><div><div class="msg-who">${sender} · <span style="color:#38bdf8;font-size:12px;">now</span></div><div class="msg-txt">${text}</div></div>`;
    el.addEventListener('click', () => el.remove());
    box.appendChild(el);
    while (box.children.length > 3) box.firstElementChild.remove();
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.35s'; }, 4400);
    setTimeout(() => el.remove(), 4800);
  };

  ui.toggleRadialWheel = (force = null) => {
    if (!ctx.game.started || ctx.activeDialogue) return;
    if (ctx.activeModal && force !== false) return;
    ui.toggleMobileDrawer(false);
    ctx.radialOpen = force !== null ? force : !ctx.radialOpen;
    document.getElementById('radial-overlay').classList.toggle('open', ctx.radialOpen);
    clearAllKeys();
    ctx.game.paused = ctx.radialOpen;
    ctx.AudioSys.sfxClick();
  };

  ui.toggleZenHud = () => {
    document.body.classList.toggle('zen-hud');
    const on = document.body.classList.contains('zen-hud');
    ctx.AudioSys.sfxClick();
    if (!on) {
      ui.syncHudLayout();
      requestAnimationFrame(() => ui.syncHudLayout());
      ui.addToast('👁️ HUD Restored!', 'gold');
    }
  };

  ui.updateHUD = () => {
    const g = ctx.game;
    const moneyText = `₱${Math.round(ctx.displayedMoney).toLocaleString()}`;
    document.getElementById('hud-money').textContent = moneyText;
    const rem = Math.max(0, g.billsTarget - g.billsPaid);
    const car = g.career ? CAREERS.find(c => c.id === g.career) : null;
    const goalText = g.creativeMode
      ? '✨ CREATIVE MODE'
      : (g.kapitanWon ? '🎖️ KAPITAN JUN-JUN'
      : (car ? `💼 ${car.name}`
      : (g.mode === 'sandbox' ? '🌴 SANDBOX'
      : (rem === 0 ? `✅ Bayad ₱${g.billsTarget.toLocaleString()}!` : `Kulang: ₱${rem.toLocaleString()}`))));
    document.getElementById('hud-goal').textContent = goalText;
    const karmaText = `✨ Karma: ${g.karma >= 0 ? '+' : ''}${g.karma}` + (g.skillPoints > 0 ? ` · ⭐${g.skillPoints} SP` : '');
    document.getElementById('hud-karma').textContent = karmaText;

    const h = Math.round(g.hunger), e = Math.round(g.energy), m = Math.round(g.mood), s = Math.round(g.study);
    document.getElementById('val-hunger').textContent = h; document.getElementById('bar-hunger').style.width = h + '%';
    document.getElementById('val-energy').textContent = e; document.getElementById('bar-energy').style.width = e + '%';
    document.getElementById('val-mood').textContent = m;   document.getElementById('bar-mood').style.width = m + '%';
    document.getElementById('val-study').textContent = s + '%'; document.getElementById('bar-study').style.width = s + '%';

    const hb = document.getElementById('bar-hunger').closest('.stat-pill'); if (hb) hb.classList.toggle('critical', h < 25 && !g.creativeMode);
    const eb = document.getElementById('bar-energy').closest('.stat-pill'); if (eb) eb.classList.toggle('critical', e < 25 && !g.creativeMode);
    const mb = document.getElementById('bar-mood').closest('.stat-pill');   if (mb) mb.classList.toggle('critical', m < 25 && !g.creativeMode);

    document.getElementById('hud-day').textContent = g.mode === 'sandbox' ? `SANDBOX · DAY ${g.day}` : `DAY ${g.day} · ${DAYS[(g.day - 1) % 7]}`;
    const timeStr = formatTime(g.timeMin);
    document.getElementById('hud-time').textContent = timeStr;

    const wEl = document.getElementById('hud-weather');
    const sceneWeatherMap = {
      mall: '❄️ Mall Aircon',
      bahay: '🏠 Bahay #14',
      campus: '🎓 Campus',
      church: '⛪ Simbahan',
      cbd: '🏙️ Makati CBD',
      baguio: '🌲 Baguio 15°C',
      museum: '🏛️ Nature Museum'
    };
    let weatherText = '';
    if (g.sceneMode === 'farm') {
      weatherText = g.weather === 'typhoon' ? '🌀 Farm Storm!' : (g.weather === 'rain' ? '🌧️ Farm Rain' : '🌾 Bukid Breeze');
    } else if (g.sceneMode === 'baguio') {
      weatherText = g.timeMin >= 18 * 60 ? '✨ Baguio Lights' : (g.timeMin >= 16.5 * 60 ? '🌇 Pine Dusk' : '🌲 Baguio 15°C');
    } else if (g.sceneMode !== 'town') {
      weatherText = sceneWeatherMap[g.sceneMode] || '🏠 Indoors';
    } else if (g.weather === 'typhoon') weatherText = '🌀 TYPHOON #2!';
    else if (g.weather === 'rain') weatherText = '🌧️ Maulan';
    else if (g.weather === 'brownout') weatherText = '🕯️ Brownout!';
    else weatherText = g.timeMin >= 18 * 60 ? '🌙 Night Market' : (g.timeMin >= 16.5 * 60 ? '🌇 Takipsilim' : '☀️ Maaraw');
    wEl.textContent = weatherText;

    const econText = `📈 Market: ${g.market.label}`;
    document.getElementById('econ-banner').textContent = econText;
    document.getElementById('btn-weather-toggle').style.display = g.mode === 'sandbox' ? 'inline-block' : 'none';

    // Seasonal Festival Pill (Desktop & Mobile!)
    const activeFest = ui.getActiveFest();
    const fBan = document.getElementById('fest-banner');
    if (fBan) {
      if (activeFest) { fBan.style.display = 'block'; fBan.textContent = activeFest.name; }
      else fBan.style.display = 'none';
    }

    const dBan = document.getElementById('delivery-banner');
    if (g.delivery) {
      dBan.style.display = 'block';
      dBan.style.background = g.delivery.phase === 'pickup' ? 'rgba(250, 204, 21, 0.94)' : 'rgba(16, 185, 129, 0.94)';
      dBan.textContent = g.delivery.phase === 'pickup'
        ? `📦 PICK UP at ${g.delivery.fromName} (${Math.ceil(g.delivery.timeLeft)}s)`
        : `🛵 DROP OFF at ${g.delivery.toName} (${Math.ceil(g.delivery.timeLeft)}s · +₱${g.delivery.pay})`;
    } else dBan.style.display = 'none';

    const locMap = {
      mall: '🏬 Inside Maligaya Supermall',
      bahay: '🏠 Inside Bahay ni Nanay #14',
      campus: '🎓 Inside Pamantasan Classroom',
      church: '⛪ Inside Simbahan ng San Isidro',
      cbd: '🏙️ Makati / Cubao CBD (LRT-2)',
      baguio: '🌲 Grand Baguio City · Summer Capital',
      farm: '🌾 Bukid ni Jun-Jun (Backyard Farm)',
      museum: '🏛️ Maligaya Nature & Heritage Museum'
    };
    let locName = locMap[g.sceneMode] || '📍 Maligaya Crossing · Barangay Town';
    if (g.sceneMode === 'town') {
      for (const loc of LOCATIONS) {
        if (Math.hypot(g.player.x - loc.x, g.player.z - loc.z) < Math.max(loc.w, loc.d) * 0.95) {
          locName = `📍 ${loc.name}`;
          break;
        }
      }
    } else if (g.sceneMode === 'baguio') {
      for (const sp of BAGUIO_SPOTS) {
        if (Math.hypot(g.player.x - sp.x, g.player.z - sp.z) < 14) {
          locName = `🌲 Baguio · ${sp.label.split('—')[0].replace(/^[^\w]+/, '').trim()}`;
          break;
        }
      }
    }
    document.getElementById('loc-name').textContent = locName;
    const questText = g.mode === 'sandbox'
      ? '🌴 Sandbox: Bukid Farm, Master Plan, Grand 3× Baguio & Franchise!'
      : (g.kapitanWon
        ? '🎖️ Kapitan Legacy: Build Master Plan, 3F Mansion & Franchise Empire!'
        : `🎯 Goal (Day 7): Bayaran ₱${rem.toLocaleString()} pa · Aral ${s}%/100%`);
    document.getElementById('quest-active').textContent = questText;

    // Sync Ultra-Slim Mobile HUD, Subbar & Tap-to-Expand Drawer!
    const mMoney = document.getElementById('mob-money');
    if (mMoney) {
      mMoney.textContent = moneyText;
      document.getElementById('mob-bar-hunger').style.width = h + '%';
      document.getElementById('mob-bar-energy').style.width = e + '%';
      document.getElementById('mob-bar-mood').style.width = m + '%';
      document.getElementById('mob-bar-study').style.width = s + '%';
      const wxIcon = (weatherText.match(/^\S+/) || ['☀️'])[0];
      const shortTime = timeStr.replace(/^0/, '').replace(' AM', 'A').replace(' PM', 'P');
      document.getElementById('mob-time').textContent = `D${g.day} ${shortTime} ${wxIcon}`;

      const locPill = document.getElementById('mob-loc-pill');
      if (locPill) {
        const shortLoc = locName.replace(/^[^\s]+\s*/, '').slice(0, 24);
        locPill.textContent = `📍 ${shortLoc} · 🗺️`;
      }
      const mFest = document.getElementById('mob-fest-pill');
      if (mFest) {
        if (g.delivery) {
          mFest.style.display = 'inline-block';
          mFest.textContent = g.delivery.phase === 'pickup' ? `📦 ${Math.ceil(g.delivery.timeLeft)}s` : `🛵 ${Math.ceil(g.delivery.timeLeft)}s`;
        } else if (activeFest) {
          mFest.style.display = 'inline-block';
          mFest.textContent = `${activeFest.icon} ${activeFest.id === 'bagsakan' ? 'Bagsakan' : (activeFest.id === 'panagbenga' ? 'Panagbenga' : (activeFest.id === 'lanterns' ? 'Lanterns' : 'Pasko!'))}`;
        } else {
          mFest.style.display = 'none';
        }
      }
      document.getElementById('mob-v-hunger').textContent = h;
      document.getElementById('mob-v-energy').textContent = e;
      document.getElementById('mob-v-mood').textContent = m;
      document.getElementById('mob-v-study').textContent = s + '%';
      document.getElementById('mob-d-goal').textContent = `🎯 ${goalText}`;
      document.getElementById('mob-d-karma').textContent = karmaText;
      document.getElementById('mob-d-quest').textContent = questText;
      document.getElementById('mob-d-econ').textContent = econText;
    }
  };

  function drawMinimapPlayer(px, py) {
    mmCtx.save();
    mmCtx.translate(px, py);
    mmCtx.rotate(-ctx.game.player.yaw + Math.PI);
    mmCtx.fillStyle = '#ffd166';
    mmCtx.strokeStyle = '#000';
    mmCtx.lineWidth = 1.5;
    mmCtx.beginPath();
    mmCtx.moveTo(0, -6); mmCtx.lineTo(4.5, 5); mmCtx.lineTo(0, 2.5); mmCtx.lineTo(-4.5, 5);
    mmCtx.closePath();
    mmCtx.fill(); mmCtx.stroke();
    mmCtx.restore();
  }

  ui.renderMinimap = () => {
    if (!mmCtx) return;
    const g = ctx.game;
    const w = mmCanvas.width, h = mmCanvas.height;
    mmCtx.fillStyle = (g.sceneMode === 'farm' || g.sceneMode === 'baguio')
      ? '#14532d'
      : (g.sceneMode === 'town' ? (g.weather === 'typhoon' ? '#132a46' : '#182235') : '#1e293b');
    mmCtx.fillRect(0, 0, w, h);

    if (g.sceneMode === 'baguio') {
      const toX = (wx) => ((wx + 68) / 136) * (w - 16) + 8;
      const toY = (wz) => ((wz + 60) / 120) * (h - 16) + 8;
      mmCtx.strokeStyle = '#4ade80'; mmCtx.lineWidth = 2; mmCtx.strokeRect(8, 8, w - 16, h - 16);
      // Burnham Loop roads + Session Road + Harrison Road
      mmCtx.fillStyle = '#475569';
      mmCtx.fillRect(toX(-26), toY(-30), toX(-18) - toX(-26), toY(26) - toY(-30));
      mmCtx.fillRect(toX(18), toY(-30), toX(26) - toX(18), toY(26) - toY(-30));
      mmCtx.fillRect(toX(-26), toY(-31), toX(26) - toX(-26), toY(-25) - toY(-31));
      mmCtx.fillRect(toX(-26), toY(21), toX(26) - toX(-26), toY(27) - toY(21));
      mmCtx.fillRect(toX(-4), toY(-50), toX(4) - toX(-4), toY(54) - toY(-50));
      // Expanded Burnham Lagoon (0, -6)
      mmCtx.fillStyle = '#0284c7';
      mmCtx.beginPath(); mmCtx.arc(toX(0), toY(-6), Math.max(10, (13.5 / 136) * (w - 16)), 0, Math.PI * 2); mmCtx.fill();
      // Landmarks & White Baguio Taxis
      BAGUIO_SPOTS.forEach(pt => {
        mmCtx.fillStyle = pt.id === 'bag_bus' ? '#38bdf8' : '#ffd166';
        mmCtx.fillRect(toX(pt.x) - 3, toY(pt.z) - 3, 6, 6);
      });
      if (ctx.world && ctx.world.baguioTaxis) {
        mmCtx.fillStyle = '#ffffff';
        ctx.world.baguioTaxis.forEach(tx => mmCtx.fillRect(toX(tx.mesh.position.x) - 2, toY(tx.mesh.position.z) - 2, 4, 4));
      }
      drawMinimapPlayer(toX(g.player.x), toY(g.player.z));
      document.getElementById('mm-zone').textContent = 'GRAND BAGUIO 3×';
      return;
    }

    if (g.sceneMode !== 'town') {
      const lim = g.sceneMode === 'farm' ? 30
        : (g.sceneMode === 'cbd' ? 26
        : (g.sceneMode === 'mall' ? 20
        : ((g.sceneMode === 'church' || g.sceneMode === 'museum') ? 17
        : (g.sceneMode === 'campus' ? 14 : 11))));
      const toX = (wx) => ((wx + lim) / (lim * 2)) * (w - 20) + 10;
      const toY = (wz) => ((wz + lim) / (lim * 2)) * (h - 20) + 10;
      mmCtx.strokeStyle = g.sceneMode === 'farm' ? '#86efac' : '#ffd166';
      mmCtx.lineWidth = 2; mmCtx.strokeRect(10, 10, w - 20, h - 20);
      if (g.sceneMode === 'farm') {
        mmCtx.fillStyle = '#78350f';
        mmCtx.fillRect(toX(-9), toY(-9.5), toX(9) - toX(-9), toY(8.5) - toY(-9.5));
        mmCtx.fillStyle = '#0284c7';
        mmCtx.beginPath(); mmCtx.arc(toX(19), toY(-14), 8, 0, Math.PI * 2); mmCtx.fill();
      }
      const pts = g.sceneMode === 'mall' ? MALL_STALLS
        : (g.sceneMode === 'bahay' ? BAHAY_SPOTS
        : (g.sceneMode === 'campus' ? CAMPUS_SPOTS
        : (g.sceneMode === 'church' ? CHURCH_SPOTS
        : (g.sceneMode === 'farm' ? FARM_SPOTS
        : (g.sceneMode === 'museum' ? MUSEUM_SPOTS : CBD_SPOTS)))));
      pts.forEach(pt => { mmCtx.fillStyle = pt.id && pt.id.includes('exit') ? '#38bdf8' : '#38d9a9'; mmCtx.fillRect(toX(pt.x) - 3, toY(pt.z) - 3, 6, 6); });
      drawMinimapPlayer(toX(g.player.x), toY(g.player.z));
      document.getElementById('mm-zone').textContent = g.sceneMode === 'farm' ? 'BACKYARD BUKID' : g.sceneMode.toUpperCase();
      return;
    }

    const toX = (wx) => ((wx - TOWN_MIN_X) / (TOWN_MAX_X - TOWN_MIN_X)) * (w - 14) + 7;
    const toY = (wz) => ((wz - TOWN_MIN_Z) / (TOWN_MAX_Z - TOWN_MIN_Z)) * (h - 16) + 10;

    // LRT-2 Skytrain Line
    mmCtx.strokeStyle = '#38bdf8'; mmCtx.lineWidth = 3;
    mmCtx.beginPath(); mmCtx.moveTo(4, 7); mmCtx.lineTo(w - 4, 7); mmCtx.stroke();
    if (ctx.world && ctx.world.lrtTrainGroup) {
      const tx = toX(ctx.world.lrtTrainGroup.position.x);
      if (tx > 0 && tx < w) { mmCtx.fillStyle = '#fff'; mmCtx.fillRect(tx - 6, 5, 12, 4); }
    }

    // Plaza, Maligaya Creek & Road Grid
    mmCtx.fillStyle = '#2d6a4f';
    mmCtx.fillRect(toX(-12), toY(2), toX(12) - toX(-12), toY(18) - toY(2));
    mmCtx.fillStyle = '#0284c7';
    mmCtx.fillRect(4, toY(49), w - 8, Math.max(3, toY(54) - toY(49)));

    mmCtx.fillStyle = g.weather === 'typhoon' ? '#2563eb' : '#475569';
    mmCtx.fillRect(4, toY(-14.8), w - 8, toY(-5.2) - toY(-14.8));
    mmCtx.fillRect(4, toY(20.8), w - 8, toY(29.2) - toY(20.8));
    mmCtx.fillRect(4, toY(56.0), w - 8, toY(64.0) - toY(56.0));
    mmCtx.fillRect(toX(-4.2), toY(20), toX(4.2) - toX(-4.2), toY(90) - toY(20));
    mmCtx.fillRect(toX(-96), toY(-10), toX(-88) - toX(-96), toY(90) - toY(-10));
    mmCtx.fillRect(toX(88), toY(-10), toX(96) - toX(88), toY(90) - toY(-10));

    LOCATIONS.forEach(loc => {
      const bx = toX(loc.x - loc.w / 2), by = toY(loc.z - loc.d / 2);
      mmCtx.fillStyle = loc.mapColor;
      mmCtx.fillRect(bx, by, Math.max(5, toX(loc.x + loc.w / 2) - bx), Math.max(5, toY(loc.z + loc.d / 2) - by));
    });

    // Backyard Farm Gate marker beside Bahay #14
    mmCtx.fillStyle = '#4ade80';
    mmCtx.fillRect(toX(-73.8) - 3, toY(-21.5) - 3, 6, 6);

    if (ctx.world) {
      mmCtx.fillStyle = '#f87171';
      ctx.world.jeepMeshes.forEach(j => { const x = toX(j.mesh.position.x); if (x > 4 && x < w - 4) mmCtx.fillRect(x - 2, toY(j.mesh.position.z) - 1, 4, 3); });
      mmCtx.fillStyle = '#38bdf8';
      ctx.world.trikeMeshes.forEach(t => { const x = toX(t.mesh.position.x); if (x > 4 && x < w - 4) mmCtx.fillRect(x - 1.5, toY(t.mesh.position.z) - 1.5, 3, 3); });
    }

    mmCtx.fillStyle = '#ffd166'; mmCtx.font = 'bold 10px monospace'; mmCtx.fillText('N', w - 12, 18);

    const pulse = 4 + Math.sin(performance.now() * 0.008) * 2.5;
    if (g.delivery) {
      const tx = g.delivery.phase === 'pickup' ? g.delivery.fromX : g.delivery.toX;
      const tz = g.delivery.phase === 'pickup' ? g.delivery.fromZ : g.delivery.toZ;
      mmCtx.strokeStyle = g.delivery.phase === 'pickup' ? '#ffd166' : '#38d9a9'; mmCtx.lineWidth = 2.2;
      mmCtx.beginPath(); mmCtx.arc(toX(tx), toY(tz), pulse, 0, Math.PI * 2); mmCtx.stroke();
    }
    if (ctx.gpsPin) {
      mmCtx.strokeStyle = '#38bdf8'; mmCtx.lineWidth = 2;
      mmCtx.beginPath(); mmCtx.arc(toX(ctx.gpsPin.x), toY(ctx.gpsPin.z), pulse, 0, Math.PI * 2); mmCtx.stroke();
    }
    drawMinimapPlayer(toX(g.player.x), toY(g.player.z));
    document.getElementById('mm-zone').textContent = g.player.z < -4
      ? 'NORTH & BUKID'
      : (g.player.z < 21 ? 'PLAZA & MALL' : (g.player.z < 52 ? 'CREEK & CAMPUS' : 'AGRI STRIP'));
  };

  ui.openFullMap = (filter = 'all', region = 'town') => {
    const g = ctx.game;
    const catOf = (id) => {
      if (['agrivet', 'nursery', 'hardware', 'furniture', 'flowers', 'baitshop', 'museum'].includes(id)) return 'farm';
      if (['ihaw', 'karinderya', 'comshop', 'mybiz', 'bilyaran', 'carwash', 'labada'].includes(id)) return 'jobs';
      if (['panaderia', 'sarisari', 'palengke', 'karinderya', 'ihaw', 'halohalo', 'kakanin', 'buko'].includes(id)) return 'food';
      if (['pamantasan', 'bahay', 'comshop'].includes(id)) return 'study';
      if (['lrt', 'mall'].includes(id)) return 'transit';
      return 'shops';
    };
    ui.openModal('🗺️ MALIGAYA CROSSING, BUKID & GRAND BAGUIO GPS MAP', (body) => {
      const filters = [['all', '🌐 All'], ['farm', '🌾 Farm & Cozy'], ['jobs', '💼 Jobs'], ['food', '🍛 Food'], ['study', '📚 Study'], ['shops', '🛍️ Shops'], ['transit', '🚆 Transit']];
      body.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <button class="px-btn ${region === 'town' ? 'primary' : ''}" id="fm-r-town">🏘️ Town</button>
        <button class="px-btn ${region === 'farm' ? 'primary' : ''}" id="fm-r-farm">🌾 Backyard Farm</button>
        <button class="px-btn ${region === 'cbd' ? 'primary' : ''}" id="fm-r-cbd">🏙️ Makati CBD</button>
        <button class="px-btn ${region === 'baguio' ? 'primary' : ''}" id="fm-r-baguio">🌲 Grand Baguio 3×</button>
        <button class="px-btn green" id="fm-ride-btn" style="margin-left:auto;">🚌 Fast Travel (₱13)</button>
      </div>
      ${region === 'town' ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;" id="fm-filters"></div>` : ''}
      <canvas id="fullmap-canvas" width="580" height="320" style="width:100%;height:auto;border:2px solid #38bdf8;border-radius:8px;cursor:crosshair;background:#0f172a;"></canvas>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:15px;color:#93c5fd;">
        <span>👆 <strong>${region === 'town' ? 'Click any building' : (region === 'baguio' ? 'Grand 3× Baguio — 10 Cordillera Landmarks!' : 'Explore District Landmarks')}</strong>${region === 'town' ? ' to set a glowing 3D GPS Waypoint + Compass!' : ''}</span>
        ${ctx.gpsPin ? `<button class="px-btn" id="fm-clear-pin">✕ Clear GPS (${ctx.gpsPin.name})</button>` : ''}
      </div>`;
      body.querySelector('#fm-r-town').addEventListener('click', () => ui.openFullMap(filter, 'town'));
      body.querySelector('#fm-r-farm').addEventListener('click', () => ui.openFullMap(filter, 'farm'));
      body.querySelector('#fm-r-cbd').addEventListener('click', () => ui.openFullMap(filter, 'cbd'));
      body.querySelector('#fm-r-baguio').addEventListener('click', () => ui.openFullMap(filter, 'baguio'));
      body.querySelector('#fm-ride-btn').addEventListener('click', () => { ui.closeModal(); ui.openVehicleTransport('Jeepney', 13); });
      const clr = body.querySelector('#fm-clear-pin');
      if (clr) clr.addEventListener('click', () => { ctx.gpsPin = null; ctx.AudioSys.sfxClick(); ui.openFullMap(filter, region); });

      if (region === 'town') {
        const fBox = body.querySelector('#fm-filters');
        filters.forEach(([fid, flbl]) => {
          const b = document.createElement('button');
          b.className = 'px-btn ' + (filter === fid ? 'blue' : '');
          b.textContent = flbl;
          b.addEventListener('click', () => ui.openFullMap(fid, 'town'));
          fBox.appendChild(b);
        });
      }

      const cv = body.querySelector('#fullmap-canvas');
      const mctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      const hitBoxes = [];
      mctx.fillStyle = (region === 'baguio' || region === 'farm') ? '#14532d' : (region === 'cbd' ? '#1e293b' : '#182235');
      mctx.fillRect(0, 0, W, H);

      if (region === 'town') {
        const toX = (wx) => ((wx - TOWN_MIN_X) / (TOWN_MAX_X - TOWN_MIN_X)) * (W - 44) + 22;
        const toY = (wz) => ((wz - TOWN_MIN_Z) / (TOWN_MAX_Z - TOWN_MIN_Z)) * (H - 44) + 22;

        mctx.strokeStyle = '#38bdf8'; mctx.lineWidth = 4; mctx.beginPath(); mctx.moveTo(12, 18); mctx.lineTo(W - 12, 18); mctx.stroke();
        mctx.fillStyle = '#38bdf8'; mctx.font = 'bold 12px monospace'; mctx.fillText('LRT-2 VIADUCT', 18, 14);

        // Maligaya Creek
        mctx.fillStyle = '#0284c7';
        mctx.fillRect(14, toY(49), W - 28, Math.max(5, toY(54) - toY(49)));

        // Full 2x Road Network
        mctx.fillStyle = '#334155';
        mctx.fillRect(14, toY(-14.8), W - 28, toY(-5.2) - toY(-14.8));
        mctx.fillRect(14, toY(20.8), W - 28, toY(29.2) - toY(20.8));
        mctx.fillRect(14, toY(56.0), W - 28, toY(64.0) - toY(56.0));
        mctx.fillRect(toX(-4.2), toY(20), toX(4.2) - toX(-4.2), toY(90) - toY(20));
        mctx.fillRect(toX(-96), toY(-10), toX(-88) - toX(-96), toY(90) - toY(-10));
        mctx.fillRect(toX(88), toY(-10), toX(96) - toX(88), toY(90) - toY(-10));

        // Plaza
        mctx.fillStyle = '#2d6a4f';
        mctx.fillRect(toX(-12), toY(2), toX(12) - toX(-12), toY(18) - toY(2));
        mctx.fillStyle = '#ffd166'; mctx.font = 'bold 11px monospace'; mctx.fillText('PLAZA MALIGAYA', toX(-11), toY(11));

        // Backyard Farm Bamboo Gate marker right beside Bahay #14
        const fx = toX(-73.8), fy = toY(-21.5);
        mctx.fillStyle = '#4ade80'; mctx.fillRect(fx - 7, fy - 7, 14, 14);
        mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.strokeRect(fx - 7, fy - 7, 14, 14);
        mctx.fillStyle = '#86efac'; mctx.font = 'bold 11px VT323, monospace'; mctx.fillText('BUKID GATE', fx - 22, fy - 9);
        hitBoxes.push({ x: fx - 9, y: fy - 9, w: 18, h: 18, loc: { name: '🌾 Backyard Farm Gate (Bukid)', x: -73.8, z: -18.5, d: 2, face: 'south' } });

        LOCATIONS.forEach(loc => {
          const match = filter === 'all' || catOf(loc.id) === filter;
          const x1 = toX(loc.x - loc.w / 2), y1 = toY(loc.z - loc.d / 2);
          const bw = Math.max(14, toX(loc.x + loc.w / 2) - x1), bh = Math.max(12, toY(loc.z + loc.d / 2) - y1);
          mctx.globalAlpha = match ? 1 : 0.22;
          mctx.fillStyle = loc.mapColor; mctx.fillRect(x1, y1, bw, bh);
          mctx.strokeStyle = (ctx.gpsPin && ctx.gpsPin.name === loc.name) ? '#38bdf8' : '#0f172a';
          mctx.lineWidth = (ctx.gpsPin && ctx.gpsPin.name === loc.name) ? 3 : 1.5;
          mctx.strokeRect(x1, y1, bw, bh);
          if (match) {
            mctx.fillStyle = '#fff'; mctx.font = 'bold 10px VT323, monospace';
            mctx.fillText(loc.sign.slice(0, 12), x1 - 4, y1 - 2);
            hitBoxes.push({ x: x1 - 4, y: y1 - 4, w: bw + 8, h: bh + 8, loc });
          }
          mctx.globalAlpha = 1;
        });

        if (ctx.world) {
          mctx.fillStyle = '#f87171';
          ctx.world.jeepMeshes.forEach(j => mctx.fillRect(toX(j.mesh.position.x) - 4, toY(j.mesh.position.z) - 2, 8, 5));
          mctx.fillStyle = '#38bdf8';
          ctx.world.trikeMeshes.forEach(t => mctx.fillRect(toX(t.mesh.position.x) - 3, toY(t.mesh.position.z) - 3, 6, 6));
        }
        if (g.sceneMode === 'town') {
          mctx.fillStyle = '#ffd166'; mctx.beginPath(); mctx.arc(toX(g.player.x), toY(g.player.z), 6, 0, Math.PI * 2); mctx.fill();
          mctx.strokeStyle = '#000'; mctx.lineWidth = 2; mctx.stroke();
        }
        if (ctx.gpsPin) {
          mctx.strokeStyle = '#38bdf8'; mctx.lineWidth = 3;
          mctx.beginPath(); mctx.arc(toX(ctx.gpsPin.x), toY(ctx.gpsPin.z), 12, 0, Math.PI * 2); mctx.stroke();
        }
      } else if (region === 'farm') {
        const toX = (wx) => ((wx + 32) / 64) * (W - 80) + 40;
        const toY = (wz) => ((wz + 26) / 52) * (H - 60) + 30;
        mctx.fillStyle = '#78350f'; mctx.fillRect(toX(-9), toY(-9.5), toX(9) - toX(-9), toY(8.5) - toY(-9.5));
        mctx.fillStyle = '#0284c7'; mctx.beginPath(); mctx.arc(toX(19), toY(-14), 24, 0, Math.PI * 2); mctx.fill();
        FARM_SPOTS.forEach(pt => {
          const px = toX(pt.x), py = toY(pt.z);
          mctx.fillStyle = pt.id === 'farm_exit' ? '#38bdf8' : '#ffd166';
          mctx.fillRect(px - 8, py - 8, 16, 16);
          mctx.fillStyle = '#fff'; mctx.font = 'bold 12px VT323, monospace';
          mctx.fillText(pt.label.slice(0, 22), px - 36, py - 11);
        });
        mctx.fillStyle = '#86efac'; mctx.font = 'bold 14px VT323, monospace';
        mctx.fillText('🌾 Enter via the Bamboo Farm Gate beside Bahay #14 or through Bahay Back Door!', 18, H - 14);
      } else if (region === 'baguio') {
        const toX = (wx) => ((wx + 68) / 136) * (W - 60) + 30;
        const toY = (wz) => ((wz + 60) / 120) * (H - 54) + 22;
        // Rolling Cordillera Mountain Ridge border
        mctx.strokeStyle = '#86efac'; mctx.lineWidth = 2; mctx.strokeRect(20, 14, W - 40, H - 42);
        // Burnham Loop, Session Road & Harrison Road
        mctx.fillStyle = '#475569';
        mctx.fillRect(toX(-26), toY(-30), toX(-18) - toX(-26), toY(26) - toY(-30));
        mctx.fillRect(toX(18), toY(-30), toX(26) - toX(18), toY(26) - toY(-30));
        mctx.fillRect(toX(-26), toY(-32), toX(26) - toX(-26), toY(-24) - toY(-32));
        mctx.fillRect(toX(-26), toY(20), toX(26) - toX(-26), toY(28) - toY(20));
        mctx.fillRect(toX(-4), toY(-50), toX(4) - toX(-4), toY(54) - toY(-50));
        // Expanded Burnham Lagoon
        mctx.fillStyle = '#0284c7';
        mctx.beginPath(); mctx.arc(toX(0), toY(-6), 34, 0, Math.PI * 2); mctx.fill();
        mctx.fillStyle = '#bae6fd'; mctx.font = 'bold 11px monospace'; mctx.fillText('BURNHAM', toX(-10), toY(-4));
        BAGUIO_SPOTS.forEach(pt => {
          const px = toX(pt.x), py = toY(pt.z);
          mctx.fillStyle = pt.id === 'bag_bus' ? '#38bdf8' : (pt.id === 'bag_cathedral' ? '#f472b6' : '#ffd166');
          mctx.fillRect(px - 7, py - 7, 14, 14);
          mctx.strokeStyle = '#0f172a'; mctx.lineWidth = 1.5; mctx.strokeRect(px - 7, py - 7, 14, 14);
          mctx.fillStyle = '#fff'; mctx.font = 'bold 12px VT323, monospace';
          const shortTitle = pt.label.split('—')[0].replace(/^[^\s]+\s*/, '').trim().slice(0, 20);
          mctx.fillText(shortTitle, Math.max(24, Math.min(W - 125, px - 34)), py - 10);
        });
        if (g.sceneMode === 'baguio') {
          mctx.fillStyle = '#ffd166'; mctx.beginPath(); mctx.arc(toX(g.player.x), toY(g.player.z), 6, 0, Math.PI * 2); mctx.fill();
          mctx.strokeStyle = '#000'; mctx.lineWidth = 2; mctx.stroke();
        }
        mctx.fillStyle = '#fde68a'; mctx.font = 'bold 14px VT323, monospace';
        mctx.fillText('🌲 Grand 3× Baguio: Burnham, Session Rd, Cathedral, Mines View, Wright Park & Camp John Hay!', 18, H - 10);
      } else {
        const pts = CBD_SPOTS;
        const toX = (wx) => ((wx + 26) / 52) * (W - 80) + 40;
        const toY = (wz) => ((wz + 22) / 44) * (H - 60) + 30;
        pts.forEach(pt => {
          const px = toX(pt.x), py = toY(pt.z);
          mctx.fillStyle = '#ffd166'; mctx.fillRect(px - 10, py - 10, 20, 20);
          mctx.fillStyle = '#fff'; mctx.font = 'bold 14px VT323, monospace'; mctx.fillText(pt.label.slice(0, 24), px - 38, py - 14);
        });
        mctx.fillStyle = '#93c5fd'; mctx.font = 'bold 15px VT323, monospace';
        mctx.fillText('🚆 Ride LRT-2 at Maligaya Station (₱25) to visit Makati CBD & your Makati Franchise!', 18, H - 14);
      }

      cv.addEventListener('click', (ev) => {
        if (region !== 'town') return;
        const rect = cv.getBoundingClientRect();
        const mx = (ev.clientX - rect.left) * (W / rect.width), my = (ev.clientY - rect.top) * (H / rect.height);
        for (const hb of hitBoxes) {
          if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
            const doorZ = hb.loc.z + (hb.loc.face === 'south' ? hb.loc.d / 2 + 2.2 : -(hb.loc.d / 2 + 2.2));
            ctx.gpsPin = { name: hb.loc.name, x: hb.loc.x, z: doorZ };
            ctx.AudioSys.sfxGood();
            ui.addToast(`📍 GPS Pinned: ${hb.loc.name}! Follow the top compass & cyan beam!`, 'gold');
            ui.closeModal();
            return;
          }
        }
      });
    });
  };

  ui.openControlsSheet = () => {
    ui.openModal('❓ CONTROLS & SHORTCUTS CHEAT-SHEET', (body) => {
      const rows = [
        ['W / A / S / D or Arrows', 'Walk / Ride (Camera-Relative)'],
        ['Q / E or Mouse Drag', 'Rotate 360° Camera Orbit'],
        ['F or Enter', 'Interact / Hail Jeepney & Trike'],
        ['Space', 'Jump / Mini-Game Action'],
        ['Tab', '⚡ GTA Radial Quick-Wheel'],
        ['H', '👁️ Toggle Zen / Screenshot HUD'],
        ['V / C', 'First-Person POV / Cycle 4 Cameras'],
        ['O', '📸 3D Photo Mode (Filters + PNG)'],
        ['G', '⚙️ Graphics, Quality, Audio & Fireworks'],
        ['P / K / I / J', 'Phone OS / Skills / Bag / Story'],
        ['M / R / F5', 'Full GPS Map / Mount Bike / Save'],
        ['Esc', '☰ Game Menu (Restart & Creative Mode)']
      ];
      body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">${rows.map(([k, d]) =>
        `<div class="item-row" style="padding:7px 9px;"><div class="item-info"><div class="item-name" style="font-size:15px;color:#ffd166;">${k}</div><div class="item-desc" style="font-size:14px;">${d}</div></div></div>`
      ).join('')}</div>`;
    });
  };

  ui.openGameMenu = () => {
    const g = ctx.game;
    ui.openModal('☰ GAME MENU — PAUSE, CONTROLS & CREATIVE MODE', (body) => {
      const cr = !!g.creativeMode;
      const isDpad = ctx.mobileControlMode === 'dpad';
      body.innerHTML = `<div class="item-list">
        <div class="item-row">
          <div class="item-info">
            <div class="item-name">📱 Touch Controls: <strong style="color:#38bdf8;">${isDpad ? 'Classic D-Pad' : '360° Smooth Joystick'}</strong></div>
            <div class="item-desc">Switch mobile left-thumb movement between smooth 360° analog stick and classic D-Pad!</div>
          </div>
          <button class="px-btn blue" id="gm-mob-ctrl">${isDpad ? '🕹️ USE JOYSTICK' : '➕ USE D-PAD'}</button>
        </div>
        <div class="item-row" style="border:2px solid ${cr ? '#ffd166' : '#334155'};">
          <div class="item-info">
            <div class="item-name">✨ Creative Mode: <strong style="color:${cr ? '#4ade80' : '#94a3b8'};">${cr ? 'ON (Infinite Stats & Cheats)' : 'OFF'}</strong></div>
            <div class="item-desc">Locks Hunger/Energy/Mood at 100% and unlocks instant cash, time, weather &amp; endgame tools!</div>
          </div>
          <button class="px-btn ${cr ? 'green' : 'primary'}" id="gm-creative">${cr ? 'TURN OFF' : 'ENABLE'}</button>
        </div>
        ${cr ? `<div class="item-row" style="flex-direction:column;align-items:stretch;gap:8px;background:rgba(30,58,138,0.35);">
          <div class="item-name" style="color:#ffd166;">🛠️ Creative Mode Toolkit</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="px-btn green" id="cr-cash">+₱10,000 Cash</button>
            <button class="px-btn blue" id="cr-study">📚 Study 100%</button>
            <button class="px-btn purple" id="cr-sp">⭐ +10 Skill Pts</button>
            <button class="px-btn primary" id="cr-unlock">🚙 All Rides, Shovel &amp; Gear</button>
            <button class="px-btn green" id="cr-master">🎖️ Master Plan &amp; 3F Mansion</button>
            <button class="px-btn green" id="cr-farm-max">🏡 Max Farm &amp; Kuya Enteng</button>
            <button class="px-btn blue" id="cr-farm-grow">🌾 Instant Grow Farm</button>
            <button class="px-btn purple" id="cr-fest">🎉 Cycle Festival</button>
            <button class="px-btn blue" id="cr-baguio">🌲 Grand Baguio 3×</button>
            <button class="px-btn" id="cr-dawn">🌅 Dawn</button>
            <button class="px-btn" id="cr-noon">☀️ Noon</button>
            <button class="px-btn" id="cr-sunset">🌇 Sunset</button>
            <button class="px-btn" id="cr-night">🌙 Night</button>
            <button class="px-btn" id="cr-wx">🌦️ Cycle Weather</button>
          </div>
        </div>` : ''}
        <div class="item-row">
          <div class="item-info"><div class="item-name">💾 Save / Load Progress</div><div class="item-desc">3 Save Slots + Export/Import Save Code</div></div>
          <button class="px-btn purple" id="gm-save">OPEN</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">❓ Controls Cheat-Sheet</div><div class="item-desc">View all keyboard &amp; touch shortcuts</div></div>
          <button class="px-btn" id="gm-help">VIEW</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🔄 Restart Day 1</div><div class="item-desc">Start a fresh Day 1 run in your current mode</div></div>
          <button class="px-btn primary" id="gm-restart">RESTART</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🏠 Return to Title Screen</div><div class="item-desc">Switch between Story, Sandbox, or Difficulty</div></div>
          <button class="px-btn" id="gm-title">TITLE</button>
        </div>
      </div>`;

      body.querySelector('#gm-mob-ctrl').addEventListener('click', () => {
        ctx.mobileControlMode = ctx.mobileControlMode === 'dpad' ? 'joystick' : 'dpad';
        ui.syncMobileControlMode();
        saveGfxPrefs();
        ctx.AudioSys.sfxClick();
        ui.addToast(`📱 Mobile Controls: ${ctx.mobileControlMode === 'dpad' ? 'Classic D-Pad' : '360° Smooth Joystick'}!`, 'gold');
        ui.openGameMenu();
      });

      body.querySelector('#gm-creative').addEventListener('click', () => {
        g.creativeMode = !g.creativeMode;
        if (g.creativeMode) {
          g.hunger = 100; g.energy = 100; g.mood = 100;
          ctx.AudioSys.sfxGood();
          ui.showMessengerPopup('✨', 'Creative Mode', 'Infinite stats & Creative Toolkit unlocked! Enjoy Maligaya Crossing!');
        } else { ctx.AudioSys.sfxClick(); ui.addToast('Creative Mode turned OFF.', ''); }
        saveGame(); ui.updateHUD(); ui.openGameMenu();
      });
      if (cr) {
        body.querySelector('#cr-cash').addEventListener('click', () => { g.money += 10000; ctx.AudioSys.sfxCoin(); ui.addToast('✨ +₱10,000 added!', 'gold'); ui.updateHUD(); });
        body.querySelector('#cr-study').addEventListener('click', () => { g.study = 100; ctx.AudioSys.sfxGood(); ui.addToast('📚 Study maxed to 100%!', 'gold'); ui.updateHUD(); });
        body.querySelector('#cr-sp').addEventListener('click', () => { g.skillPoints += 10; ctx.AudioSys.sfxGood(); ui.addToast('⭐ +10 Skill Points!', 'gold'); ui.updateHUD(); });
        body.querySelector('#cr-unlock').addEventListener('click', () => {
          g.rides.bmx = true; g.rides.ebike = true; g.rides.vespa = true; g.rides.ownerjeep = true;
          if (g.sceneMode === 'town' || g.sceneMode === 'baguio') g.riding = 'ownerjeep';
          Object.keys(OUTFITS).forEach(k => g.ownedOutfits[k] = true);
          Object.keys(g.gear).forEach(k => g.gear[k] = true);
          ctx.world.syncRideMesh(); ctx.AudioSys.sfxGood(); ui.addToast('🚙 Unlocked Owner-Type Jeep, Vespa, BMX, E-Bike, Shovel, Outfits & Gear!', 'gold');
        });
        body.querySelector('#cr-master').addEventListener('click', () => {
          g.kapitanWon = true;
          MASTER_PLAN_PROJECTS.forEach(p => { g.masterPlan[p.id] = true; });
          g.townProj = { solar: true, garden: true, court: true };
          g.homeReno = { bed: true, aircon: true, pc: true, tv: true, secondFloor: true, thirdFloor: true, garage: true };
          HOME_DECOR_ITEMS.forEach(d => { g.homeDecor[d.id] = true; });
          g.business.level = 3; g.business.cbdBranch = true; g.business.baguioBranch = true; g.business.autoStaff = true;
          ctx.world.syncTownUpgrades(); ctx.world.syncBahayRenoMeshes();
          saveGame(); ui.updateHUD(); ctx.AudioSys.sfxGood();
          ui.addToast('🎖️ Unlocked Kapitan Master Plan, 3-Story Mansion, Interior Decor & Franchise Empire!', 'gold');
        });
        body.querySelector('#cr-farm-max').addEventListener('click', () => {
          const f = g.farm;
          f.upgrades = { coop: true, pigpen: true, pond: true, pasture: true, expandedPlots: true, sprinklers: true, greenhouse: true, helperHired: true, waterCanLv: 3 };
          YARD_DECOR_ITEMS.forEach(yd => { f.yardDecor[yd.id] = true; });
          const treeKeys = Object.keys(FRUIT_TREES);
          f.trees.forEach((tr, i) => { tr.type = treeKeys[i % treeKeys.length]; tr.age = 5; tr.hasFruit = true; recordAlmanac('trees', tr.type); });
          const ensureAnimal = (type, name) => {
            if (!f.animals.some(a => a.type === type)) {
              f.animals.push({ id: f.nextAnimalId++, type, name, age: 4, fed: true, petted: true, ready: true, hearts: 4 });
              recordAlmanac('animals', type);
            }
          };
          ensureAnimal('manok', 'Tilaok'); ensureAnimal('baboy', 'Biik'); ensureAnimal('itik', 'Kwak');
          ensureAnimal('kambing', 'Meee'); ensureAnimal('kalabaw', 'Kaloy');
          const cropKeys = Object.keys(CROPS);
          f.plots.forEach((pl, i) => {
            if (!pl.crop) { pl.crop = cropKeys[i % cropKeys.length]; pl.age = CROPS[pl.crop].growDays; pl.watered = true; pl.star = i % 3 === 0; }
          });
          if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
          saveGame(); ctx.AudioSys.sfxGood(); ui.addToast('🏡 Maxed Backyard Farm, Kuya Enteng Helper, Mythic Crops, Animals & Decor!', 'gold');
        });
        body.querySelector('#cr-farm-grow').addEventListener('click', () => {
          const f = g.farm;
          f.plots.forEach(pl => { if (pl.crop && CROPS[pl.crop]) { pl.age = CROPS[pl.crop].growDays; pl.watered = true; pl.star = true; } });
          f.trees.forEach(tr => { if (tr.type && FRUIT_TREES[tr.type]) { tr.age = FRUIT_TREES[tr.type].growDays; tr.hasFruit = true; } });
          f.animals.forEach(a => { a.age = Math.max(a.age, 4); a.ready = true; a.fed = true; });
          if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
          saveGame(); ctx.AudioSys.sfxGood(); ui.addToast('🌾 Instantly ripened all Farm Crops, Orchard Trees & Livestock!', 'gold');
        });
        body.querySelector('#cr-fest').addEventListener('click', () => {
          const cycle = [null, 'panagbenga', 'lanterns', 'bagsakan', 'pasko'];
          const next = cycle[(cycle.indexOf(g.festivalOverride || null) + 1) % cycle.length];
          g.festivalOverride = next;
          if (next === 'lanterns' || next === 'pasko') g.timeMin = 19.5 * 60;
          else if (next === 'panagbenga' || next === 'bagsakan') g.timeMin = 10.5 * 60;
          saveGame(); ui.updateHUD(); ctx.AudioSys.sfxGood();
          const f = ui.getActiveFest();
          ui.addToast(f ? `🎉 Festival LIVE: ${f.name}` : '📅 Festival returned to normal calendar!', 'gold');
        });
        body.querySelector('#cr-baguio').addEventListener('click', () => {
          ui.closeModal();
          ui.transitionScene('baguio', 0, 48, '🌲 Welcome to Grand 3× Baguio City!');
        });
        body.querySelector('#cr-dawn').addEventListener('click', () => { g.timeMin = 6.5 * 60; ctx.AudioSys.sfxClick(); ui.updateHUD(); });
        body.querySelector('#cr-noon').addEventListener('click', () => { g.timeMin = 12 * 60; ctx.AudioSys.sfxClick(); ui.updateHUD(); });
        body.querySelector('#cr-sunset').addEventListener('click', () => { g.timeMin = 17.0 * 60; ctx.AudioSys.sfxClick(); ui.updateHUD(); });
        body.querySelector('#cr-night').addEventListener('click', () => { g.timeMin = 20 * 60; ctx.AudioSys.sfxClick(); ui.updateHUD(); });
        body.querySelector('#cr-wx').addEventListener('click', () => {
          const ws = ['sunny', 'rain', 'typhoon', 'brownout'];
          g.weather = ws[(ws.indexOf(g.weather) + 1) % 4];
          ctx.AudioSys.sfxClick(); ui.addToast(`🌦️ Weather: ${g.weather.toUpperCase()}`, 'gold'); ui.updateHUD();
        });
      }
      body.querySelector('#gm-save').addEventListener('click', () => { ui.closeModal(); ui.openSaveManager(); });
      body.querySelector('#gm-help').addEventListener('click', () => { ui.closeModal(); ui.openControlsSheet(); });
      body.querySelector('#gm-restart').addEventListener('click', () => {
        ctx.game = defaultState(g.mode, g.difficulty);
        ctx.game.started = true;
        ctx.displayedMoney = ctx.game.money;
        ctx.lastTrackedMoney = ctx.game.money;
        ctx.gpsPin = null;
        resetPlayerAccessories();
        ctx.world.particles.clearAll();
        ctx.world.syncSceneMode(); ctx.world.syncRideMesh(); ctx.world.syncBahayRenoMeshes();
        ctx.world.syncTownUpgrades(); ctx.world.applyPlayerOutfit(); ctx.world.spawnDailyCollectibles();
        if (ctx.world.syncPetAccessories) ctx.world.syncPetAccessories();
        if (ctx.world.spawnDailyDigSpots) ctx.world.spawnDailyDigSpots();
        if (ctx.world.syncFarmMeshes) ctx.world.syncFarmMeshes();
        if (ctx.world.syncMuseumMeshes) ctx.world.syncMuseumMeshes();
        ui.closeModal(); ui.updateHUD(); ctx.AudioSys.sfxGood();
        ui.addToast('🔄 Fresh Day 1 started! Kaya natin to, Jun-Jun!', 'gold');
      });
      body.querySelector('#gm-title').addEventListener('click', () => {
        ui.closeModal();
        ctx.game.started = false;
        ctx.game.paused = false;
        ctx.gpsPin = null;
        document.body.classList.add('on-title');
        document.getElementById('title-screen').style.display = 'flex';
      });
    });
  };

  ui.showEndOfDaySummary = (info) => {
    const g = ctx.game;
    const net = info.income - info.expense;
    const wxMap = { sunny: '☀️ Maaraw (Clear)', rain: '🌧️ Maulan (Bring Payong!)', typhoon: '🌀 TYPHOON SIGNAL #2!', brownout: '🕯️ Scheduled Brownout' };
    ui.openModal(`🌙 DAY ${info.prevDay} SUMMARY — DAILY REPORT CARD`, (body) => {
      body.innerHTML = `<div style="text-align:center;margin-bottom:8px;">
        <div class="px-font" style="font-size:11px;color:#ffd166;">${info.collapsed ? '🏥 EXHAUSTED — RESTED AT CLINIC' : '🛏️ GOOD NIGHT, JUN-JUN!'}</div>
      </div>
      <div class="eod-grid">
        <div class="eod-stat"><div class="eod-k">💰 Cash Earned Today</div><div class="eod-v" style="color:#4ade80;">+₱${info.income.toLocaleString()}</div></div>
        <div class="eod-stat"><div class="eod-k">🛒 Cash Spent Today</div><div class="eod-v" style="color:#f87171;">-₱${info.expense.toLocaleString()}</div></div>
        <div class="eod-stat"><div class="eod-k">📈 Net Savings</div><div class="eod-v" style="color:${net >= 0 ? '#38d9a9' : '#f87171'};">${net >= 0 ? '+' : ''}₱${net.toLocaleString()}</div></div>
        <div class="eod-stat"><div class="eod-k">📚 Study Progress</div><div class="eod-v" style="color:#60a5fa;">${Math.round(g.study)}% (${info.studyGain >= 0 ? '+' : ''}${info.studyGain}%)</div></div>
        <div class="eod-stat"><div class="eod-k">✨ Karma Shift</div><div class="eod-v">${g.karma >= 0 ? '+' : ''}${g.karma} (${info.karmaGain >= 0 ? '+' : ''}${info.karmaGain})</div></div>
        <div class="eod-stat"><div class="eod-k">🧋 Business Profit</div><div class="eod-v" style="color:#ffd166;">+₱${info.bizEarned.toLocaleString()}</div></div>
      </div>
      <div class="item-row" style="margin-top:8px;background:rgba(30,58,138,0.4);border-color:#38bdf8;">
        <div class="item-info">
          <div class="item-name">🌤️ Day ${g.day} Forecast: ${wxMap[g.weather] || '☀️ Maaraw'}</div>
          <div class="item-desc">📈 Palengke Market: ${g.market.label}</div>
        </div>
      </div>
      <div style="text-align:center;margin-top:12px;">
        <button class="px-btn green" id="eod-wake" style="font-size:12px;padding:10px 22px;">☀️ WAKE UP — START DAY ${g.day}!</button>
      </div>`;
      body.querySelector('#eod-wake').addEventListener('click', () => { ctx.AudioSys.sfxGood(); ui.closeModal(); });
    }, false);
  };

  ui.openGfxPanel = () => {
    const gs = ctx.gfxSettings;
    ui.openModal('⚙️ GRAPHICS, QUALITY & AUDIO MIXER', (body) => {
      const presets = [
        { id: 'vibrant', label: '🌈 Vibrant Manila' },
        { id: 'crisp',   label: '☀️ Crisp Daylight' },
        { id: 'sunset',  label: '🌅 Warm Sunset' },
        { id: 'retro',   label: '📺 Classic Retro' }
      ];
      body.innerHTML = `<div class="item-list">
        <div class="item-row" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div class="item-name">⚡ Performance Quality Preset</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="gfx-quality"></div>
        </div>
        <div class="item-row" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div class="item-name">🎨 Color Grading Preset</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="gfx-presets"></div>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🎵 Music Volume: <span id="gfx-mvol-val">${Math.round(ctx.AudioSys.musicVol * 100)}%</span></div><div class="item-desc">Warm Rondalla, Lo-Fi Night &amp; Mall soundtrack</div></div>
          <input type="range" id="gfx-mvol" min="0" max="100" value="${Math.round(ctx.AudioSys.musicVol * 100)}" style="width:140px;accent-color:#38d9a9;">
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🔊 SFX Volume: <span id="gfx-svol-val">${Math.round(ctx.AudioSys.sfxVol * 100)}%</span></div><div class="item-desc">Coins, jeepney horns, rain, rooster, fireworks &amp; clicks</div></div>
          <input type="range" id="gfx-svol" min="0" max="100" value="${Math.round(ctx.AudioSys.sfxVol * 100)}" style="width:140px;accent-color:#ffd166;">
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">📐 UI / HUD Scale</div><div class="item-desc">Adjust HUD size for laptop or tablet screens</div></div>
          <div style="display:flex;gap:4px;">
            <button class="px-btn ${gs.uiScale === 'compact' ? 'primary' : ''}" id="gfx-u-sm">85%</button>
            <button class="px-btn ${gs.uiScale === 'normal' ? 'primary' : ''}" id="gfx-u-md">100%</button>
            <button class="px-btn ${gs.uiScale === 'large' ? 'primary' : ''}" id="gfx-u-lg">115%</button>
          </div>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🔭 Camera FOV: <span id="gfx-fov-val">${gs.fov}°</span></div><div class="item-desc">Wider FOV = cinematic street view</div></div>
          <input type="range" id="gfx-fov" min="42" max="68" value="${gs.fov}" style="width:140px;accent-color:#ffd166;">
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🌫️ Atmospheric Horizon Fog</div><div class="item-desc">Tropical depth haze</div></div>
          <button class="px-btn ${gs.fog ? 'green' : ''}" id="gfx-fog">${gs.fog ? 'ON' : 'OFF'}</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">✨ Sky, Fireworks &amp; Particle VFX</div><div class="item-desc">Pooled zero-lag fireworks, shooting stars &amp; steam</div></div>
          <button class="px-btn ${gs.vfx ? 'green' : ''}" id="gfx-vfx">${gs.vfx ? 'ON' : 'OFF'}</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🌅 Golden Cinema Glow &amp; Vignette</div><div class="item-desc">Warm Ghibli-inspired sunset atmosphere</div></div>
          <button class="px-btn ${gs.cinemaGlow ? 'green' : ''}" id="gfx-cg">${gs.cinemaGlow ? 'ON' : 'OFF'}</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🎆 Fiesta Fireworks Show!</div><div class="item-desc">Launch colorful 3D fireworks above Plaza Maligaya</div></div>
          <button class="px-btn primary" id="gfx-fw">🎆 LAUNCH!</button>
        </div>
      </div>`;

      const qBox = body.querySelector('#gfx-quality');
      Object.entries(QUALITY_PRESETS).forEach(([qid, qmeta]) => {
        const bt = document.createElement('button');
        bt.className = 'px-btn ' + (gs.quality === qid ? 'green' : '');
        bt.textContent = qmeta.label;
        bt.addEventListener('click', () => {
          ctx.AudioSys.sfxClick();
          gs.quality = qid;
          gs.shadows = qmeta.shadows;
          gs.vfx = qmeta.vfx;
          ui.applyGfxSettings();
          ui.openGfxPanel();
        });
        qBox.appendChild(bt);
      });

      const pBox = body.querySelector('#gfx-presets');
      presets.forEach(pr => {
        const bt = document.createElement('button');
        bt.className = 'px-btn ' + (gs.preset === pr.id ? 'primary' : '');
        bt.textContent = pr.label;
        bt.addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.preset = pr.id; ui.applyGfxSettings(); ui.openGfxPanel(); });
        pBox.appendChild(bt);
      });

      body.querySelector('#gfx-mvol').addEventListener('input', (e) => {
        ctx.AudioSys.init(); ctx.AudioSys.enabled = true; ctx.AudioSys.syncButton();
        ctx.AudioSys.musicVol = Number(e.target.value) / 100;
        body.querySelector('#gfx-mvol-val').textContent = e.target.value + '%';
        saveGfxPrefs();
      });
      body.querySelector('#gfx-svol').addEventListener('input', (e) => {
        ctx.AudioSys.init(); ctx.AudioSys.enabled = true; ctx.AudioSys.syncButton();
        ctx.AudioSys.sfxVol = Number(e.target.value) / 100;
        body.querySelector('#gfx-svol-val').textContent = e.target.value + '%';
        ctx.AudioSys.updateRainAmbience(ctx.game.weather === 'rain' || ctx.game.weather === 'typhoon');
        saveGfxPrefs();
      });
      body.querySelector('#gfx-u-sm').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.uiScale = 'compact'; ui.applyGfxSettings(); ui.openGfxPanel(); });
      body.querySelector('#gfx-u-md').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.uiScale = 'normal'; ui.applyGfxSettings(); ui.openGfxPanel(); });
      body.querySelector('#gfx-u-lg').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.uiScale = 'large'; ui.applyGfxSettings(); ui.openGfxPanel(); });
      body.querySelector('#gfx-fov').addEventListener('input', (e) => {
        gs.fov = Number(e.target.value);
        body.querySelector('#gfx-fov-val').textContent = gs.fov + '°';
        ui.applyGfxSettings();
      });
      body.querySelector('#gfx-fog').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.fog = !gs.fog; ui.applyGfxSettings(); ui.openGfxPanel(); });
      body.querySelector('#gfx-vfx').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.vfx = !gs.vfx; saveGfxPrefs(); ui.openGfxPanel(); });
      body.querySelector('#gfx-cg').addEventListener('click', () => { ctx.AudioSys.sfxClick(); gs.cinemaGlow = !gs.cinemaGlow; ui.applyGfxSettings(); ui.openGfxPanel(); });
      body.querySelector('#gfx-fw').addEventListener('click', () => {
        ui.closeModal();
        if (ctx.game.sceneMode !== 'town') { ui.addToast('🎆 Go to Barangay Maligaya Plaza to watch the 3D fireworks!', 'gold'); return; }
        ctx.world.triggerFireworksShow(5);
        ui.addToast('🎆 FIESTA FIREWORKS LAUNCHED OVER PLAZA MALIGAYA!', 'gold');
      });
    });
  };

  return ui;
}
