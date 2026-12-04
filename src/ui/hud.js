// =========================================================================
// HUD, RESPONSIVE NON-OVERLAPPING LAYOUT, MINIMAP, GPS MAP, RADIAL & GFX
// =========================================================================

import {
  TOWN_MIN_X, TOWN_MAX_X, TOWN_MIN_Z, TOWN_MAX_Z,
  DAYS, CAREERS, OUTFITS, LOCATIONS, MALL_STALLS, BAHAY_SPOTS,
  CAMPUS_SPOTS, CHURCH_SPOTS, CBD_SPOTS, BAGUIO_SPOTS, FARM_SPOTS, MUSEUM_SPOTS,
  CROPS, FRUIT_TREES, YARD_DECOR_ITEMS, QUALITY_PRESETS,
  MASTER_PLAN_PROJECTS, HOME_DECOR_ITEMS, getActiveFestival,
  TODA_STOPS, MED_MISSION_STOPS, STORY_ACTS, RANDOM_BUBBLE_QUESTS, QUIZ_BANK
} from '../data.js';
import {
  ctx, defaultState, formatTime, saveGame, saveGfxPrefs, resetPlayerAccessories, recordAlmanac,
  countMuseumDonations, gainXP, clamp
} from '../state.js';
import { bumpModalSession, cleanupModalResources, startNpcPortraitLoop } from './vignettes.js';
import { RIVER_BRIDGES, ROTONDA_CENTER, CURVED_ROAD_SPLINES, getRiverCenterZ } from '../world/riverMath.js';
import { getActiveRoutineSummary } from '../world/ambientRoutines.js';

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

  // Parse stat/cash/time/karma effects from any modal option row (supports data-fx JSON or automatic text parsing!)
  function parseRowEffects(row) {
    const fx = { hunger: 0, energy: 0, mood: 0, study: 0, cash: 0, karma: 0, hearts: 0, xp: 0, time: '', fullHunger: false, fullEnergy: false, fullMood: false };
    if (row.dataset.fx) {
      try { Object.assign(fx, JSON.parse(row.dataset.fx)); } catch (_) {}
    }
    const nameEl = row.querySelector('.item-name');
    const descEl = row.querySelector('.item-desc');
    const btnEl = row.querySelector('button');
    const txt = `${nameEl ? nameEl.textContent : ''} ${descEl ? descEl.textContent : ''}`;
    const btnTxt = btnEl ? btnEl.textContent.trim() : '';

    const numMatch = (re) => { const m = txt.match(re); return m ? parseInt(m[1], 10) : 0; };
    if (!fx.hunger) fx.hunger = numMatch(/([+-]\d+)\s*Gutom/i);
    if (!fx.energy) fx.energy = numMatch(/([+-]\d+)\s*Lakas/i);
    if (!fx.mood)   fx.mood   = numMatch(/([+-]\d+)\s*Saya/i);
    if (!fx.study)  fx.study  = numMatch(/([+-]\d+)%?\s*Aral/i);
    if (!fx.karma)  fx.karma  = numMatch(/([+-]\d+)\s*Karma/i);
    if (!fx.xp)     fx.xp     = numMatch(/([+-]\d+)\s*XP/i);
    if (!fx.hearts) fx.hearts = numMatch(/\+(\d+)\s*(?:[A-Za-z ]*\s)?Heart/i);

    if (/100%\s*(?:Gutom|Full)/i.test(txt)) { fx.fullHunger = true; fx.hunger = Math.max(fx.hunger, 100 - Math.round(ctx.game.hunger)); }
    if (/100%\s*Lakas/i.test(txt)) { fx.fullEnergy = true; fx.energy = Math.max(fx.energy, 100 - Math.round(ctx.game.energy)); }
    if (/100%\s*(?:Gutom\/)?Saya/i.test(txt)) { fx.fullMood = true; fx.mood = Math.max(fx.mood, 100 - Math.round(ctx.game.mood)); }

    if (!fx.time) {
      const tm = txt.match(/(\d+\s*(?:mins?|hrs?))/i);
      if (tm) fx.time = tm[1];
    }
    if (!fx.cash) {
      const earnM = (txt + ' ' + btnTxt).match(/(?:Earn|Win|SELL|CLAIM|DELIVER|\+)\s*\+?₱([\d,]+)/i);
      const buyBtnM = btnTxt.match(/^(?:BUY|RIDE|TOSS|PLAY|ENROLL|RENT|TICKETS|TAWAD|BET|PAY|HIRAM|₱)?\s*₱([\d,]+)/i);
      const costTxtM = txt.match(/\(₱([\d,]+)\)/);
      if (earnM && !/BUY|RIDE|TOSS|BET|COST|PAY|RENT/i.test(btnTxt)) {
        fx.cash = parseInt(earnM[1].replace(/,/g, ''), 10);
      } else if (buyBtnM && !btnTxt.includes('+₱') && !/SELL|CLAIM|DELIVER/i.test(btnTxt)) {
        fx.cash = -parseInt(buyBtnM[1].replace(/,/g, ''), 10);
      } else if (costTxtM && !/\+₱/.test(txt)) {
        fx.cash = -parseInt(costTxtM[1].replace(/,/g, ''), 10);
      }
      if (ctx.game && ctx.game.creativeMode && fx.cash < 0 && !/PAY|DEPOSIT/i.test(btnTxt)) fx.cash = 0;
    }
    fx.hasAny = !!(fx.hunger || fx.energy || fx.mood || fx.study || fx.cash || fx.karma || fx.hearts || fx.xp || fx.time);
    fx.title = nameEl ? nameEl.textContent.trim() : 'Selected Option';
    return fx;
  }

  function updateModalPreviewPanel(fx) {
    const g = ctx.game;
    if (!g) return;
    const titleEl = document.getElementById('mp-item-title');
    const cashVal = document.getElementById('mp-cash-val');
    const cashDelta = document.getElementById('mp-cash-delta');
    const extras = document.getElementById('mp-extras');
    if (!titleEl || !cashVal) return;

    titleEl.textContent = fx ? fx.title : 'Hover any option to preview its exact effect on your meters!';
    const curCash = Math.round(g.money);
    cashVal.textContent = `₱${curCash.toLocaleString()}`;
    if (fx && fx.cash) {
      const nextCash = Math.max(0, curCash + fx.cash);
      cashDelta.className = 'mp-delta ' + (fx.cash > 0 ? 'pos' : 'neg');
      cashDelta.textContent = `${fx.cash > 0 ? '+' : '-'}₱${Math.abs(fx.cash).toLocaleString()} → ₱${nextCash.toLocaleString()}`;
    } else {
      cashDelta.className = 'mp-delta';
      cashDelta.textContent = '';
    }

    const stats = [
      { k: 'hunger', cur: Math.round(g.hunger), d: fx ? fx.hunger : 0, suf: '' },
      { k: 'energy', cur: Math.round(g.energy), d: fx ? fx.energy : 0, suf: '' },
      { k: 'mood',   cur: Math.round(g.mood),   d: fx ? fx.mood   : 0, suf: '' },
      { k: 'study',  cur: Math.round(g.study),  d: fx ? fx.study  : 0, suf: '%' }
    ];
    stats.forEach(s => {
      const row = document.querySelector(`.mp-bar-row[data-stat="${s.k}"]`);
      const numEl = document.getElementById(`mp-v-${s.k}`);
      const baseEl = document.getElementById(`mp-b-${s.k}`);
      const delEl = document.getElementById(`mp-d-${s.k}`);
      if (!row || !numEl || !baseEl || !delEl) return;
      const next = Math.max(0, Math.min(100, s.cur + s.d));
      row.classList.remove('hl-pos', 'hl-neg');
      delEl.className = 'mp-fill-delta';
      if (s.d > 0) {
        row.classList.add('hl-pos');
        baseEl.style.width = s.cur + '%';
        delEl.classList.add('pos');
        delEl.style.left = s.cur + '%';
        delEl.style.width = Math.max(2, next - s.cur) + '%';
        numEl.innerHTML = `${s.cur}${s.suf} <span style="color:#4ade80;">→ ${next}${s.suf} (+${s.d})</span>`;
      } else if (s.d < 0) {
        row.classList.add('hl-neg');
        baseEl.style.width = next + '%';
        delEl.classList.add('neg');
        delEl.style.left = next + '%';
        delEl.style.width = Math.max(2, s.cur - next) + '%';
        numEl.innerHTML = `${s.cur}${s.suf} <span style="color:#fb7185;">→ ${next}${s.suf} (${s.d})</span>`;
      } else {
        baseEl.style.width = s.cur + '%';
        delEl.style.width = '0%';
        numEl.textContent = `${s.cur}${s.suf}`;
      }
    });

    if (extras) {
      extras.innerHTML = '';
      if (fx) {
        const badges = [];
        if (fx.karma) badges.push(`<span class="fx-chip meta">✨ ${fx.karma > 0 ? '+' : ''}${fx.karma} Karma</span>`);
        if (fx.hearts) badges.push(`<span class="fx-chip mood">❤️ +${fx.hearts} Heart</span>`);
        if (fx.xp) badges.push(`<span class="fx-chip study">⭐ +${fx.xp} XP</span>`);
        if (fx.time) badges.push(`<span class="fx-chip time">⏰ ${fx.time}</span>`);
        extras.innerHTML = badges.join('');
      }
    }
  }

  function enhanceModalWithEffectPreview(body) {
    const shell = document.getElementById('modal-shell');
    if (!shell) return;
    const rows = Array.from(body.querySelectorAll('.item-row'));
    let anyStatPreview = false;
    let firstFx = null;

    rows.forEach(row => {
      const fx = parseRowEffects(row);
      if (!fx.hasAny) return;
      const hasMeter = !!(fx.hunger || fx.energy || fx.mood || fx.study || fx.cash);
      if (hasMeter) {
        anyStatPreview = true;
        if (!firstFx) firstFx = fx;
      }
      const info = row.querySelector('.item-info');
      if (info && !info.querySelector('.fx-chips')) {
        const chips = [];
        if (fx.hunger) chips.push(`<span class="fx-chip hunger">🍚 ${fx.hunger > 0 ? '+' : ''}${fx.hunger} Gutom</span>`);
        if (fx.energy) chips.push(`<span class="fx-chip ${fx.energy > 0 ? 'energy-pos' : 'energy-neg'}">⚡ ${fx.energy > 0 ? '+' : ''}${fx.energy} Lakas</span>`);
        if (fx.mood)   chips.push(`<span class="fx-chip mood">😊 ${fx.mood > 0 ? '+' : ''}${fx.mood} Saya</span>`);
        if (fx.study)  chips.push(`<span class="fx-chip study">📚 +${fx.study}% Aral</span>`);
        if (fx.cash)   chips.push(`<span class="fx-chip ${fx.cash > 0 ? 'cash-pos' : 'cash-neg'}">💵 ${fx.cash > 0 ? '+₱' : '-₱'}${Math.abs(fx.cash).toLocaleString()}</span>`);
        if (fx.karma)  chips.push(`<span class="fx-chip meta">✨ ${fx.karma > 0 ? '+' : ''}${fx.karma} Karma</span>`);
        if (fx.hearts) chips.push(`<span class="fx-chip mood">❤️ +${fx.hearts}</span>`);
        if (fx.time)   chips.push(`<span class="fx-chip time">⏰ ${fx.time}</span>`);
        if (chips.length) {
          const wrap = document.createElement('div');
          wrap.className = 'fx-chips';
          wrap.innerHTML = chips.join('');
          info.appendChild(wrap);
          // Strip duplicated stat/time/karma tokens from .item-desc so meters NEVER repeat twice (clean on mobile & desktop!)
          const descEl = info.querySelector('.item-desc');
          if (descEl) {
            let cleaned = descEl.textContent || '';
            if (fx.hunger) cleaned = cleaned.replace(/[+-]\d+\s*Gutom/gi, '');
            if (fx.energy) cleaned = cleaned.replace(/[+-]\d+\s*Lakas/gi, '');
            if (fx.mood)   cleaned = cleaned.replace(/[+-]\d+\s*Saya/gi, '');
            if (fx.study)  cleaned = cleaned.replace(/[+-]\d+%?\s*Aral/gi, '');
            if (fx.karma)  cleaned = cleaned.replace(/[+-]\d+\s*Karma/gi, '');
            if (fx.xp)     cleaned = cleaned.replace(/[+-]\d+\s*XP/gi, '');
            if (fx.hearts) cleaned = cleaned.replace(/\+\d+\s*(?:[A-Za-z ]*\s)?Hearts?/gi, '');
            if (fx.time)   cleaned = cleaned.replace(/\b\d+\s*(?:mins?|hrs?)\b/gi, '');
            cleaned = cleaned
              .replace(/\(?\s*[·,;&/|•-]+\s*\)?/g, (m) => (m.startsWith('(') && m.endsWith(')') ? '' : ' · '))
              .replace(/\(\s*\)/g, '')
              .replace(/(?:\s*[·,;&/|•-]\s*)+/g, ' · ')
              .replace(/^(?:\s*[·,;&/|•!:-]\s*)+/, '')
              .replace(/(?:\s*[·,;&/|•:-]\s*)+$/, '')
              .replace(/\s{2,}/g, ' ')
              .trim();
            if (!cleaned || /^[\s!.,·•-]+$/.test(cleaned)) {
              descEl.style.display = 'none';
            } else {
              descEl.textContent = cleaned;
            }
          }
        }
      }
      const onPreview = () => {
        rows.forEach(r => r.classList.remove('preview-active'));
        row.classList.add('preview-active');
        updateModalPreviewPanel(fx);
      };
      row.addEventListener('mouseenter', onPreview);
      row.addEventListener('focusin', onPreview);
    });

    shell.classList.toggle('has-preview', anyStatPreview);
    if (anyStatPreview) updateModalPreviewPanel(firstFx);
  }
  ui.refreshModalPreview = () => enhanceModalWithEffectPreview(document.getElementById('modal-body'));

  ui.openModal = (title, htmlOrFn, canClose = true) => {
    clearAllKeys();
    ui.toggleMobileDrawer(false);
    bumpModalSession();
    ctx.activeModal = title;
    ctx.game.paused = true;
    document.body.classList.add('modal-open');
    document.getElementById('modal-title-text').textContent = title;
    const closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) {
      closeBtn.style.display = 'inline-block';
      if (canClose) {
        closeBtn.textContent = '✕ CLOSE';
        closeBtn.classList.remove('primary');
        delete closeBtn.dataset.forfeit;
      } else {
        closeBtn.textContent = '🏳️ QUIT / FORFEIT';
        closeBtn.classList.add('primary');
        closeBtn.dataset.forfeit = '1';
      }
    }
    const body = document.getElementById('modal-body');
    body.innerHTML = '';
    if (typeof htmlOrFn === 'function') htmlOrFn(body);
    else body.innerHTML = htmlOrFn;
    enhanceModalWithEffectPreview(body);
    document.getElementById('modal-backdrop').classList.add('open');
  };

  ui.closeModal = () => {
    cleanupModalResources();
    ctx.activeModal = null;
    ctx.phoneModalOpen = false;
    document.body.classList.remove('modal-open');
    const shell = document.getElementById('modal-shell');
    if (shell) shell.classList.remove('has-preview');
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
        const dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
        ctx.world.renderer.setPixelRatio(dpr);
        ctx.world.renderer.shadowMap.enabled = !!gs.shadows;
        if (ctx.world.postFX) ctx.world.postFX.resize(window.innerWidth, window.innerHeight, dpr);
      }
      if (ctx.world.scene && ctx.world.scene.fog) {
        const sm = ctx.game ? ctx.game.sceneMode : 'town';
        const near = sm === 'baguio' ? 78 : (sm === 'town' ? 88 : (sm === 'farm' ? 52 : 45));
        const far  = sm === 'baguio' ? 235 : (sm === 'town' ? 360 : (sm === 'farm' ? 148 : 135));
        ctx.world.scene.fog.near = gs.fog ? near : 999;
        ctx.world.scene.fog.far  = gs.fog ? far : 1000;
      }
    }
    document.body.classList.remove('ui-compact', 'ui-large');
    if (gs.uiScale === 'compact') document.body.classList.add('ui-compact');
    if (gs.uiScale === 'large') document.body.classList.add('ui-large');
    document.body.classList.toggle('gfx-cinema', !!gs.cinemaGlow);
    ui.syncMobileControlMode();
    ctx._dirty3D = true;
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

  // =========================================================================
  // ANIMATED CIRCULAR NPC CUTSCENES, RANDOM SIDE-QUEST BUBBLES & PHYSICAL JOBS
  // =========================================================================
  let npcBubbleStop = null;
  let npcBubbleTimer = null;
  let lastBubbleId = null;

  const NPC_META = {
    nanay:     { name: 'Nanay Rosa Reyes', role: 'Nanay mo · Bahay #14' },
    bea:       { name: 'Ate Bea Santos',   role: 'Dean’s Lister · Pamantasan' },
    kuyabert:  { name: 'Kuya Bert',        role: 'Maligaya TODA Dispatcher' },
    kuyaboy:   { name: 'Kuya Boy',         role: 'Ihaw-Ihaw Master' },
    alingnena: { name: 'Aling Nena',       role: 'Sari-Sari Store Owner' },
    kapitan:   { name: 'Kapitan Tiago',    role: 'Barangay Maligaya Captain' },
    marites:   { name: 'Aling Marites',    role: 'Barangay News & Tips' },
    kyle:      { name: 'Conyo Kyle',       role: 'Rival · Makati CBD' }
  };

  ui.hideNpcBubble = () => {
    const dock = document.getElementById('npc-bubble-dock');
    if (dock) dock.classList.remove('open');
    if (npcBubbleStop) { try { npcBubbleStop(); } catch (_) {} npcBubbleStop = null; }
    if (npcBubbleTimer) { clearTimeout(npcBubbleTimer); npcBubbleTimer = null; }
    ctx.cutsceneActive = false;
  };

  ui.showNpcBubble = ({ npc = 'nanay', name, role, text, actions = [], autoHideMs = 0, isCutscene = false }) => {
    ui.hideNpcBubble();
    const dock = document.getElementById('npc-bubble-dock');
    const cv = document.getElementById('npc-bubble-cv');
    const nameEl = document.getElementById('npc-sp-name');
    const roleEl = document.getElementById('npc-sp-role');
    const textEl = document.getElementById('npc-sp-text');
    const actEl = document.getElementById('npc-sp-actions');
    if (!dock || !cv || !nameEl || !textEl || !actEl) return;

    const meta = NPC_META[npc] || NPC_META.nanay;
    nameEl.textContent = name || meta.name;
    roleEl.textContent = role || meta.role;
    textEl.textContent = text || '';
    actEl.innerHTML = '';

    const list = actions.length ? actions : [{ label: 'Sige po! ✨', style: 'primary', action: () => ui.hideNpcBubble() }];
    list.forEach(a => {
      const btn = document.createElement('button');
      btn.className = 'px-btn ' + (a.style || 'primary');
      btn.textContent = a.label;
      btn.addEventListener('click', () => {
        ctx.AudioSys.sfxClick();
        if (a.keepOpen) {
          if (a.action) a.action();
        } else {
          const fn = a.action;
          ui.hideNpcBubble();
          if (fn) fn();
        }
      });
      actEl.appendChild(btn);
    });

    ctx.cutsceneActive = !!isCutscene;
    dock.classList.add('open');
    const talkUntil = performance.now() + Math.min(4600, 1200 + (text || '').length * 24);
    npcBubbleStop = startNpcPortraitLoop(cv, npc, () => performance.now() < talkUntil);

    if (autoHideMs > 0) {
      npcBubbleTimer = setTimeout(() => ui.hideNpcBubble(), autoHideMs);
    }
  };

  ui.playActCutscene = (actNum, mode = 'intro') => {
    const act = STORY_ACTS.find(a => a.num === actNum) || STORY_ACTS[0];
    if (!act) return;
    const lines = mode === 'complete' ? (act.completeLines || []) : (act.introLines || []);
    if (!lines.length) return;
    let idx = 0;
    const showLine = () => {
      const isLast = idx >= lines.length - 1;
      ui.showNpcBubble({
        npc: act.introNpc || 'nanay',
        role: `${act.title.split(':')[0]} · ${mode === 'complete' ? 'Chapter Complete!' : act.period} (${idx + 1}/${lines.length})`,
        text: lines[idx],
        isCutscene: true,
        actions: [
          {
            label: isLast ? (mode === 'complete' ? '🏆 AWESOME!' : '✨ TARA NA!') : 'NEXT ▸',
            style: isLast ? 'green' : 'primary',
            keepOpen: !isLast,
            action: () => {
              if (!isLast) { idx++; showLine(); }
              else ctx.AudioSys.sfxGood();
            }
          },
          ...(!isLast ? [{ label: 'SKIP', style: '', action: () => {} }] : [])
        ]
      });
    };
    showLine();
  };

  // PHYSICAL 3D TODA TRICYCLE PASSENGER SHIFT!
  ui.startTodaShift = () => {
    const g = ctx.game;
    if (g.sceneMode !== 'town') {
      ui.addToast('🛺 Go outdoors to Barangay Maligaya to drive TODA Tricycle!', 'warn');
      return false;
    }
    if (g.todaShift) {
      ui.addToast('🛺 You already have an active TODA passenger! Follow the GPS compass!', 'warn');
      return false;
    }
    if (!g.creativeMode && g.energy < 8) {
      ui.addToast('💧 Too tired to drive TODA! Eat or rest first.', 'warn');
      return false;
    }
    const p = g.player;
    const farPickups = TODA_STOPS.filter(s => Math.hypot(s.x - p.x, s.z - p.z) >= 16);
    const pool = farPickups.length ? farPickups : TODA_STOPS;
    const pickup = pool[Math.floor(Math.random() * pool.length)];
    const dropPool = TODA_STOPS.filter(s => s.id !== pickup.id && Math.hypot(s.x - pickup.x, s.z - pickup.z) >= 34);
    const dropoff = (dropPool.length ? dropPool : TODA_STOPS.filter(s => s.id !== pickup.id))[Math.floor(Math.random() * (dropPool.length || (TODA_STOPS.length - 1)))];
    const dist = Math.hypot(dropoff.x - pickup.x, dropoff.z - pickup.z);
    const fare = Math.max(95, Math.min(195, Math.round(78 + dist * 0.85)));
    g.todaShift = { phase: 'pickup', pickup, dropoff, fare, timeLeft: 105, leg: 1, maxLegs: 2, loaner: !g.rides.tricycle };
    g.riding = 'tricycle';
    if (ctx.world && ctx.world.syncRideMesh) ctx.world.syncRideMesh();
    ctx.AudioSys.sfxHorn();
    ui.addToast(`🛺 TODA Shift (Passenger 1/2)! Drive to ${pickup.name} (Green Beacon) — return trike after 2 drop-offs!`, 'gold');
    ui.updateHUD();
    return true;
  };

  // QUIT / FORFEIT ANY ONGOING 3D SHIFT (TODA, Medical Mission, Eco-Patrol, Delivery)
  ui.quitActiveShift = () => {
    const g = ctx.game;
    const w = ctx.world;
    let label = '';
    if (g.todaShift) {
      const wasLoaner = !g.rides.tricycle;
      g.todaShift = null;
      if (w && w.todaBeacon) w.todaBeacon.visible = false;
      if (w && w.todaPickupNpc) w.todaPickupNpc.visible = false;
      if (w && w.todaSidecarPassenger) w.todaSidecarPassenger.visible = false;
      if (wasLoaner && g.riding === 'tricycle') {
        g.riding = null;
        if (w && w.syncRideMesh) w.syncRideMesh();
      }
      label = wasLoaner ? 'TODA Shift (Loaner Tricycle returned to TODA)' : 'TODA Shift';
    } else if (g.medMission) {
      g.medMission = null;
      if (w && w.medMissionMeshes) w.medMissionMeshes.forEach(m => { m.visible = false; });
      label = 'Barangay Medical Mission';
    } else if (g.ecoPatrol) {
      g.ecoPatrol = null;
      if (w && w.ecoPatrolMeshes) w.ecoPatrolMeshes.forEach(m => { m.visible = false; });
      label = 'Barangay Eco-Patrol';
    } else if (g.delivery) {
      g.delivery = null;
      if (w && w.deliveryBeacon) w.deliveryBeacon.visible = false;
      label = 'Food Delivery';
    } else {
      return false;
    }
    ctx.AudioSys.sfxBad();
    ui.addToast(`🏳️ Forfeited ${label} — potential gains forfeited.`, 'warn');
    ui.updateHUD();
    saveGame();
    return true;
  };

  // PHYSICAL 3D BARANGAY ECO-PATROL CLEANUP RUN (1x/day)!
  ui.startEcoPatrol = () => {
    const g = ctx.game;
    if (g.sceneMode !== 'town') {
      ui.addToast('♻️ Head to Barangay Maligaya streets to start Eco-Patrol!', 'warn');
      return false;
    }
    if (g.ecoPatrol) {
      ui.addToast('♻️ Eco-Patrol is already active! Follow the compass to glowing bins!', 'warn');
      return false;
    }
    if (!g.creativeMode && g.flags.ecoPatrolDay === g.day) {
      ui.addToast('✅ You already finished today’s Barangay Eco-Patrol! Come back tomorrow!', 'warn');
      return false;
    }
    if (!g.creativeMode && g.energy < 14) {
      ui.addToast('💧 Need 14+ Lakas for Barangay Eco-Patrol!', 'warn');
      return false;
    }
    const spots = [
      { x: -24, z: -8 }, { x: 24, z: -8 }, { x: 0, z: 24 },
      { x: -38, z: 25 }, { x: 38, z: 25 }, { x: 0, z: 59 }
    ];
    g.ecoPatrol = { targets: spots.map(s => ({ ...s, done: false })), collected: 0, timeLeft: 115 };
    ctx.AudioSys.sfxGood();
    ui.addToast('♻️ Eco-Patrol LIVE! Collect all 6 glowing green street hotspots for ₱160 + 3 Karma!', 'gold');
    ui.updateHUD();
    return true;
  };

  // PHYSICAL 3D BARANGAY HEALTH CENTER MEDICAL MISSION PATROL (1×/day)!
  ui.startMedMission = () => {
    const g = ctx.game;
    if (g.sceneMode !== 'town') {
      ui.addToast('🩺 Head outdoors to Barangay Maligaya to start the Medical Mission Patrol!', 'warn');
      return false;
    }
    if (g.medMission) {
      ui.addToast('🩺 Medical Mission is already active! Follow the GPS compass to waving patients!', 'warn');
      return false;
    }
    if (!g.creativeMode && g.flags.clinicVolDay === g.day) {
      ui.addToast('✅ You already completed today’s Barangay Medical Mission! Return tomorrow!', 'warn');
      return false;
    }
    if (!g.creativeMode && g.energy < 14) {
      ui.addToast('💧 Need 14+ Lakas for the Barangay Medical Mission Patrol!', 'warn');
      return false;
    }
    const chosen = [...MED_MISSION_STOPS].sort(() => Math.random() - 0.5).slice(0, 4);
    g.medMission = {
      patients: chosen.map(st => ({ ...st, done: false })),
      helped: 0,
      timeLeft: 135
    };
    ctx.AudioSys.sfxGood();
    ui.addToast('🩺 Medical Mission LIVE! Visit 4 waving neighbors (Red Cross beacons) for ₱210+ & +4 Karma!', 'gold');
    ui.updateHUD();
    return true;
  };

  // CUTE TIMED RANDOM NEIGHBOR CIRCULAR SIDE-QUEST BUBBLE!
  ui.triggerRandomNpcBubble = () => {
    const g = ctx.game;
    if (!g || !g.started || g.sceneMode !== 'town' || ctx.activeModal || ctx.activeDialogue || ctx.cutsceneActive) return;
    const candidates = RANDOM_BUBBLE_QUESTS.filter(q => {
      if (q.id === lastBubbleId) return false;
      if (q.kind === 'ecopatrol' && g.flags.ecoPatrolDay === g.day && !g.creativeMode) return false;
      if (q.kind === 'popquiz' && g.flags.popQuizDay === g.day && !g.creativeMode) return false;
      return true;
    });
    const pick = (candidates.length ? candidates : RANDOM_BUBBLE_QUESTS)[Math.floor(Math.random() * (candidates.length || RANDOM_BUBBLE_QUESTS.length))];
    lastBubbleId = pick.id;
    ctx.AudioSys.sfxGood();

    ui.showNpcBubble({
      npc: pick.npc,
      name: pick.name,
      role: `✨ Quick Side-Quest · ${pick.role}`,
      text: pick.text,
      autoHideMs: 18500,
      actions: [
        {
          label: pick.btn,
          style: 'green',
          action: () => {
            if (pick.kind === 'toda') {
              ui.startTodaShift();
            } else if (pick.kind === 'ecopatrol') {
              ui.startEcoPatrol();
            } else if (pick.kind === 'courier') {
              if (g.delivery) { ui.addToast('📦 You already have a delivery active!', 'warn'); return; }
              const from = LOCATIONS[Math.floor(Math.random() * Math.min(10, LOCATIONS.length))];
              const others = LOCATIONS.filter(l => l.id !== from.id && Math.hypot(l.x - from.x, l.z - from.z) > 35);
              const to = (others.length ? others : LOCATIONS)[Math.floor(Math.random() * (others.length || LOCATIONS.length))];
              const fz = from.z + (from.face === 'south' ? from.d / 2 + 2.4 : -(from.d / 2 + 2.4));
              const tz = to.z + (to.face === 'south' ? to.d / 2 + 2.4 : -(to.d / 2 + 2.4));
              const pay = Math.round(130 + Math.random() * 65);
              g.delivery = { phase: 'pickup', fromName: from.name, toName: to.name, fromX: from.x, fromZ: fz, toX: to.x, toZ: tz, pay, timeLeft: 95 };
              ctx.AudioSys.sfxGood();
              ui.addToast(`📦 Express Order! Pick up at ${from.name} → deliver to ${to.name} (+₱${pay})!`, 'gold');
              ui.updateHUD();
            } else if (pick.kind === 'popquiz') {
              if (g.flags.popQuizDay === g.day && !g.creativeMode) {
                ui.addToast('📚 Already aced Ate Bea’s Pop Quiz today!', 'warn');
                return;
              }
              const q = QUIZ_BANK[Math.floor(Math.random() * QUIZ_BANK.length)];
              ui.openModal('📚 ATE BEA QUICK POP-QUIZ (+10% Aral · +₱75)', (b) => {
                b.innerHTML = `<div class="item-row" style="margin-bottom:10px;"><div class="item-info"><div class="item-name">${q.q}</div><div class="item-desc">Answer correctly for +10% Aral, +₱75 merienda treat & +20 XP (1×/day)!</div></div></div><div class="item-list" id="pq-opts"></div>`;
                const list = b.querySelector('#pq-opts');
                q.opts.forEach((opt, oi) => {
                  const row = document.createElement('div');
                  row.className = 'item-row';
                  row.innerHTML = `<div class="item-info"><div class="item-name">${String.fromCharCode(65 + oi)}. ${opt}</div></div><button class="px-btn blue">ANSWER</button>`;
                  row.querySelector('button').addEventListener('click', () => {
                    g.flags.popQuizDay = g.day;
                    if (oi === q.ans) {
                      g.study = Math.min(100, g.study + 10);
                      g.money += 75;
                      g.dailyIncome = (g.dailyIncome || 0) + 75;
                      g.hearts.bea = Math.min(5, (g.hearts.bea || 0) + 1);
                      gainXP(20);
                      ctx.AudioSys.sfxGood();
                      ui.addToast('🎉 TAMA! +10% Aral, +₱75 & +1 Ate Bea Heart!', 'gold');
                    } else {
                      g.study = Math.min(100, g.study + 3);
                      ctx.AudioSys.sfxBad();
                      ui.addToast(`😅 Correct answer: ${q.opts[q.ans]} (+3% Aral for trying!)`, 'warn');
                    }
                    ui.closeModal();
                    saveGame();
                  });
                  list.appendChild(row);
                });
              });
            } else if (pick.kind === 'tip_perya') {
              ctx.gpsPin = { name: '🎡 Grand Open-Air Perya', x: -78, z: 30 };
              ctx.AudioSys.sfxGood();
              ui.addToast('📍 GPS pinned to the Grand Open-Air Perya! 4 animated rides await!', 'gold');
            } else if (pick.kind === 'ihaw') {
              if (ctx.minigames && ctx.minigames.startIhawMinigame) ctx.minigames.startIhawMinigame();
            }
          }
        },
        { label: '✕ Later', style: '', action: () => {} }
      ]
    });
  };

  // =========================================================================
  // 6-ACT OVERARCHING MULTI-MONTH STORYLINE EVALUATOR (MONTHS 1–3+ / DAYS 1–90+)
  // =========================================================================
  ui.getStoryProgress = () => {
    const g = ctx.game;
    const musCount = countMuseumDonations();
    const mpCount = Object.values(g.masterPlan || {}).filter(Boolean).length;
    const shifts = (g.todaCompleted || 0) + (g.deliveriesCompleted || 0);

    const stepDefs = {
      1: [
        { done: !!g.achievements.first_pay, label: 'Earn your first wage (Work, TODA, or Delivery)' },
        { done: g.billsPaid >= 400, label: `Pay ₱400+ toward Nanay’s Bills (₱${Math.min(400, g.billsPaid)}/₱400)` },
        { done: !!(g.flags.nanayCured || g.flags.visitedFarm || (g.hearts && g.hearts.nanay >= 3)), label: 'Care for Nanay or tend the Backyard Bukid Farm' }
      ],
      2: [
        { done: g.billsPaid >= g.billsTarget, label: `Pay Full Household Bills (₱${g.billsPaid}/₱${g.billsTarget})` },
        { done: g.study >= 100, label: `Reach 100% Study / Aral (${Math.round(g.study)}%/100%)` },
        { done: !!(g.flags.examTaken || g.career), label: 'Pass Pamantasan Finals & Choose a Career' }
      ],
      3: [
        { done: shifts >= 3, label: `Complete 3 TODA Tricycle or Courier Shifts (${Math.min(3, shifts)}/3)` },
        { done: !!(g.business && g.business.level >= 2), label: `Upgrade Plaza Business to Lv 2+ (Lv ${g.business ? g.business.level : 0}/2)` },
        { done: musCount >= 4, label: `Donate 4+ Specimens to Nature Museum (${Math.min(4, musCount)}/4)` }
      ],
      4: [
        { done: !!g.flags.kyleBeaten, label: 'Defeat Conyo Kyle in Makati CBD Quiz Duel' },
        { done: !!(g.business && (g.business.cbdBranch || g.business.baguioBranch)), label: 'Open a Makati CBD or Baguio Franchise Branch' },
        { done: !!g.flags.baguioVisited, label: 'Travel by Victory Liner to Grand 3× Baguio City' }
      ],
      5: [
        { done: g.karma >= 35, label: `Build 35+ Barangay Karma (${g.karma}/35)` },
        { done: !!g.kapitanWon, label: 'Win the Barangay Captain Election at Barangay Hall' },
        { done: !!(g.homeReno && (g.homeReno.secondFloor || g.homeReno.thirdFloor)), label: 'Expand Bahay ni Nanay to 2nd or 3rd Floor Mansion' }
      ],
      6: [
        { done: mpCount >= 3, label: `Build 3+ Kapitan Master Plan Mega-Projects (${Math.min(3, mpCount)}/3)` },
        { done: !!(g.rides && (g.rides.vespa || g.rides.ownerjeep)), label: 'Own a Retro Vespa Scooter or Owner-Type Jeep' },
        { done: musCount >= 10 || (g.handaanDay || 0) > 0, label: `Donate 10+ Museum Relics (${musCount}/10) or Host Grand Handaan` }
      ]
    };

    const acts = STORY_ACTS.map(a => {
      const steps = stepDefs[a.num] || [];
      const doneCount = steps.filter(s => s.done).length;
      const allDone = steps.length > 0 && doneCount === steps.length;
      const claimed = !!g.flags['story_claim_' + a.num];
      return { ...a, steps, doneCount, total: steps.length, allDone, claimed };
    });

    const activeAct = acts.find(a => !a.claimed) || acts[acts.length - 1];
    const nextStep = activeAct.steps.find(s => !s.done);
    return { acts, activeAct, nextStep };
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

    const monthNum = Math.floor((g.day - 1) / 30) + 1;
    const weekNum = Math.floor(((g.day - 1) % 30) / 7) + 1;
    document.getElementById('hud-day').textContent = g.mode === 'sandbox'
      ? `SANDBOX · M${monthNum} D${g.day}`
      : `M${monthNum} W${weekNum} · D${g.day} ${DAYS[(g.day - 1) % 7]}`;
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
    const wtBtn = document.getElementById('btn-weather-toggle');
    if (wtBtn) wtBtn.style.display = g.mode === 'sandbox' ? 'inline-block' : 'none';

    // Seasonal Festival Pill (Desktop & Mobile!)
    const activeFest = ui.getActiveFest();
    const fBan = document.getElementById('fest-banner');
    if (fBan) {
      if (activeFest) { fBan.style.display = 'block'; fBan.textContent = activeFest.name; }
      else fBan.style.display = 'none';
    }

    const dBan = document.getElementById('delivery-banner');
    const setShiftBanner = (bg, txt) => {
      dBan.style.display = 'flex';
      dBan.style.alignItems = 'center';
      dBan.style.justifyContent = 'space-between';
      dBan.style.gap = '8px';
      dBan.style.pointerEvents = 'auto';
      dBan.style.background = bg;
      let sp = dBan.querySelector('.db-txt');
      let qb = dBan.querySelector('.db-quit');
      if (!sp || !qb) {
        dBan.innerHTML = `<span class="db-txt"></span><button type="button" class="px-btn primary db-quit" style="padding:2px 7px;font-size:12px;flex-shrink:0;">✕ QUIT</button>`;
        sp = dBan.querySelector('.db-txt');
        qb = dBan.querySelector('.db-quit');
        qb.addEventListener('click', (ev) => { ev.stopPropagation(); ui.quitActiveShift(); });
      }
      sp.textContent = txt;
    };
    if (g.todaShift) {
      const legTag = `${g.todaShift.leg || 1}/${g.todaShift.maxLegs || 2}`;
      setShiftBanner(
        g.todaShift.phase === 'pickup' ? 'rgba(34, 197, 94, 0.94)' : 'rgba(250, 204, 21, 0.95)',
        g.todaShift.phase === 'pickup'
          ? `🛺 [${legTag}] PICK UP at ${g.todaShift.pickup.name} (${Math.ceil(g.todaShift.timeLeft)}s)`
          : `🛺 [${legTag}] DROP OFF at ${g.todaShift.dropoff.name} (${Math.ceil(g.todaShift.timeLeft)}s · +₱${g.todaShift.fare})`
      );
    } else if (g.medMission) {
      setShiftBanner('rgba(56, 217, 169, 0.95)', `🩺 MEDICAL MISSION: ${g.medMission.helped}/${g.medMission.patients.length} Patients (${Math.ceil(g.medMission.timeLeft)}s · +₱210)`);
    } else if (g.ecoPatrol) {
      setShiftBanner('rgba(16, 185, 129, 0.94)', `♻️ ECO-PATROL: ${g.ecoPatrol.collected}/6 Hotspots (${Math.ceil(g.ecoPatrol.timeLeft)}s · +₱160)`);
    } else if (g.delivery) {
      setShiftBanner(
        g.delivery.phase === 'pickup' ? 'rgba(250, 204, 21, 0.94)' : 'rgba(16, 185, 129, 0.94)',
        g.delivery.phase === 'pickup'
          ? `📦 PICK UP at ${g.delivery.fromName} (${Math.ceil(g.delivery.timeLeft)}s)`
          : `🛵 DROP OFF at ${g.delivery.toName} (${Math.ceil(g.delivery.timeLeft)}s · +₱${g.delivery.pay})`
      );
    } else {
      dBan.style.display = 'none';
    }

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
      if (Math.hypot(g.player.x - ROTONDA_CENTER.x, g.player.z - ROTONDA_CENTER.z) < 28) locName = '🏛️ East Maligaya Rotonda';
      else if (g.player.x > 110) locName = '🛣️ Kalye Mabini · East District';
      else if (g.player.x < -112) locName = '🌿 West Paseo del Rio & Subdivision';
      else if (g.player.z > 94) locName = '🛣️ Avenida Rizal · South Scenic Blvd';
      else {
        for (const loc of LOCATIONS) {
          if (Math.hypot(g.player.x - loc.x, g.player.z - loc.z) < Math.max(loc.w, loc.d) * 0.95) {
            locName = `📍 ${loc.name}`;
            break;
          }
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
    if (g.sceneMode === 'town') {
      const rt = getActiveRoutineSummary((g.timeMin || 0) / 60);
      if (rt) locName = `${locName}  ·  ${rt.icon} ${rt.label}`;
    }
    document.getElementById('loc-name').textContent = locName;

    // Dynamic 6-Act Storyline Banner — ALWAYS updates smoothly as you progress across months!
    const sp = ui.getStoryProgress();
    const actTag = `Act ${['I', 'II', 'III', 'IV', 'V', 'VI'][sp.activeAct.num - 1] || sp.activeAct.num}`;
    const questText = g.mode === 'sandbox'
      ? '🌴 Sandbox: TODA Tricycle, Bukid Farm, Master Plan & Grand 3× Baguio!'
      : (sp.activeAct.allDone && !sp.activeAct.claimed
        ? `🏆 ${actTag} Ready! Open [J] Story to claim +₱${sp.activeAct.reward.toLocaleString()}!`
        : (sp.nextStep
          ? `📜 ${actTag} (${sp.activeAct.doneCount}/${sp.activeAct.total}): ${sp.nextStep.label}`
          : '🏆 Legend of Maligaya Crossing — Keep growing your Barangay Empire!'));
    document.getElementById('quest-active').textContent = questText;

    // Sync Ultra-Slim Mobile HUD, Expanded Landscape Full Bars, Subbar & Tap-to-Expand Drawer!
    const mMoney = document.getElementById('mob-money');
    if (mMoney) {
      mMoney.textContent = moneyText;
      document.getElementById('mob-bar-hunger').style.width = h + '%';
      document.getElementById('mob-bar-energy').style.width = e + '%';
      document.getElementById('mob-bar-mood').style.width = m + '%';
      document.getElementById('mob-bar-study').style.width = s + '%';
      const lvH = document.getElementById('mob-lv-hunger');
      if (lvH) {
        lvH.textContent = h; document.getElementById('mob-lb-hunger').style.width = h + '%';
        document.getElementById('mob-lv-energy').textContent = e; document.getElementById('mob-lb-energy').style.width = e + '%';
        document.getElementById('mob-lv-mood').textContent = m;   document.getElementById('mob-lb-mood').style.width = m + '%';
        document.getElementById('mob-lv-study').textContent = s + '%'; document.getElementById('mob-lb-study').style.width = s + '%';
      }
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
        if (g.todaShift) {
          mFest.style.display = 'inline-block';
          const lt = `${g.todaShift.leg || 1}/${g.todaShift.maxLegs || 2}`;
          mFest.textContent = g.todaShift.phase === 'pickup' ? `🛺 ${lt} PICK ${Math.ceil(g.todaShift.timeLeft)}s ✕` : `🛺 ${lt} DROP ${Math.ceil(g.todaShift.timeLeft)}s ✕`;
        } else if (g.medMission) {
          mFest.style.display = 'inline-block';
          mFest.textContent = `🩺 ${g.medMission.helped}/${g.medMission.patients.length} ✕`;
        } else if (g.ecoPatrol) {
          mFest.style.display = 'inline-block';
          mFest.textContent = `♻️ ${g.ecoPatrol.collected}/6 ✕`;
        } else if (g.delivery) {
          mFest.style.display = 'inline-block';
          mFest.textContent = g.delivery.phase === 'pickup' ? `📦 ${Math.ceil(g.delivery.timeLeft)}s ✕` : `🛵 ${Math.ceil(g.delivery.timeLeft)}s ✕`;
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

    // Plaza, Curved Meandering Ilog Maligaya River, Curved Spline Roads & East Maligaya Rotonda!
    mmCtx.fillStyle = '#2d6a4f';
    mmCtx.fillRect(toX(-12), toY(2), toX(12) - toX(-12), toY(18) - toY(2));

    // Curved Ilog Maligaya River
    mmCtx.strokeStyle = '#0284c7'; mmCtx.lineWidth = 4;
    mmCtx.beginPath();
    for (let rx = TOWN_MIN_X; rx <= TOWN_MAX_X; rx += 10) {
      const mx = toX(rx), my = toY(getRiverCenterZ(rx));
      if (rx === TOWN_MIN_X) mmCtx.moveTo(mx, my); else mmCtx.lineTo(mx, my);
    }
    mmCtx.stroke();

    // Core Roads + Curved Expansion Splines + East Maligaya Rotonda
    const rdCol = g.weather === 'typhoon' ? '#2563eb' : '#475569';
    mmCtx.fillStyle = rdCol; mmCtx.strokeStyle = rdCol; mmCtx.lineWidth = 3.2;
    mmCtx.fillRect(toX(-94), toY(-14), toX(94) - toX(-94), Math.max(3, toY(-6) - toY(-14)));
    mmCtx.fillRect(toX(-94), toY(21), toX(94) - toX(-94), Math.max(3, toY(29) - toY(21)));
    mmCtx.fillRect(toX(-94), toY(56), toX(94) - toX(-94), Math.max(3, toY(64) - toY(56)));
    mmCtx.fillRect(toX(-4), toY(20), Math.max(3, toX(4) - toX(-4)), toY(116) - toY(20));
    mmCtx.fillRect(toX(-95), toY(-10), Math.max(3, toX(-89) - toX(-95)), toY(104) - toY(-10));
    mmCtx.fillRect(toX(89), toY(-10), Math.max(3, toX(95) - toX(89)), toY(104) - toY(-10));
    CURVED_ROAD_SPLINES.forEach(sp => {
      mmCtx.beginPath();
      sp.pts.forEach(([px, pz], pi) => { if (pi === 0) mmCtx.moveTo(toX(px), toY(pz)); else mmCtx.lineTo(toX(px), toY(pz)); });
      mmCtx.stroke();
    });
    // East Maligaya Rotonda Ring
    mmCtx.beginPath(); mmCtx.arc(toX(ROTONDA_CENTER.x), toY(ROTONDA_CENTER.z), 6.5, 0, Math.PI * 2); mmCtx.stroke();
    mmCtx.fillStyle = '#fde047'; mmCtx.beginPath(); mmCtx.arc(toX(ROTONDA_CENTER.x), toY(ROTONDA_CENTER.z), 2.2, 0, Math.PI * 2); mmCtx.fill();

    LOCATIONS.forEach(loc => {
      const bx = toX(loc.x - loc.w / 2), by = toY(loc.z - loc.d / 2);
      mmCtx.fillStyle = loc.mapColor;
      mmCtx.fillRect(bx, by, Math.max(4, toX(loc.x + loc.w / 2) - bx), Math.max(4, toY(loc.z + loc.d / 2) - by));
    });

    // Backyard Farm Gate marker beside Bahay #14
    mmCtx.fillStyle = '#4ade80';
    mmCtx.fillRect(toX(-73.8) - 2.5, toY(-21.5) - 2.5, 5, 5);

    if (ctx.world) {
      mmCtx.fillStyle = '#f87171';
      ctx.world.jeepMeshes.forEach(j => { const x = toX(j.mesh.position.x); if (x > 4 && x < w - 4) mmCtx.fillRect(x - 2, toY(j.mesh.position.z) - 1, 4, 3); });
      mmCtx.fillStyle = '#38bdf8';
      ctx.world.trikeMeshes.forEach(t => { const x = toX(t.mesh.position.x); if (x > 4 && x < w - 4) mmCtx.fillRect(x - 1.5, toY(t.mesh.position.z) - 1.5, 3, 3); });
    }

    mmCtx.fillStyle = '#ffd166'; mmCtx.font = 'bold 10px monospace'; mmCtx.fillText('N', w - 12, 18);

    const pulse = 4 + Math.sin(performance.now() * 0.008) * 2.5;
    if (g.todaShift) {
      const tgt = g.todaShift.phase === 'pickup' ? g.todaShift.pickup : g.todaShift.dropoff;
      mmCtx.strokeStyle = g.todaShift.phase === 'pickup' ? '#22c55e' : '#facc15'; mmCtx.lineWidth = 2.6;
      mmCtx.beginPath(); mmCtx.arc(toX(tgt.x), toY(tgt.z), pulse + 1, 0, Math.PI * 2); mmCtx.stroke();
    }
    if (g.medMission) {
      mmCtx.fillStyle = '#f43f5e';
      g.medMission.patients.forEach(pt => { if (!pt.done) { mmCtx.beginPath(); mmCtx.arc(toX(pt.x), toY(pt.z), 3.6, 0, Math.PI * 2); mmCtx.fill(); } });
    }
    if (g.ecoPatrol) {
      mmCtx.fillStyle = '#4ade80';
      g.ecoPatrol.targets.forEach(t => { if (!t.done) { mmCtx.beginPath(); mmCtx.arc(toX(t.x), toY(t.z), 3.2, 0, Math.PI * 2); mmCtx.fill(); } });
    }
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
    document.getElementById('mm-zone').textContent = g.player.x > 106
      ? 'EAST ROTONDA'
      : (g.player.x < -108
        ? 'WEST PASEO'
        : (g.player.z > 92
          ? 'AVENIDA RIZAL'
          : (g.player.z < -4 ? 'NORTH & BUKID' : (g.player.z < 21 ? 'PLAZA & MALL' : (g.player.z < 52 ? 'ILOG & CAMPUS' : 'AGRI STRIP')))));
  };

  ui.openFullMap = (filter = 'all', region = 'town') => {
    const g = ctx.game;
    const catOf = (id) => {
      if (['agrivet', 'nursery', 'hardware', 'furniture', 'flowers', 'baitshop', 'museum'].includes(id)) return 'farm';
      if (['toda', 'clinic', 'ihaw', 'karinderya', 'comshop', 'mybiz', 'bilyaran', 'carwash', 'labada', 'musicshop'].includes(id)) return 'jobs';
      if (['panaderia', 'sarisari', 'palengke', 'karinderya', 'ihaw', 'halohalo', 'kakanin', 'buko'].includes(id)) return 'food';
      if (['pamantasan', 'bahay', 'comshop'].includes(id)) return 'study';
      if (['lrt', 'mall', 'toda'].includes(id)) return 'transit';
      return 'shops';
    };
    ui.openModal('🗺️ MALIGAYA CROSSING 2× CITY, BUKID & GRAND BAGUIO GPS MAP', (body) => {
      const filters = [['all', '🌐 All'], ['farm', '🌾 Farm & Cozy'], ['jobs', '💼 Jobs'], ['food', '🍛 Food'], ['study', '📚 Study'], ['shops', '🛍️ Shops'], ['transit', '🚆 Transit']];
      body.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <button class="px-btn ${region === 'town' ? 'primary' : ''}" id="fm-r-town">🏘️ 2× City</button>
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

        // Curved Meandering Ilog Maligaya River + 7 Bridges
        mctx.strokeStyle = '#0284c7'; mctx.lineWidth = 8;
        mctx.beginPath();
        for (let rx = TOWN_MIN_X; rx <= TOWN_MAX_X; rx += 8) {
          const mx = toX(rx), my = toY(getRiverCenterZ(rx));
          if (rx === TOWN_MIN_X) mctx.moveTo(mx, my); else mctx.lineTo(mx, my);
        }
        mctx.stroke();
        mctx.fillStyle = '#7dd3fc'; mctx.font = 'bold 10px monospace';
        mctx.fillText('ILOG MALIGAYA RIVER', toX(-185), toY(getRiverCenterZ(-185)) - 8);

        // Core Grid + Curved Organic Expansion Boulevards + East Maligaya Rotonda!
        mctx.fillStyle = '#334155'; mctx.strokeStyle = '#334155'; mctx.lineWidth = 7;
        mctx.fillRect(toX(-94), toY(-14), toX(94) - toX(-94), Math.max(6, toY(-6) - toY(-14)));
        mctx.fillRect(toX(-94), toY(21), toX(94) - toX(-94), Math.max(6, toY(29) - toY(21)));
        mctx.fillRect(toX(-94), toY(56), toX(94) - toX(-94), Math.max(6, toY(64) - toY(56)));
        mctx.fillRect(toX(-4), toY(20), Math.max(5, toX(4) - toX(-4)), toY(116) - toY(20));
        mctx.fillRect(toX(-95), toY(-10), Math.max(5, toX(-89) - toX(-95)), toY(104) - toY(-10));
        mctx.fillRect(toX(89), toY(-10), Math.max(5, toX(95) - toX(89)), toY(104) - toY(-10));
        CURVED_ROAD_SPLINES.forEach(sp => {
          mctx.beginPath();
          sp.pts.forEach(([px, pz], pi) => { if (pi === 0) mctx.moveTo(toX(px), toY(pz)); else mctx.lineTo(toX(px), toY(pz)); });
          mctx.stroke();
        });
        // East Maligaya Rotonda Ring & Label
        mctx.beginPath(); mctx.arc(toX(ROTONDA_CENTER.x), toY(ROTONDA_CENTER.z), 16, 0, Math.PI * 2); mctx.stroke();
        mctx.fillStyle = '#3b8c47'; mctx.beginPath(); mctx.arc(toX(ROTONDA_CENTER.x), toY(ROTONDA_CENTER.z), 11, 0, Math.PI * 2); mctx.fill();
        mctx.fillStyle = '#fde047'; mctx.font = 'bold 10px monospace';
        mctx.fillText('ROTONDA', toX(ROTONDA_CENTER.x) - 22, toY(ROTONDA_CENTER.z) + 3);
        mctx.fillStyle = '#94a3b8';
        mctx.fillText('WEST PASEO', toX(-195), toY(14));
        mctx.fillText('AVENIDA RIZAL SOUTH BLVD', toX(-62), toY(126));
        RIVER_BRIDGES.forEach(br => {
          mctx.fillStyle = br.vehicle ? '#cbd5e1' : '#d97706';
          mctx.fillRect(toX(br.x) - 3, toY(getRiverCenterZ(br.x)) - 6, 6, 12);
        });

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
        ['W / A / S / D or Arrows', 'Walk / Drive (Camera-Relative)'],
        ['Mouse Drag (L/R & Up/Down)', 'Orbit 360° & Look Up (Sky) / Down (Ground)'],
        ['F or Enter', 'Interact / Hail Jeepney & Trike'],
        ['Space', 'Jump / Mini-Game Action (Fishing, Pool, Grill)'],
        ['Tab', '⚡ GTA Radial Quick-Wheel'],
        ['H', '👁️ Toggle Zen / Screenshot HUD'],
        ['V / C', 'First-Person POV / Cycle 4 Cameras'],
        ['O', '📸 3D Photo Mode (Filters + PNG)'],
        ['G', '⚙️ Graphics, Quality, Audio & Fireworks'],
        ['P / K / I / J', 'Phone OS / Skills / Bag / 6-Act Story'],
        ['M / R / F5', 'Full GPS Map / Vehicle Garage Switcher / Save'],
        ['Esc', '☰ Game Menu (Restart & Creative Mode)']
      ];
      body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">${rows.map(([k, d]) =>
        `<div class="item-row" style="padding:7px 9px;"><div class="item-info"><div class="item-name" style="font-size:15px;color:#ffd166;">${k}</div><div class="item-desc" style="font-size:14px;">${d}</div></div></div>`
      ).join('')}</div>`;
    });
  };

  ui.openGameMenu = () => {
    const g = ctx.game;
    ui.openModal('☰ GAME MENU — COMMAND HUB & SETTINGS', (body) => {
      const cr = !!g.creativeMode;
      const isDpad = ctx.mobileControlMode === 'dpad';
      const sfxOn = ctx.AudioSys ? !!ctx.AudioSys.enabled : true;
      const quickTiles = [
        ['gm-q-bag',   '🎒', 'Bag',       '[I]'],
        ['gm-q-skill', '⭐', 'Skills',    '[K]'],
        ['gm-q-story', '📜', '6-Act Story','[J]'],
        ['gm-q-ride',  '🚙', 'Garage',    '[R]'],
        ['gm-q-save',  '💾', 'Save/Load', '[F5]'],
        ['gm-q-cam',   '🎥', 'Camera',    '[C]'],
        ['gm-q-photo', '📸', 'Photo Mode','[O]'],
        ['gm-q-gfx',   '⚙️', 'GFX & Vol', '[G]'],
        ['gm-q-sfx',   sfxOn ? '🔊' : '🔇', sfxOn ? 'Audio ON' : 'Muted', 'SFX'],
        ['gm-q-zen',   '👁️', 'Zen HUD',   '[H]'],
        ['gm-q-help',  '❓', 'Controls',  '[?]'],
        ...(g.mode === 'sandbox'
          ? [['gm-q-wx', '🌦️', 'Cycle Sky', 'WX']]
          : [['gm-q-map', '🗺️', 'GPS Map', '[M]']])
      ];
      const hasShift = !!(g.todaShift || g.medMission || g.ecoPatrol || g.delivery);
      body.innerHTML = `<div class="menu-quick-grid">${quickTiles.map(([id, ico, lbl, key]) =>
        `<button class="menu-qtile" id="${id}" type="button"><span class="mq-ico">${ico}</span><span>${lbl}</span><span class="mq-key">${key}</span></button>`
      ).join('')}</div>
      <div class="item-list">
        ${hasShift ? `<div class="item-row" style="border-color:#ef4444;background:rgba(127,29,29,0.32);">
          <div class="item-info">
            <div class="item-name">🏳️ Ongoing Shift Active — Opt Out / Forfeit</div>
            <div class="item-desc">Cancel your current TODA, Medical Mission, Eco-Patrol, or Delivery (forfeits potential gains &amp; returns loaner trike).</div>
          </div>
          <button class="px-btn primary" id="gm-quit-shift">QUIT SHIFT</button>
        </div>` : ''}
        <div class="item-row">
          <div class="item-info">
            <div class="item-name">📱 Touch Controls: <strong style="color:#38bdf8;">${isDpad ? 'Classic D-Pad' : 'Adaptive Floating 360° Joystick'}</strong></div>
            <div class="item-desc">Touch anywhere on the left half of your phone screen to steer smoothly, or switch to classic D-Pad!</div>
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
          <div class="item-info"><div class="item-name">🔄 Restart Day 1</div><div class="item-desc">Start a fresh Day 1 run in your current mode</div></div>
          <button class="px-btn primary" id="gm-restart">RESTART</button>
        </div>
        <div class="item-row">
          <div class="item-info"><div class="item-name">🏠 Return to Title Screen</div><div class="item-desc">Switch between Story, Sandbox, or Difficulty</div></div>
          <button class="px-btn" id="gm-title">TITLE</button>
        </div>
      </div>`;

      const wireQ = (id, fn) => { const el = body.querySelector('#' + id); if (el) el.addEventListener('click', fn); };
      wireQ('gm-quit-shift', () => { ui.closeModal(); ui.quitActiveShift(); });
      wireQ('gm-q-bag',   () => { ui.closeModal(); ui.openBagMenu(); });
      wireQ('gm-q-skill', () => { ui.closeModal(); ui.openSkillsAndHearts(); });
      wireQ('gm-q-story', () => { ui.closeModal(); ui.openQuestMenu(); });
      wireQ('gm-q-ride',  () => { ui.closeModal(); if (ui.toggleRide) ui.toggleRide(); });
      wireQ('gm-q-save',  () => { ui.closeModal(); ui.openSaveManager(); });
      wireQ('gm-q-cam',   () => { ui.closeModal(); if (ui.cycleCamera) ui.cycleCamera(); });
      wireQ('gm-q-photo', () => { ui.closeModal(); if (ui.togglePhotoMode) ui.togglePhotoMode(); });
      wireQ('gm-q-gfx',   () => { ui.closeModal(); ui.openGfxPanel(); });
      wireQ('gm-q-sfx',   () => { ctx.AudioSys.toggle(); ui.openGameMenu(); });
      wireQ('gm-q-zen',   () => { ui.closeModal(); ui.toggleZenHud(); });
      wireQ('gm-q-help',  () => { ui.closeModal(); ui.openControlsSheet(); });
      wireQ('gm-q-map',   () => { ui.closeModal(); if (ui.openContextualMap) ui.openContextualMap(); else ui.openFullMap(); });
      wireQ('gm-q-wx',    () => {
        const ws = ['sunny', 'rain', 'typhoon', 'brownout'];
        g.weather = ws[(ws.indexOf(g.weather) + 1) % 4];
        ctx.AudioSys.sfxClick(); ui.addToast(`🌦️ Weather: ${g.weather.toUpperCase()}`, 'gold'); ui.updateHUD();
      });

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
          g.rides.bmx = true; g.rides.ebike = true; g.rides.tricycle = true; g.rides.vespa = true; g.rides.ownerjeep = true;
          if (g.sceneMode === 'town' || g.sceneMode === 'baguio') g.riding = 'ownerjeep';
          Object.keys(OUTFITS).forEach(k => g.ownedOutfits[k] = true);
          Object.keys(g.gear).forEach(k => g.gear[k] = true);
          ctx.world.syncRideMesh(); ctx.AudioSys.sfxGood(); ui.addToast('🚙 Unlocked Owner-Type Jeep, Vespa, TODA Tricycle, BMX, E-Bike, Shovel & Gear!', 'gold');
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
        if (ctx.game.started) saveGame('auto');
        ui.closeModal();
        ctx.game.started = false;
        ctx.game.paused = false;
        ctx.gpsPin = null;
        if (ui.syncTitleSaveBtns) ui.syncTitleSaveBtns();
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
    }, true);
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
          <div class="item-info"><div class="item-name">🌅 3D Emissive Bloom &amp; Sun God-Rays</div><div class="item-desc">Selective WebGL bloom on lanterns/headlights &amp; golden-hour rays</div></div>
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
