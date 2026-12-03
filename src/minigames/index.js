// =========================================================================
// ALL 17 MINI-GAMES, ELABORATE 2D ANIMATIONS & ANTI-EXPLOIT BALANCING
// =========================================================================

import {
  QUIZ_BANK, TYPING_WORDS, KARINDERYA_DISHES,
  FISH_SPECIES, BUG_SPECIES, FARM_REQUEST_POOL, ITEMS
} from '../data.js';
import {
  ctx, clamp, workPayBonus, studyGainBonus, unlockAch, gainXP, addHeart, recordAlmanac, saveGame
} from '../state.js';
import { registerModalInterval, registerModalTimeout, registerModalRaf } from '../ui/vignettes.js';

export function createMinigames() {
  const mg = {};

  // 1. 4-Lane Rhythm Videoke (Lakas cost + 2x/day tip cap — zero infinite money trap!)
  mg.startRhythmVideoke = (songTitle = 'OPM Classic') => {
    const g = ctx.game;
    if (!g.creativeMode && g.money < 5) { ctx.ui.addToast('Kailangan ₱5 barya para sa Videoke!', 'warn'); return; }
    if (!g.creativeMode && g.energy < 10) { ctx.ui.addToast('💧 Pagod na ang boses! Pahinga o kain muna (needs 10 Lakas).', 'warn'); return; }
    if (!g.creativeMode) g.money -= 5;
    let score = 0, combo = 0, timeLeft = 18, notes = [], spawnT = 0;
    const laneFreqs = [523.25, 587.33, 659.25, 783.99];

    ctx.ui.openModal(`🎤 RHYTHM VIDEOKE: ${songTitle} (D / F / J / K)`, (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;">
        <span>⏱️ <strong id="rv-t" style="color:#ff6b4a;">18s</strong></span>
        <span>🔥 Combo: <strong id="rv-c" style="color:#ffd166;">0</strong></span>
        <span>🎵 Score: <strong id="rv-s" style="color:#38d9a9;">0</strong></span></div>
        <div class="mg-stage-wrap"><canvas id="rv-eq" width="480" height="72"></canvas></div>
        <div class="rhythm-stage" id="rv-stage">
          <div class="rhythm-lane" id="rv-l0"></div><div class="rhythm-lane" id="rv-l1"></div>
          <div class="rhythm-lane" id="rv-l2"></div><div class="rhythm-lane" id="rv-l3"></div>
          <div class="rhythm-hitline"></div>
        </div>
        <div class="rhythm-btns">
          <button class="px-btn primary" data-rv="0">[D] DO</button><button class="px-btn green" data-rv="1">[F] RE</button>
          <button class="px-btn blue" data-rv="2">[J] MI</button><button class="px-btn purple" data-rv="3">[K] SO</button>
        </div>`;

      const eqCv = body.querySelector('#rv-eq');
      const eqCtx = eqCv.getContext('2d');
      let pulseBoost = 0;
      registerModalRaf((t) => {
        pulseBoost = Math.max(0, pulseBoost - 0.08);
        const grad = eqCtx.createLinearGradient(0, 0, 480, 72);
        grad.addColorStop(0, '#1e1b4b'); grad.addColorStop(0.5, '#311042'); grad.addColorStop(1, '#0f172a');
        eqCtx.fillStyle = grad; eqCtx.fillRect(0, 0, 480, 72);
        // Spinning disco beam glow
        for (let b = 0; b < 5; b++) {
          const ang = Math.sin(t * 2 + b * 1.3) * 0.45;
          eqCtx.fillStyle = ['rgba(250,204,21,0.12)', 'rgba(244,114,182,0.14)', 'rgba(56,189,248,0.14)'][b % 3];
          eqCtx.beginPath(); eqCtx.moveTo(240, 0); eqCtx.lineTo(240 + Math.sin(ang) * 240 - 30, 72); eqCtx.lineTo(240 + Math.sin(ang) * 240 + 30, 72); eqCtx.closePath(); eqCtx.fill();
        }
        // 24 animated neon equalizer bars
        for (let i = 0; i < 24; i++) {
          const h = 10 + Math.abs(Math.sin(t * 7 + i * 0.65)) * (26 + pulseBoost * 28 + Math.min(combo, 10) * 1.4);
          eqCtx.fillStyle = i % 3 === 0 ? '#f472b6' : (i % 3 === 1 ? '#38bdf8' : '#facc15');
          eqCtx.fillRect(14 + i * 19, 68 - h, 13, h);
        }
        eqCtx.fillStyle = '#fff'; eqCtx.font = 'bold 14px VT323, monospace';
        eqCtx.fillText(`🎤 NOW SINGING: ${songTitle.toUpperCase()}`, 14, 18);
      });

      const hitLane = (li) => {
        const idx = notes.findIndex(n => n.lane === li && n.y >= 152 && n.y <= 216);
        if (idx >= 0) {
          notes[idx].el.remove(); notes.splice(idx, 1);
          combo++; score += 10 + Math.min(combo * 2, 10); pulseBoost = 1;
          ctx.AudioSys.playTone(laneFreqs[li], 0.14, 'triangle', 0.08);
        } else { combo = 0; ctx.AudioSys.sfxBad(); }
        const sE = body.querySelector('#rv-s'), cE = body.querySelector('#rv-c');
        if (sE) sE.textContent = score;
        if (cE) cE.textContent = combo;
      };
      body.querySelectorAll('[data-rv]').forEach(b => b.addEventListener('click', () => hitLane(Number(b.dataset.rv))));
      window._rvHit = hitLane;

      const loopId = registerModalInterval(() => {
        spawnT += 40;
        if (spawnT >= 520) {
          spawnT = 0;
          const ln = Math.floor(Math.random() * 4);
          const laneEl = body.querySelector('#rv-l' + ln);
          if (laneEl) {
            const el = document.createElement('div');
            el.className = 'rhythm-note';
            el.style.top = '0px';
            laneEl.appendChild(el);
            notes.push({ lane: ln, y: 0, el });
          }
        }
        for (let i = notes.length - 1; i >= 0; i--) {
          notes[i].y += 6.0;
          notes[i].el.style.top = notes[i].y + 'px';
          if (notes[i].y > 218) { notes[i].el.remove(); notes.splice(i, 1); combo = 0; }
        }
        timeLeft -= 0.04;
        const tE = body.querySelector('#rv-t');
        if (tE) tE.textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
        if (timeLeft <= 0) {
          clearInterval(loopId);
          const vScore = Math.min(100, 72 + Math.floor(score / 7));
          if (g.flags.videokeTipsDay !== g.day) { g.flags.videokeTipsDay = g.day; g.flags.videokeTipsCnt = 0; }
          const canTip = g.creativeMode || (g.flags.videokeTipsCnt || 0) < 2;
          const tips = canTip ? Math.min(120, Math.floor(score * 0.45)) : 0;
          if (canTip && tips > 0) g.flags.videokeTipsCnt = (g.flags.videokeTipsCnt || 0) + 1;
          const moodGain = g.outfit === 'jersey' ? 30 : 26;
          g.money += tips;
          g.energy = clamp(g.energy - 10, 0, 100);
          g.mood = clamp(g.mood + moodGain, 0, 100);
          gainXP(25);
          if (vScore >= 90) unlockAch('videoke_pro');
          ctx.AudioSys.sfxGood();
          ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, tips > 0 ? `🎤 SCORE ${vScore}! +₱${tips}!` : `🎤 SCORE ${vScore}! +${moodGain} Saya`, '#ffd166');
          ctx.ui.addToast(tips > 0
            ? `🎤 Rhythm Videoke Score: ${vScore}/100! Crowd Tips: +₱${tips} (${g.flags.videokeTipsCnt}/2 daily tip payouts)`
            : `🎤 Score: ${vScore}/100! +${moodGain} Saya (Daily cash tip limit reached — singing for fun!)`, 'gold');
          ctx.ui.advanceTime(25);
          saveGame();
        }
      }, 40);
    }, false);
  };

  // 2. Barangay Fiesta 3-Point Basketball Liga (Animated 2D Court + 1x/day trophy prize!)
  mg.startBasketballLiga = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 14) { ctx.ui.addToast('💧 Pagod na! Kain muna bago mag-Basketball Liga (needs 14 Lakas).', 'warn'); return; }
    let made = 0, shots = 0, pos = 8, dir = 1, shotAnim = null, netShake = 0, banner = '';
    const prizeAlreadyWon = !g.creativeMode && g.flags.ligaWinDay === g.day;
    const prize = g.townProj.court ? 650 : 420;

    ctx.ui.openModal(`🏀 BARANGAY FIESTA 3-POINT LIGA! (${prizeAlreadyWon ? 'Exhibition' : 'Win ₱' + prize + '!'})`, (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:20px;margin-bottom:6px;">
        <span>🏀 Shot: <strong id="bk-n" style="color:#ffd166;">1 / 8</strong></span>
        <span>🔥 Made: <strong id="bk-m" style="color:#38d9a9;">0</strong> (Need 5+ to Win!)</span></div>
        <div class="mg-stage-wrap"><canvas id="bk-cv" width="480" height="175"></canvas></div>
        <div class="mg-order-box"><div class="grill-bar-wrap"><div class="grill-sweet" style="left:32%;width:36%;"></div><div class="grill-bullseye" style="left:45%;width:10%;"></div><div class="grill-cursor" id="bk-cur"></div></div></div>
        <div style="text-align:center;"><button class="px-btn primary" id="bk-shoot" data-space-act="1" style="font-size:13px;padding:12px 26px;">🏀 SHOOT 3-POINTER! [SPACE]</button></div>`;

      const cv = body.querySelector('#bk-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        netShake = Math.max(0, netShake - 0.05);
        // Evening Barangay Covered Court background
        const sky = gc.createLinearGradient(0, 0, 0, 175);
        sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.55, '#1e3a8a'); sky.addColorStop(1, '#1e293b');
        gc.fillStyle = sky; gc.fillRect(0, 0, 480, 175);
        // Fiesta banderitas
        const bCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6'];
        for (let i = 0; i < 16; i++) {
          gc.fillStyle = bCols[i % 5];
          const x = i * 32;
          gc.beginPath(); gc.moveTo(x, 8); gc.lineTo(x + 22, 8); gc.lineTo(x + 11, 24); gc.closePath(); gc.fill();
        }
        // Court floor & 3-point arc
        gc.fillStyle = '#b45309'; gc.fillRect(0, 128, 480, 47);
        gc.fillStyle = '#0284c7'; gc.fillRect(305, 128, 175, 47);
        gc.strokeStyle = '#fff'; gc.lineWidth = 2;
        gc.beginPath(); gc.moveTo(0, 128); gc.lineTo(480, 128); gc.stroke();
        // Backboard & Hoop
        gc.fillStyle = '#94a3b8'; gc.fillRect(426, 48, 8, 86);
        gc.fillStyle = '#f8fafc'; gc.fillRect(408, 34, 18, 42);
        gc.strokeStyle = '#ef4444'; gc.lineWidth = 2; gc.strokeRect(410, 46, 12, 18);
        gc.fillStyle = '#f97316'; gc.fillRect(380, 62, 30, 5);
        // Animated net
        gc.strokeStyle = '#e2e8f0'; gc.lineWidth = 1.6;
        const sw = Math.sin(t * 28) * netShake * 8;
        for (let i = 0; i <= 4; i++) {
          gc.beginPath(); gc.moveTo(382 + i * 6.5, 67); gc.lineTo(386 + i * 4.5 + sw, 92); gc.stroke();
        }
        // Shooter silhouette (Jun-Jun in barangay jersey!)
        const jumpY = shotAnim && shotAnim.p < 0.35 ? Math.sin(shotAnim.p / 0.35 * Math.PI) * 18 : 0;
        gc.fillStyle = '#1d4ed8'; gc.fillRect(72, 92 - jumpY, 18, 28);
        gc.fillStyle = '#fde047'; gc.fillRect(72, 102 - jumpY, 18, 6);
        gc.fillStyle = '#f1c27d'; gc.beginPath(); gc.arc(81, 82 - jumpY, 10, 0, Math.PI * 2); gc.fill();
        gc.fillStyle = '#1e293b'; gc.fillRect(74, 120 - jumpY, 6, 12); gc.fillRect(82, 120 - jumpY, 6, 12);

        // Parabolic basketball animation (wall-clock time-based so smooth at any FPS!)
        let bx = 94, by = 86 - jumpY;
        if (shotAnim) {
          shotAnim.p = (performance.now() - shotAnim.t0) / 380;
          const u = Math.min(1, shotAnim.p);
          const endX = shotAnim.hit ? 395 : 374;
          const endY = shotAnim.hit ? (u > 0.72 ? 66 + (u - 0.72) * 140 : 66) : (u > 0.65 ? 58 + (u - 0.65) * 120 : 58);
          bx = 94 + (endX - 94) * u;
          by = 86 * (1 - u) + endY * u - Math.sin(u * Math.PI) * 78;
          if (shotAnim.hit && u > 0.68 && u < 0.78) netShake = 1;
          if (shotAnim.p >= 1.15) shotAnim = null;
        }
        gc.fillStyle = '#ea580c'; gc.beginPath(); gc.arc(bx, by, 10, 0, Math.PI * 2); gc.fill();
        gc.strokeStyle = '#431407'; gc.lineWidth = 1.5; gc.stroke();
        if (banner) {
          gc.fillStyle = banner.includes('SWISH') ? '#fde047' : '#fb7185';
          gc.font = 'bold 24px VT323, monospace'; gc.textAlign = 'center';
          gc.fillText(banner, 240, 44); gc.textAlign = 'left';
        }
      });

      const cur = body.querySelector('#bk-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * (2.6 + shots * 0.22);
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#bk-shoot').addEventListener('click', () => {
        shots++;
        const center = pos + 2;
        const hit = center >= 32 && center <= 68;
        const perfect = center >= 45 && center <= 55;
        shotAnim = { p: 0, t0: performance.now(), hit };
        if (hit) {
          made++;
          banner = perfect ? '🔥 GOLDEN SWISH! +3!' : '🏀 SWISH!';
          ctx.AudioSys.sfxCoin();
        } else {
          banner = '💥 RIM OUT!';
          ctx.AudioSys.sfxBad();
        }
        body.querySelector('#bk-m').textContent = made;
        if (shots >= 8) {
          clearInterval(timerId);
          registerModalTimeout(() => {
            ctx.ui.closeModal();
            const moodGain = g.outfit === 'jersey' ? 28 : 22;
            g.energy = clamp(g.energy - 14, 0, 100);
            g.mood = clamp(g.mood + moodGain, 0, 100);
            if (made >= 5) {
              unlockAch('liga_champ'); gainXP(40); ctx.AudioSys.sfxGood();
              if (!prizeAlreadyWon) {
                g.flags.ligaWinDay = g.day;
                g.money += prize;
                g.dailyIncome = (g.dailyIncome || 0) + prize;
                ctx.ui.addToast(`🏆 FIESTA LIGA CHAMPION! (${made}/8) Won ₱${prize}! (1×/day prize)`, 'gold');
                ctx.world.triggerFireworksShow(3);
              } else {
                ctx.ui.addToast(`🏆 Exhibition Win (${made}/8)! +${moodGain} Saya & +40 XP! (Trophy resets tomorrow)`, 'gold');
              }
            } else {
              ctx.ui.addToast(`🏀 Good try (${made}/8)! Need 5+ baskets for the ₱${prize} trophy.`, '');
            }
            ctx.ui.advanceTime(45);
            saveGame();
          }, 420);
        } else {
          body.querySelector('#bk-n').textContent = `${shots + 1} / 8`;
        }
      });
    }, false);
  };

  // 3. Perya Color Game (Elaborate Animated 2D Carnival Felt & Tumbling Dice!)
  mg.startColorGame = () => {
    const g = ctx.game;
    const colors = [
      { id: 'red',    name: 'RED',    hex: '#ef4444' },
      { id: 'blue',   name: 'BLUE',   hex: '#3b82f6' },
      { id: 'yellow', name: 'YELLOW', hex: '#facc15' },
      { id: 'green',  name: 'GREEN',  hex: '#22c55e' },
      { id: 'pink',   name: 'PINK',   hex: '#ec4899' },
      { id: 'white',  name: 'WHITE',  hex: '#f8fafc' }
    ];
    let picked = 'red', bet = 50, rolling = false, rollAnim = 0;
    let diceCols = [colors[0], colors[2], colors[1]], resultBanner = 'PICK A COLOR & PULL LEVER!';

    ctx.ui.openModal('🎡 PERYA COLOR GAME — 3-Dice Fiesta Classic!', (body) => {
      const render = () => {
        rolling = false;
        body.innerHTML = `<div class="mg-stage-wrap"><canvas id="cg-cv" width="480" height="150"></canvas></div>
          <p style="margin:4px 0 8px;">Match 1 die = <strong>2×</strong> · 2 dice = <strong>3×</strong> · 3 dice = <strong>4×</strong>! Cash: <strong style="color:#ffd166;">₱${Math.round(g.money).toLocaleString()}</strong> (5 mins/roll)</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;" id="cg-cols"></div>
          <div style="display:flex;gap:6px;justify-content:center;margin-bottom:8px;" id="cg-bets"></div>
          <div style="text-align:center;"><button class="px-btn primary" id="cg-roll" ${g.money < bet ? 'disabled' : ''}>🎲 PULL LEVER &amp; ROLL (₱${bet})</button></div>`;

        const cv = body.querySelector('#cg-cv'), gc = cv.getContext('2d');
        registerModalRaf((t) => {
          gc.fillStyle = '#2d0a31'; gc.fillRect(0, 0, 480, 150);
          gc.fillStyle = '#064e3b'; gc.fillRect(14, 14, 452, 122);
          gc.strokeStyle = '#facc15'; gc.lineWidth = 3; gc.strokeRect(14, 14, 452, 122);
          // Chasing warm fiesta bulbs around table frame
          for (let i = 0; i < 18; i++) {
            const on = Math.floor(t * 6 + i) % 2 === 0;
            gc.fillStyle = on ? '#fde047' : '#b45309';
            gc.beginPath(); gc.arc(20 + i * 26, 7, 4, 0, Math.PI * 2); gc.fill();
            gc.beginPath(); gc.arc(20 + i * 26, 143, 4, 0, Math.PI * 2); gc.fill();
          }
          // 6 color felt squares across bottom
          colors.forEach((c, idx) => {
            const sx = 24 + idx * 73;
            gc.fillStyle = c.hex; gc.fillRect(sx, 96, 66, 30);
            gc.strokeStyle = picked === c.id ? '#fff' : '#0f172a';
            gc.lineWidth = picked === c.id ? 3 : 1.5; gc.strokeRect(sx, 96, 66, 30);
            if (picked === c.id) {
              gc.fillStyle = '#facc15'; gc.beginPath(); gc.arc(sx + 33, 111, 9, 0, Math.PI * 2); gc.fill();
              gc.fillStyle = '#0f172a'; gc.font = 'bold 12px monospace'; gc.textAlign = 'center'; gc.fillText('₱', sx + 33, 115); gc.textAlign = 'left';
            }
          });
          // 3 Tumbling 3D-shaded Wooden Dice
          if (rollAnim > 0) rollAnim = Math.max(0, rollAnim - 0.045);
          for (let d = 0; d < 3; d++) {
            const cx = 138 + d * 102;
            const bounce = rollAnim > 0 ? Math.abs(Math.sin(rollAnim * 16 + d)) * 28 : 0;
            const rot = rollAnim > 0 ? Math.sin(rollAnim * 22 + d) * 0.45 : 0;
            const col = rollAnim > 0.15 ? colors[Math.floor(t * 18 + d * 2) % 6] : diceCols[d];
            gc.save(); gc.translate(cx, 56 - bounce); gc.rotate(rot);
            gc.fillStyle = 'rgba(0,0,0,0.35)'; gc.fillRect(-20, 22 + bounce * 0.35, 44, 8);
            gc.fillStyle = col.hex; gc.fillRect(-22, -22, 44, 44);
            gc.strokeStyle = '#fde047'; gc.lineWidth = 2.5; gc.strokeRect(-22, -22, 44, 44);
            gc.fillStyle = 'rgba(255,255,255,0.28)'; gc.fillRect(-18, -18, 36, 10);
            gc.fillStyle = (col.id === 'white' || col.id === 'yellow') ? '#0f172a' : '#fff';
            gc.font = 'bold 18px VT323, monospace'; gc.textAlign = 'center';
            gc.fillText('★', 0, 7); gc.textAlign = 'left';
            gc.restore();
          }
          gc.fillStyle = '#fde68a'; gc.font = 'bold 16px VT323, monospace'; gc.textAlign = 'center';
          gc.fillText(resultBanner, 240, 30); gc.textAlign = 'left';
        });

        colors.forEach(c => {
          const b = document.createElement('button');
          b.className = 'px-btn';
          b.style.background = c.hex;
          b.style.color = (c.id === 'white' || c.id === 'yellow') ? '#0f172a' : '#fff';
          b.style.border = picked === c.id ? '3px solid #ffd166' : '2px solid #0f172a';
          b.textContent = (picked === c.id ? '★ ' : '') + c.name;
          b.addEventListener('click', () => { if (rolling) return; picked = c.id; ctx.AudioSys.sfxClick(); render(); });
          body.querySelector('#cg-cols').appendChild(b);
        });
        [20, 50, 100, 200].forEach(v => {
          const b = document.createElement('button');
          b.className = 'px-btn ' + (bet === v ? 'green' : '');
          b.textContent = '₱' + v;
          b.addEventListener('click', () => { if (rolling) return; bet = v; ctx.AudioSys.sfxClick(); render(); });
          body.querySelector('#cg-bets').appendChild(b);
        });
        body.querySelector('#cg-roll').addEventListener('click', () => {
          if (rolling || g.money < bet) return;
          rolling = true;
          g.money -= bet;
          rollAnim = 1.0;
          resultBanner = '🎲 ROLLING DICE...';
          ctx.AudioSys.sfxClick();
          const res = [0, 1, 2].map(() => colors[Math.floor(Math.random() * 6)]);
          registerModalTimeout(() => {
            diceCols = res;
            const hits = res.filter(r => r.id === picked).length;
            if (hits > 0) {
              const win = bet * (hits + 1);
              g.money += win; g.mood = clamp(g.mood + 10, 0, 100);
              resultBanner = `🎉 ${hits}× MATCH! WON ₱${win}!`;
              ctx.AudioSys.sfxGood(); ctx.ui.addToast(`🎲 ${hits}× MATCH! Won ₱${win}!`, 'gold');
            } else {
              resultBanner = '😅 NO MATCH — TRY AGAIN!';
              ctx.AudioSys.sfxBad(); ctx.ui.addToast('🎲 No match — try another fiesta color!', 'warn');
            }
            ctx.ui.advanceTime(5);
            saveGame();
            ctx.ui.updateHUD();
            registerModalTimeout(() => render(), 650);
          }, 520);
        });
      };
      render();
    }, false);
  };

  // 4. Jeepney Car Wash Rush (Rich 480x175 Animated Sarao Jeepney + Suds & Sparkles!)
  mg.startCarWashMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 18) { ctx.ui.addToast('Pagod na! Kain muna! (needs 18 Lakas)', 'warn'); return; }
    const spots = Array.from({ length: 8 }, (_, i) => ({
      x: 68 + (i % 4) * 84 + (Math.random() - 0.5) * 28,
      y: 54 + Math.floor(i / 4) * 52 + (Math.random() - 0.5) * 14,
      clean: false, suds: 0
    }));
    let cleaned = 0;
    ctx.ui.openModal('🚿 MANG RAMON CAR WASH — Scrub the Muddy Sarao Jeepney!', (body) => {
      body.innerHTML = `<p style="margin:0 0 6px;">Click/tap all <strong>8 mud splatters</strong> to polish the Sarao Jeepney! Cleaned: <strong id="cw-cnt" style="color:#38d9a9;">0 / 8</strong></p>
        <div class="mg-stage-wrap"><canvas id="cw-cv" width="480" height="175" style="cursor:pointer;"></canvas></div>`;
      const cv = body.querySelector('#cw-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        // Sunny Carwash Bay
        const bg = gc.createLinearGradient(0, 0, 0, 175);
        bg.addColorStop(0, '#0284c7'); bg.addColorStop(0.65, '#38bdf8'); bg.addColorStop(1, '#334155');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 175);
        gc.fillStyle = '#475569'; gc.fillRect(0, 134, 480, 41);
        // Glossy Sarao Jeepney body
        gc.fillStyle = '#dc2626'; gc.fillRect(42, 34, 326, 98);
        gc.fillStyle = '#facc15'; gc.fillRect(42, 76, 326, 20);
        gc.fillStyle = '#2563eb'; gc.fillRect(42, 96, 326, 12);
        // Chrome hood & horse ornament
        gc.fillStyle = '#e2e8f0'; gc.fillRect(368, 60, 62, 72);
        gc.fillStyle = '#94a3b8'; gc.fillRect(418, 70, 12, 48);
        gc.fillStyle = '#fde047'; gc.fillRect(398, 48, 8, 12);
        // Windows & Signboard
        gc.fillStyle = '#1e293b'; gc.fillRect(62, 44, 240, 26);
        gc.fillStyle = '#fef08a'; gc.fillRect(310, 46, 52, 20);
        gc.fillStyle = '#0f172a'; gc.font = 'bold 12px monospace'; gc.fillText('CUBAO', 316, 60);
        // Wheels
        [108, 362].forEach(wx => {
          gc.fillStyle = '#0f172a'; gc.beginPath(); gc.arc(wx, 134, 24, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#cbd5e1'; gc.beginPath(); gc.arc(wx, 134, 11, 0, Math.PI * 2); gc.fill();
        });
        // Mud spots & animated soap sparkles
        spots.forEach((s, idx) => {
          if (!s.clean) {
            gc.fillStyle = '#78350f'; gc.beginPath(); gc.arc(s.x, s.y, 17, 0, Math.PI * 2); gc.fill();
            gc.fillStyle = '#92400e'; gc.beginPath(); gc.arc(s.x - 5, s.y - 4, 9, 0, Math.PI * 2); gc.fill();
          } else {
            const pulse = 6 + Math.sin(t * 7 + idx) * 3;
            gc.strokeStyle = '#e0f2fe'; gc.lineWidth = 2.2;
            gc.beginPath(); gc.moveTo(s.x - pulse, s.y); gc.lineTo(s.x + pulse, s.y);
            gc.moveTo(s.x, s.y - pulse); gc.lineTo(s.x, s.y + pulse); gc.stroke();
            gc.fillStyle = 'rgba(186,230,253,0.45)';
            gc.beginPath(); gc.arc(s.x + Math.sin(t * 3 + idx) * 6, s.y - ((t * 14 + idx * 7) % 18), 4.5, 0, Math.PI * 2); gc.fill();
          }
        });
      });

      cv.addEventListener('click', (ev) => {
        const r = cv.getBoundingClientRect();
        const mx = (ev.clientX - r.left) * (480 / r.width), my = (ev.clientY - r.top) * (175 / r.height);
        spots.forEach(s => {
          if (!s.clean && Math.hypot(mx - s.x, my - s.y) < 26) { s.clean = true; cleaned++; ctx.AudioSys.sfxCoin(); }
        });
        body.querySelector('#cw-cnt').textContent = `${cleaned} / 8`;
        if (cleaned >= 8) {
          const pay = workPayBonus(210);
          g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 18, 0, 100);
          g.dailyQuests.carwash = true; unlockAch('first_pay'); gainXP(30);
          ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🚿 +₱${pay}!`, '#38d9a9');
          ctx.ui.addToast(`🚿 Sparkle Clean Sarao Jeepney! Earned +₱${pay}!`, 'gold');
          ctx.ui.advanceTime(40); saveGame();
        }
      });
    }, false);
  };

  // 5. Halo-Halo Master Mixing Game (Randomized 7-Ingredient Customer Orders + Dynamic Crystal Glass!)
  mg.startHaloHaloMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 16) { ctx.ui.addToast('Pagod na! Kain muna! (needs 16 Lakas)', 'warn'); return; }
    const ING = [
      { id: 'sago',   lbl: '🟣 Sago & Gulaman', short: 'Sago',   col: '#a855f7' },
      { id: 'saging', lbl: '🍌 Sweet Saging',   short: 'Saging', col: '#f59e0b' },
      { id: 'monggo', lbl: '🫘 Sweet Monggo',   short: 'Monggo', col: '#b45309' },
      { id: 'ice',    lbl: '🧊 Shaved Ice',     short: 'Ice',    col: '#e0f2fe' },
      { id: 'evap',   lbl: '🥛 Evap Milk',      short: 'Evap',   col: '#fffbeb' },
      { id: 'ube',    lbl: '🍠 Ube Halaya',     short: 'Ube',    col: '#9333ea' },
      { id: 'flan',   lbl: '🍮 Leche Flan',     short: 'Flan',   col: '#facc15' }
    ];
    const CUSTOMERS = ['Ate Bea', 'Kuya Boy', 'Lola Caring', 'Manong Taho', 'Aling Nena', 'Kapitan Tiago'];
    const makeRandomOrder = (cupNum) => {
      const bases = ['sago', 'saging', 'monggo'].sort(() => Math.random() - 0.5).slice(0, cupNum === 0 ? 1 : 2);
      const tops = ['ube', 'flan'].sort(() => Math.random() - 0.5);
      const useEvap = Math.random() < 0.8 || cupNum === 2;
      const topPick = cupNum === 2 ? tops : [tops[0]];
      const seq = [...bases, 'ice', ...(useEvap ? ['evap'] : []), ...topPick];
      return {
        customer: CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)],
        seq
      };
    };

    const orders = [makeRandomOrder(0), makeRandomOrder(1), makeRandomOrder(2)];
    let cups = 0;
    let added = [];
    let shakeTimer = 0;

    ctx.ui.openModal('🍧 ALING CELIA HALO-HALO MIXING RUSH — Match 3 Custom Orders!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;font-size:18px;margin-bottom:6px;gap:6px;flex-wrap:wrap;">
        <span>Customer: <strong id="hh-cust" style="color:#38bdf8;">${orders[0].customer}</strong></span>
        <span>Served: <strong id="hh-cups" style="color:#ffd166;">0 / 3</strong></span></div>
        <div class="mg-order-box" id="hh-ticket" style="padding:8px 10px;margin:0 0 8px;text-align:left;font-size:17px;"></div>
        <div class="mg-stage-wrap"><canvas id="hh-cv" width="480" height="165"></canvas></div>
        <div class="mg-grid" id="hh-g" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr));"></div>`;

      const renderTicket = (note = '') => {
        const ord = orders[Math.min(cups, 2)];
        const custEl = body.querySelector('#hh-cust');
        if (custEl) custEl.textContent = ord.customer;
        const tk = body.querySelector('#hh-ticket');
        if (!tk) return;
        const pills = ord.seq.map((id, idx) => {
          const meta = ING.find(x => x.id === id);
          const done = idx < added.length;
          const cur = idx === added.length;
          const bg = done ? 'rgba(74,222,128,0.25)' : (cur ? 'rgba(250,204,21,0.3)' : 'rgba(255,255,255,0.06)');
          const bd = done ? '#4ade80' : (cur ? '#fde047' : '#475569');
          return `<span style="display:inline-block;padding:2px 7px;margin:2px;border-radius:999px;background:${bg};border:1.5px solid ${bd};color:${done ? '#86efac' : (cur ? '#fef08a' : '#cbd5e1')};font-size:15px;">${done ? '✅ ' : (cur ? '👉 ' : '')}${meta ? meta.lbl : id}</span>`;
        }).join(' → ');
        tk.innerHTML = `<div style="margin-bottom:3px;color:#93c5fd;font-size:15px;">📋 Order Ticket (Mix in Exact Order!)${note ? ` · <strong style="color:#fb7185;">${note}</strong>` : ''}</div><div>${pills}</div>`;
      };
      renderTicket();

      const cv = body.querySelector('#hh-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - 0.08);
        const sx = shakeTimer > 0 ? Math.sin(t * 55) * 6 * shakeTimer : 0;
        const bg = gc.createLinearGradient(0, 0, 0, 165);
        bg.addColorStop(0, '#3b0764'); bg.addColorStop(1, '#1e1b4b');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 165);
        gc.fillStyle = '#78350f'; gc.fillRect(0, 134, 480, 31);

        // Completed Halo-Halo cups on left counter
        for (let c = 0; c < 3; c++) {
          gc.globalAlpha = c < cups ? 1 : 0.22;
          gc.fillStyle = '#c084fc'; gc.fillRect(30 + c * 38, 102, 22, 32);
          gc.fillStyle = '#facc15'; gc.fillRect(32 + c * 38, 96, 18, 7);
          gc.globalAlpha = 1;
        }

        // Main Hero Tall Halo-Halo Crystal Glass at center (dynamically renders player's exact layers!)
        gc.save(); gc.translate(sx, 0);
        gc.fillStyle = 'rgba(224,242,254,0.16)';
        gc.beginPath(); gc.moveTo(205, 42); gc.lineTo(275, 42); gc.lineTo(265, 138); gc.lineTo(215, 138); gc.closePath(); gc.fill();

        const has = (id) => added.includes(id);
        let bottomY = 136;
        if (has('sago')) {
          gc.fillStyle = '#7e22ce'; gc.fillRect(216, bottomY - 18, 48, 18);
          ['#f472b6', '#4ade80', '#facc15', '#c084fc'].forEach((col, i) => {
            gc.fillStyle = col; gc.beginPath(); gc.arc(224 + i * 10, bottomY - 9 + (i % 2) * 3, 3.8, 0, Math.PI * 2); gc.fill();
          });
          bottomY -= 16;
        }
        if (has('saging')) {
          gc.fillStyle = '#d97706'; gc.fillRect(215, bottomY - 16, 50, 16);
          gc.fillStyle = '#fde047';
          for (let i = 0; i < 4; i++) { gc.beginPath(); gc.ellipse(223 + i * 11, bottomY - 8, 5, 3.5, 0.2, 0, Math.PI * 2); gc.fill(); }
          bottomY -= 15;
        }
        if (has('monggo')) {
          gc.fillStyle = '#78350f'; gc.fillRect(214, bottomY - 15, 52, 15);
          gc.fillStyle = '#f59e0b';
          for (let i = 0; i < 6; i++) { gc.beginPath(); gc.arc(220 + i * 8, bottomY - 7 + (i % 2) * 3, 2.8, 0, Math.PI * 2); gc.fill(); }
          bottomY -= 14;
        }
        if (has('ice')) {
          const iceBase = Math.min(114, bottomY);
          gc.fillStyle = '#e0f2fe';
          gc.beginPath(); gc.moveTo(210, iceBase); gc.lineTo(270, iceBase); gc.lineTo(268, 60); gc.lineTo(240, 44); gc.lineTo(212, 60); gc.closePath(); gc.fill();
        }
        if (has('evap')) {
          gc.fillStyle = 'rgba(255,251,235,0.9)';
          gc.beginPath(); gc.arc(240, 72, 24, Math.PI, 0); gc.fill();
          gc.fillRect(220, 72, 8, 28); gc.fillRect(248, 72, 8, 24);
        }
        if (has('ube')) {
          gc.fillStyle = '#9333ea'; gc.beginPath(); gc.arc(231, 45, 16, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#c084fc'; gc.beginPath(); gc.arc(226, 41, 5.5, 0, Math.PI * 2); gc.fill();
        }
        if (has('flan')) {
          gc.fillStyle = '#facc15'; gc.fillRect(241, 31, 26, 15);
          gc.fillStyle = '#b45309'; gc.fillRect(241, 29, 26, 5);
        }

        // Glass Rim & Long Mixing Spoon
        gc.strokeStyle = '#bae6fd'; gc.lineWidth = 3;
        gc.beginPath(); gc.moveTo(205, 42); gc.lineTo(275, 42); gc.lineTo(265, 138); gc.lineTo(215, 138); gc.closePath(); gc.stroke();
        gc.strokeStyle = '#cbd5e1'; gc.lineWidth = 4;
        gc.beginPath(); gc.moveTo(260, 118); gc.lineTo(294, 18 + Math.sin(t * 3) * 2); gc.stroke();
        gc.restore();

        const ord = orders[Math.min(cups, 2)];
        gc.fillStyle = '#fde68a'; gc.font = 'bold 16px VT323, monospace';
        gc.fillText(`CUP ${Math.min(cups + 1, 3)} / 3`, 346, 68);
        gc.fillStyle = '#93c5fd'; gc.fillText(`MIXED: ${added.length} / ${ord.seq.length}`, 346, 92);
      });

      const grid = body.querySelector('#hh-g');
      ING.forEach(it => {
        const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = it.lbl;
        b.dataset.ingId = it.id;
        b.addEventListener('click', () => {
          const ord = orders[Math.min(cups, 2)];
          if (!ord || cups >= 3) return;
          const expected = ord.seq[added.length];
          if (it.id === expected) {
            ctx.AudioSys.sfxCoin();
            added.push(it.id);
            renderTicket();
            if (added.length >= ord.seq.length) {
              cups++;
              body.querySelector('#hh-cups').textContent = `${cups} / 3`;
              if (cups >= 3) {
                registerModalTimeout(() => {
                  const pay = workPayBonus(210);
                  g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay;
                  g.energy = clamp(g.energy - 16, 0, 100); g.mood = clamp(g.mood + 14, 0, 100);
                  g.dailyQuests.halohalo = true; unlockAch('first_pay'); gainXP(32);
                  ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
                  ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🍧 +₱${pay}!`, '#ffd166');
                  ctx.ui.addToast(`🍧 Custom Halo-Halo Mix Master! Earned +₱${pay}!`, 'gold');
                  ctx.ui.advanceTime(35); saveGame();
                }, 260);
                return;
              }
              registerModalTimeout(() => {
                added = [];
                renderTicket();
              }, 280);
            }
          } else {
            ctx.AudioSys.sfxBad();
            shakeTimer = 1;
            added = [];
            renderTicket('Wrong scoop! Check order!');
          }
        });
        grid.appendChild(b);
      });
    }, false);
  };

  // 6. Classic Pinoy Sipa Kick-Up Challenge (Animated 2D Courtyard + Lakas cost + 1x/day prize!)
  mg.startSipaMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 10) { ctx.ui.addToast('💧 Pagod na ang tuhod! Kain muna (needs 10 Lakas).', 'warn'); return; }
    let y = 18, vy = 0, kicks = 0, alive = true, ringFlash = 0;
    const prizeAlreadyWon = !g.creativeMode && g.flags.sipaPrizeDay === g.day;

    ctx.ui.openModal('🦶 CLASSIC PINOY SIPA CHALLENGE — Hit 10 Kicks!', (body) => {
      body.innerHTML = `<p style="margin:0 0 6px;">Tap <strong>KICK [SPACE]</strong> when the colorful feathered Sipa enters the green zone! Kicks: <strong id="sp-k" style="color:#ffd166;">0 / 10</strong></p>
        <div class="mg-stage-wrap"><canvas id="sp-cv" width="480" height="170"></canvas></div>
        <div style="text-align:center;margin-top:8px;"><button class="px-btn primary" id="bl-hit" data-space-act="1" style="padding:11px 28px;">🦶 KICK SIPA! [SPACE]</button></div>`;
      const cv = body.querySelector('#sp-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        ringFlash = Math.max(0, ringFlash - 0.08);
        const bg = gc.createLinearGradient(0, 0, 0, 170);
        bg.addColorStop(0, '#0c4a6e'); bg.addColorStop(0.75, '#1e293b'); bg.addColorStop(1, '#475569');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 170);
        // Green sweet kick zone
        gc.fillStyle = 'rgba(34,197,94,0.28)'; gc.fillRect(0, 102, 480, 52);
        gc.strokeStyle = '#4ade80'; gc.setLineDash([8, 6]); gc.lineWidth = 2;
        gc.beginPath(); gc.moveTo(0, 102); gc.lineTo(480, 102); gc.stroke(); gc.setLineDash([]);
        // Shockwave ring on kick
        if (ringFlash > 0) {
          gc.strokeStyle = `rgba(250,204,21,${ringFlash})`; gc.lineWidth = 3;
          gc.beginPath(); gc.arc(240, 128, (1 - ringFlash) * 70 + 14, 0, Math.PI * 2); gc.stroke();
        }
        // Feathered Pinoy Sipa washer
        gc.save(); gc.translate(240, y); gc.rotate(Math.sin(t * 10) * 0.28);
        const fCols = ['#ef4444', '#facc15', '#38bdf8', '#f472b6', '#4ade80'];
        fCols.forEach((fc, i) => {
          gc.fillStyle = fc;
          gc.beginPath(); gc.moveTo(0, 0); gc.lineTo(-14 + i * 7, -26); gc.lineTo(-9 + i * 7, -28); gc.closePath(); gc.fill();
        });
        gc.fillStyle = '#cbd5e1'; gc.beginPath(); gc.ellipse(0, 3, 13, 6, 0, 0, Math.PI * 2); gc.fill();
        gc.strokeStyle = '#0f172a'; gc.lineWidth = 2; gc.stroke();
        gc.restore();
      });

      const loopId = registerModalInterval(() => {
        if (!alive) { clearInterval(loopId); return; }
        vy += 0.24; y += vy;
        if (y < 24) { y = 24; vy = 0.4; }
        if (y > 152) {
          y = 152; vy = -2.6; kicks = Math.max(0, kicks - 1);
          const kEl = body.querySelector('#sp-k'); if (kEl) kEl.textContent = `${kicks} / 10`;
        }
      }, 28);

      body.querySelector('#bl-hit').addEventListener('click', () => {
        if (!alive) return;
        if (y >= 98 && y <= 156) {
          vy = -5.4; kicks++; ringFlash = 1; ctx.AudioSys.sfxJump();
          body.querySelector('#sp-k').textContent = `${kicks} / 10`;
          if (kicks >= 10) {
            alive = false; clearInterval(loopId); ctx.ui.closeModal();
            g.energy = clamp(g.energy - 10, 0, 100);
            g.mood = clamp(g.mood + 24, 0, 100);
            g.dailyQuests.sipa = true;
            gainXP(25); ctx.AudioSys.sfxGood();
            if (!prizeAlreadyWon) {
              g.flags.sipaPrizeDay = g.day;
              g.money += 140; g.dailyIncome = (g.dailyIncome || 0) + 140;
              ctx.ui.addToast('🦶 SIPA CHAMPION! +₱140 & +24 Saya! (Daily cash prize)', 'gold');
            } else {
              ctx.ui.addToast('🦶 SIPA PRACTICE WIN! +24 Saya & +25 XP!', 'gold');
            }
            ctx.ui.advanceTime(25);
            saveGame();
          }
        } else ctx.AudioSys.sfxBad();
      });
    }, false);
  };

  // 7. Barangay Side-Quest Bulletin Board
  mg.openBulletinBoard = () => {
    const g = ctx.game;
    ctx.ui.openModal('📋 BARANGAY MALIGAYA SIDE-QUEST BULLETIN BOARD', (body) => {
      const qs = [
        { k: 'sipa',     n: '🦶 Win the Plaza Sipa Challenge (10 Kicks)',           d: 'Reward: +₱150 · +25 XP · +2 Karma', play: () => { ctx.ui.closeModal(); mg.startSipaMinigame(); } },
        { k: 'carwash',  n: '🚿 Wash a Muddy Jeepney at Mang Ramon Car Wash',       d: 'Reward: +₱150 · +25 XP · +2 Karma', play: () => { ctx.ui.closeModal(); mg.startCarWashMinigame(); } },
        { k: 'halohalo', n: '🍧 Serve 3 Halo-Halo Cups at Aling Celia Stand',       d: 'Reward: +₱150 · +25 XP · +2 Karma', play: () => { ctx.ui.closeModal(); mg.startHaloHaloMinigame(); } }
      ];
      body.innerHTML = `<p style="margin-top:0;">Complete daily Barangay favors for bonus cash, XP &amp; Karma! (Refreshes every morning)</p><div class="item-list" id="bb-l"></div>`;
      qs.forEach(q => {
        const done = !!g.dailyQuests[q.k];
        const claimed = !!(g.dailyQuests.claimed && g.dailyQuests.claimed[q.k]);
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${claimed ? '✅' : (done ? '🎁' : '📌')} ${q.n}</div><div class="item-desc">${q.d}</div></div>`;
        const b = document.createElement('button');
        b.className = 'px-btn ' + (claimed ? '' : (done ? 'green' : 'primary'));
        b.textContent = claimed ? 'CLAIMED' : (done ? 'CLAIM ₱150' : 'PLAY');
        b.disabled = claimed;
        b.addEventListener('click', () => {
          if (done && !claimed) {
            if (!g.dailyQuests.claimed) g.dailyQuests.claimed = {};
            g.dailyQuests.claimed[q.k] = true; g.money += 150; g.dailyIncome = (g.dailyIncome || 0) + 150; g.karma += 2; gainXP(25);
            ctx.AudioSys.sfxGood(); ctx.ui.addToast('🎁 Side Quest Reward Claimed! +₱150 & +2 Karma!', 'gold');
            saveGame(); mg.openBulletinBoard();
          } else q.play();
        });
        r.appendChild(b); body.querySelector('#bb-l').appendChild(r);
      });

      const hdr = document.createElement('div');
      hdr.style.cssText = 'margin:12px 0 6px;font-size:17px;color:#86efac;font-weight:bold;';
      hdr.textContent = '🌾 NEIGHBOR FARM & CREEK REQUESTS (Fresh Produce Orders!)';
      body.appendChild(hdr);
      const reqList = document.createElement('div'); reqList.className = 'item-list';
      const todayReqs = [
        FARM_REQUEST_POOL[(g.day - 1) % FARM_REQUEST_POOL.length],
        FARM_REQUEST_POOL[(g.day + 1) % FARM_REQUEST_POOL.length],
        FARM_REQUEST_POOL[(g.day + 3) % FARM_REQUEST_POOL.length]
      ];
      todayReqs.forEach(rq => {
        const done = !!(g.farmRequestsDone && g.farmRequestsDone[rq.id]);
        const have = g.inventory[rq.reqId] || 0;
        const itm = ITEMS[rq.reqId];
        const r = document.createElement('div'); r.className = 'item-row';
        r.innerHTML = `<div class="item-info"><div class="item-name">${rq.avatar} ${rq.npc} — ${itm ? itm.icon + ' ' + itm.name : rq.reqId} ×${rq.qty}</div>
          <div class="item-desc">"${rq.text}" (Have: ${have}/${rq.qty} · Reward: ₱${rq.reward} + ❤️ + 2 Karma)</div></div>`;
        const b = document.createElement('button');
        b.className = 'px-btn ' + (done ? '' : 'green');
        b.textContent = done ? 'DELIVERED ✓' : `DELIVER (+₱${rq.reward})`;
        b.disabled = done || have < rq.qty;
        b.addEventListener('click', () => {
          g.inventory[rq.reqId] -= rq.qty;
          if (!g.farmRequestsDone) g.farmRequestsDone = {};
          g.farmRequestsDone[rq.id] = true;
          g.money += rq.reward; g.dailyIncome = (g.dailyIncome || 0) + rq.reward; g.karma += 2; gainXP(35);
          addHeart(rq.heart, rq.npc, 1);
          ctx.AudioSys.sfxGood();
          ctx.ui.addToast(`🌾 Delivered to ${rq.npc}! +₱${rq.reward} & +1 Heart!`, 'gold');
          saveGame(); mg.openBulletinBoard();
        });
        r.appendChild(b); reqList.appendChild(r);
      });
      body.appendChild(reqList);
    });
  };

  // 8. Kanto Bilyaran 3-Ball Pool — FIXED WINNABLE TIMING + RICH 480×210 ANIMATED 2D POOL TABLE!
  mg.startBilyaranMinigame = () => {
    const g = ctx.game;
    if (g.flags.bilyaranWinsDay !== g.day) { g.flags.bilyaranWinsDay = g.day; g.flags.bilyaranWinsCnt = 0; }
    const practiceOnly = !g.creativeMode && (g.flags.bilyaranWinsCnt || 0) >= 2;
    if (!g.creativeMode && g.energy < 12) { ctx.ui.addToast('💧 Pagod na! Kain muna bago mag-bilyar (needs 12 Lakas).', 'warn'); return; }
    if (!practiceOnly && !g.creativeMode && g.money < 40) { ctx.ui.addToast('🎱 Need ₱40 table wager to play Cash Match!', 'warn'); return; }
    if (!practiceOnly && !g.creativeMode) g.money -= 40;

    let pots = 0, bullseyes = 0, shots = 0, pos = 12, dir = 1, shooting = false;
    let shotAnim = null, statusTxt = 'STRIKE INSIDE THE GREEN ZONE (GOLD = +₱30 EFREN BONUS!)';
    const balls = [
      { num: '1', col: '#facc15', x: 310, y: 66, potted: false },
      { num: '2', col: '#3b82f6', x: 344, y: 105, potted: false },
      { num: '8', col: '#111827', x: 310, y: 144, potted: false }
    ];

    ctx.ui.openModal(`🎱 KANTO BILYARAN — Efren 3-Ball Trick Shot ${practiceOnly ? '(Practice)' : '(₱40 Wager)'}`, (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;margin-bottom:6px;">
        <span>🎱 Shot: <strong id="bl-n" style="color:#ffd166;">1 / 3</strong></span>
        <span>Potted: <strong id="bl-p" style="color:#4ade80;">0 / 3</strong> (2+ Wins!)</span>
        <span>⭐ Efren Bonus: <strong id="bl-b" style="color:#facc15;">0</strong></span></div>
        <div class="mg-stage-wrap"><canvas id="bl-cv" width="480" height="210"></canvas></div>
        <div class="mg-order-box" style="padding:10px 14px;">
          <div style="font-size:16px;color:#cbd5e1;" id="bl-msg">${statusTxt}</div>
          <div class="grill-bar-wrap">
            <div class="grill-sweet" style="left:32%;width:36%;"></div>
            <div class="grill-bullseye" style="left:44%;width:12%;"></div>
            <div class="grill-cursor" id="bl-cur"></div>
          </div>
        </div>
        <div style="text-align:center;"><button class="px-btn green" id="bl-hit" data-space-act="1" style="padding:11px 28px;font-size:13px;">🎱 SHOOT CUE! [SPACE]</button></div>`;

      const cv = body.querySelector('#bl-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        // Mahogany rail frame
        gc.fillStyle = '#451a03'; gc.fillRect(0, 0, 480, 210);
        gc.fillStyle = '#78350f'; gc.fillRect(8, 8, 464, 194);
        // Emerald felt + overhead lamp radial glow
        const felt = gc.createRadialGradient(240, 105, 20, 240, 105, 220);
        felt.addColorStop(0, '#16a34a'); felt.addColorStop(0.65, '#15803d'); felt.addColorStop(1, '#14532d');
        gc.fillStyle = felt; gc.fillRect(22, 22, 436, 166);
        // Brass diamonds along rail
        gc.fillStyle = '#fde047';
        [120, 240, 360].forEach(dx => {
          gc.fillRect(dx - 3, 13, 6, 4); gc.fillRect(dx - 3, 193, 6, 4);
        });
        // 6 Leather Pockets
        const pockets = [[26, 26], [240, 22], [454, 26], [26, 184], [240, 188], [454, 184]];
        pockets.forEach(([px, py]) => {
          gc.fillStyle = '#090d16'; gc.beginPath(); gc.arc(px, py, 14, 0, Math.PI * 2); gc.fill();
          gc.strokeStyle = '#ca8a04'; gc.lineWidth = 2; gc.stroke();
        });

        const activeBall = balls[Math.min(shots, 2)];
        let cueX = 132, cueY = 105;
        let stickPull = Math.sin(t * 5) * 6;
        if (shotAnim) {
          shotAnim.p = (performance.now() - shotAnim.t0) / 400;
          const u = Math.min(1, shotAnim.p);
          if (u < 0.45) {
            const cu = u / 0.45;
            stickPull = -14 + cu * 24;
            cueX = 132 + (shotAnim.bx - 18 - 132) * cu;
            cueY = 105 + (shotAnim.by - 105) * cu;
          } else {
            const bu = (u - 0.45) / 0.55;
            cueX = shotAnim.bx - 18 - bu * 14;
            cueY = shotAnim.by;
            const targetPkt = shotAnim.hit ? [454, shotAnim.by < 105 ? 26 : 184] : [438, shotAnim.by < 105 ? 88 : 122];
            shotAnim.ball.x = shotAnim.bx + (targetPkt[0] - shotAnim.bx) * bu;
            shotAnim.ball.y = shotAnim.by + (targetPkt[1] - shotAnim.by) * bu;
            if (shotAnim.hit && bu > 0.9) shotAnim.ball.potted = true;
          }
          if (shotAnim.p >= 1.05) { shotAnim = null; shooting = false; }
        }

        // Aim laser line to current target ball
        if (!shotAnim && activeBall && !activeBall.potted) {
          gc.strokeStyle = 'rgba(255,255,255,0.42)'; gc.setLineDash([6, 6]); gc.lineWidth = 1.6;
          gc.beginPath(); gc.moveTo(cueX, cueY); gc.lineTo(activeBall.x, activeBall.y); gc.stroke(); gc.setLineDash([]);
          // Cue Stick behind cue ball
          const ang = Math.atan2(activeBall.y - cueY, activeBall.x - cueX);
          gc.save(); gc.translate(cueX, cueY); gc.rotate(ang);
          gc.fillStyle = '#d97706'; gc.fillRect(-130 - stickPull, -3.5, 110, 7);
          gc.fillStyle = '#fef3c7'; gc.fillRect(-28 - stickPull, -2.5, 12, 5);
          gc.fillStyle = '#38bdf8'; gc.fillRect(-18 - stickPull, -2.5, 4, 5);
          gc.restore();
        }

        // Cue Ball
        gc.fillStyle = '#f8fafc'; gc.beginPath(); gc.arc(cueX, cueY, 11, 0, Math.PI * 2); gc.fill();
        gc.fillStyle = 'rgba(255,255,255,0.85)'; gc.beginPath(); gc.arc(cueX - 3, cueY - 3, 3.5, 0, Math.PI * 2); gc.fill();

        // Object Balls (1, 2, 8)
        balls.forEach(bl => {
          if (bl.potted) return;
          gc.fillStyle = bl.col; gc.beginPath(); gc.arc(bl.x, bl.y, 12, 0, Math.PI * 2); gc.fill();
          gc.strokeStyle = 'rgba(0,0,0,0.45)'; gc.lineWidth = 1.5; gc.stroke();
          gc.fillStyle = '#fff'; gc.beginPath(); gc.arc(bl.x, bl.y, 5.5, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#0f172a'; gc.font = 'bold 10px monospace'; gc.textAlign = 'center';
          gc.fillText(bl.num, bl.x, bl.y + 3.5); gc.textAlign = 'left';
        });
      });

      const cur = body.querySelector('#bl-cur');
      // Fair, smooth, winnable speed (2.1 -> 2.6 -> 3.1 per 24ms)
      const timerId = registerModalInterval(() => {
        if (shooting) return;
        pos += dir * (2.1 + shots * 0.5);
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#bl-hit').addEventListener('click', () => {
        if (shooting || shots >= 3) return;
        shooting = true;
        const ball = balls[shots];
        const center = pos + 2;
        const hit = center >= 32 && center <= 68;
        const gold = center >= 44 && center <= 56;
        shots++;
        shotAnim = { p: 0, t0: performance.now(), ball, bx: ball.x, by: ball.y, hit };
        registerModalTimeout(() => {
          if (hit) ball.potted = true;
          shotAnim = null;
          shooting = false;
        }, 420);
        if (hit) {
          pots++;
          if (gold) bullseyes++;
          body.querySelector('#bl-msg').textContent = gold ? '⭐ GOLDEN EFREN SHOT! (+₱30 Bonus!)' : '🎱 NICE TUMBOK! POTTED!';
          ctx.AudioSys.sfxCoin();
        } else {
          body.querySelector('#bl-msg').textContent = '💨 MISSED POCKET! Aim for the green bar!';
          ctx.AudioSys.sfxBad();
        }
        body.querySelector('#bl-p').textContent = `${pots} / 3`;
        body.querySelector('#bl-b').textContent = bullseyes;
        if (shots >= 3) {
          clearInterval(timerId);
          registerModalTimeout(() => {
            ctx.ui.closeModal();
            g.energy = clamp(g.energy - 12, 0, 100);
            if (pots >= 2) {
              g.mood = clamp(g.mood + 18, 0, 100);
              gainXP(32); ctx.AudioSys.sfxGood();
              if (!practiceOnly) {
                g.flags.bilyaranWinsCnt = (g.flags.bilyaranWinsCnt || 0) + 1;
                const baseWin = pots === 3 ? 240 : 150;
                const pay = workPayBonus(baseWin + bullseyes * 30);
                g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay;
                ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🎱 +₱${pay} TUMBOK!`, '#4ade80');
                ctx.ui.addToast(`🎱 Tumbok! Potted ${pots}/3! Won ₱${pay}${bullseyes ? ` (incl. ${bullseyes}× Efren Bonus!)` : ''} (${g.flags.bilyaranWinsCnt}/2 daily wins)`, 'gold');
              } else {
                ctx.ui.addToast(`🎱 Practice Victory (${pots}/3)! +18 Saya & +32 XP! (Cash matches reset tomorrow)`, 'gold');
              }
            } else {
              ctx.ui.addToast(`🎱 Potted ${pots}/3 (need 2+ to win). ${practiceOnly ? 'Good practice!' : 'Lost ₱40 table wager.'}`, 'warn');
            }
            ctx.ui.advanceTime(40); saveGame();
          }, 520);
        } else {
          body.querySelector('#bl-n').textContent = `${shots + 1} / 3`;
        }
      });
    }, false);
  };

  // 9. Jeepney Konduktor Sukli Rush
  mg.startKonduktorMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 22) { ctx.ui.addToast('💧 Pagod na! Kain muna bago mag-Konduktor (needs 22 Lakas).', 'warn'); return; }
    let score = 0, round = 0;
    const makeQ = () => {
      const pax = 1 + Math.floor(Math.random() * 4), fare = 13, total = pax * fare;
      const bill = total <= 20 ? 20 : (total <= 50 ? 50 : 100), ans = bill - total;
      const opts = [ans, ans + 3, Math.max(0, ans - 2), ans + 7].sort(() => Math.random() - 0.5);
      return { q: `"Bayad po! ${pax} pasahero (₱${fare} ea), galing sa ₱${bill}!" Magkano ang sukli?`, opts, ans };
    };
    function nextR() {
      const q = makeQ();
      ctx.ui.openModal(`🚌 JEEPNEY KONDUKTOR — Sukli Rush (${round + 1}/4)`, (body) => {
        body.innerHTML = `<div class="mg-order-box"><div style="font-size:20px;color:#ffd166;">${q.q}</div></div><div class="mg-grid" id="kd-g"></div>`;
        q.opts.forEach(o => {
          const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = `₱${o}`;
          b.addEventListener('click', () => {
            if (o === q.ans) { score++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
            round++;
            if (round < 4) nextR();
            else {
              ctx.ui.closeModal();
              const pay = workPayBonus(160 + score * 50);
              g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 22, 0, 100); unlockAch('first_pay'); gainXP(35);
              ctx.AudioSys.sfxGood();
              ctx.ui.addToast(`🚌 Konduktor Shift done (${score}/4 exact sukli)! +₱${pay}!`, 'gold');
              ctx.ui.advanceTime(120); saveGame();
            }
          });
          body.querySelector('#kd-g').appendChild(b);
        });
      }, false);
    }
    nextR();
  };

  // 10. Makati BPO Night Shift
  mg.startBPONightShift = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 30) { ctx.ui.addToast('💧 Too tired for BPO Night Shift (needs 30 Lakas)!', 'warn'); return; }
    let score = 0, idx = 0;
    const tickets = [
      { q: 'Caller: "My parcel is 2 days late!" Best response?', opts: ['"Wait lang po sir."', '"I sincerely apologize! Let me expedite your tracking right now."', '"Call back tomorrow."'], ans: 1 },
      { q: 'Caller: "I was double-charged on my card!"', opts: ['"I will process an immediate refund and send your reference #."', '"Not our fault."', '"Try restarting your phone."'], ans: 0 },
      { q: 'Caller: "Thank you for helping me!"', opts: ['"Okay bye."', '"My pleasure! Is there anything else I can assist you with today?"', '"Rate me 5 stars!"'], ans: 1 }
    ];
    function showT() {
      const t = tickets[idx];
      ctx.ui.openModal(`🎧 MAKATI BPO NIGHT SHIFT (${idx + 1}/3)`, (body) => {
        body.innerHTML = `<div class="mg-order-box"><div style="font-size:19px;color:#38bdf8;">${t.q}</div></div><div class="item-list" id="bp-o"></div>`;
        t.opts.forEach((o, oi) => {
          const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = o;
          b.addEventListener('click', () => {
            if (oi === t.ans) { score++; ctx.AudioSys.sfxGood(); } else ctx.AudioSys.sfxBad();
            idx++;
            if (idx < tickets.length) showT();
            else {
              ctx.ui.closeModal();
              const pay = workPayBonus(320 + score * 80, true);
              g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 30, 0, 100); unlockAch('first_pay'); gainXP(45);
              ctx.ui.addToast(`🎧 BPO Shift Complete (${score}/3 CSAT)! Earned ₱${pay}!`, 'gold');
              ctx.ui.advanceTime(180); saveGame();
            }
          });
          body.querySelector('#bp-o').appendChild(b);
        });
      }, false);
    }
    showT();
  };

  // 11. Ihaw-Ihaw Grill Master (Rich 480×165 Glowing Embers, Smoke & Flipping Skewers!)
  mg.startIhawMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 20) { ctx.ui.addToast('💧 Pagod na! Kain muna bago mag-ihaw (needs 20 Lakas).', 'warn'); return; }
    let flips = 0, hits = 0, pos = 10, dir = 1, flipFlash = 0;
    const skewerStates = ['raw', 'raw', 'raw', 'raw', 'raw'];
    ctx.ui.openModal('🔥 IHAW-IHAW GRILL MASTER!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;margin-bottom:6px;">
        <span>🍢 Skewer: <strong id="ih-n" style="color:#ffd166;">1 / 5</strong></span>
        <span>🔥 Perfect Flips: <strong id="ih-h" style="color:#4ade80;">0</strong></span></div>
        <div class="mg-stage-wrap"><canvas id="ih-cv" width="480" height="165"></canvas></div>
        <div class="mg-order-box"><div class="grill-bar-wrap"><div class="grill-sweet" style="left:32%;width:36%;"></div><div class="grill-bullseye" style="left:45%;width:10%;"></div><div class="grill-cursor" id="ih-cur"></div></div></div>
        <div style="text-align:center;"><button class="px-btn primary" id="ih-flip" data-space-act="1" style="padding:11px 28px;">🔥 FLIP SKEWER! [SPACE]</button></div>`;

      const cv = body.querySelector('#ih-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        flipFlash = Math.max(0, flipFlash - 0.08);
        gc.fillStyle = '#1c1018'; gc.fillRect(0, 0, 480, 165);
        // Grill metal body & glowing red-orange charcoal embers
        gc.fillStyle = '#292524'; gc.fillRect(36, 78, 408, 72);
        const ember = gc.createLinearGradient(0, 82, 0, 145);
        ember.addColorStop(0, '#f97316'); ember.addColorStop(0.5, '#dc2626'); ember.addColorStop(1, '#450a0a');
        gc.fillStyle = ember; gc.fillRect(48, 86, 384, 54);
        for (let e = 0; e < 18; e++) {
          const glow = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + e * 1.1));
          gc.fillStyle = `rgba(253,224,71,${glow})`;
          gc.beginPath(); gc.arc(64 + e * 21, 114 + Math.sin(e * 3) * 14, 5 + (e % 3), 0, Math.PI * 2); gc.fill();
        }
        // Grill grate bars
        gc.strokeStyle = '#78716c'; gc.lineWidth = 2.5;
        for (let r = 0; r < 6; r++) {
          gc.beginPath(); gc.moveTo(46, 86 + r * 10); gc.lineTo(434, 86 + r * 10); gc.stroke();
        }
        // 5 Isaw / Pork BBQ Skewers
        skewerStates.forEach((st, i) => {
          const sx = 92 + i * 74;
          const active = i === flips;
          const lift = active ? Math.sin(t * 9) * 3 + flipFlash * 22 : 0;
          gc.strokeStyle = '#fde68a'; gc.lineWidth = 3;
          gc.beginPath(); gc.moveTo(sx, 146 - lift); gc.lineTo(sx, 50 - lift); gc.stroke();
          gc.fillStyle = st === 'perfect' ? '#b45309' : (st === 'burnt' ? '#1c1917' : '#fb7185');
          for (let m = 0; m < 4; m++) {
            gc.beginPath(); gc.ellipse(sx, 68 + m * 14 - lift, 11, 6, 0, 0, Math.PI * 2); gc.fill();
          }
          if (active) {
            gc.fillStyle = '#fde047'; gc.font = 'bold 14px VT323, monospace'; gc.textAlign = 'center';
            gc.fillText('▼', sx, 38 - lift); gc.textAlign = 'left';
          }
        });
        // Rising aromatic smoke puffs
        for (let s = 0; s < 7; s++) {
          const sy = 80 - ((t * 36 + s * 22) % 75);
          const sx = 88 + s * 54 + Math.sin(t * 2 + s) * 12;
          gc.fillStyle = `rgba(226,232,240,${Math.max(0, (sy / 80) * 0.25)})`;
          gc.beginPath(); gc.arc(sx, sy, 14 + (80 - sy) * 0.14, 0, Math.PI * 2); gc.fill();
        }
      });

      const cur = body.querySelector('#ih-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 2.5;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#ih-flip').addEventListener('click', () => {
        const center = pos + 2;
        const ok = center >= 32 && center <= 68;
        skewerStates[flips] = ok ? 'perfect' : 'burnt';
        flips++; flipFlash = 1;
        if (ok) { hits++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
        body.querySelector('#ih-h').textContent = hits;
        if (flips >= 5) {
          clearInterval(timerId);
          registerModalTimeout(() => {
            const pay = workPayBonus(140 + hits * 28);
            g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 22, 0, 100); unlockAch('first_pay');
            addHeart('kuyaboy', 'Kuya Boy'); gainXP(30); ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
            ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🔥 +₱${pay}!`, '#ffd166');
            ctx.ui.addToast(`🔥 Grill Shift Done (${hits}/5 perfect)! Earned +₱${pay}!`, 'gold');
            ctx.ui.advanceTime(120); saveGame();
          }, 260);
        } else body.querySelector('#ih-n').textContent = `${flips + 1} / 5`;
      });
    }, false);
  };

  // 12. Karinderya Turo-Turo Rush
  mg.startKarinderyaMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 25) { ctx.ui.addToast('💧 Pagod na! Kain muna bago mag-Karinderya shift (needs 25 Lakas).', 'warn'); return; }
    let score = 0, timeLeft = 18;
    let cur = KARINDERYA_DISHES[Math.floor(Math.random() * 4)];
    ctx.ui.openModal('🍽️ KARINDERYA RUSH!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;"><span>⏱️ <strong id="mg-t" style="color:#ff6b4a;">18s</strong></span><span>🍽️ Orders Served: <strong id="mg-s" style="color:#4ade80;">0</strong></span></div>
        <div class="mg-order-box"><div class="mg-big" id="mg-ord">"Pabili po ng ${cur.label}!"</div></div>
        <div class="mg-grid" id="mg-g"></div>`;
      KARINDERYA_DISHES.forEach(d => {
        const b = document.createElement('button');
        b.className = 'mg-choice';
        b.textContent = `[${d.key}] ${d.label}`;
        b.dataset.mgKey = d.key;
        b.addEventListener('click', () => {
          if (d.id === cur.id) { score++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
          body.querySelector('#mg-s').textContent = score;
          cur = KARINDERYA_DISHES[Math.floor(Math.random() * 4)];
          body.querySelector('#mg-ord').textContent = `"Pabili po ng ${cur.label}!"`;
        });
        body.querySelector('#mg-g').appendChild(b);
      });
      const timerId = registerModalInterval(() => {
        timeLeft--;
        const tE = body.querySelector('#mg-t');
        if (tE) tE.textContent = timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timerId);
          const barongTip = g.outfit === 'barong' ? 30 : 0;
          const pay = workPayBonus(160 + Math.min(score * 16, 150) + barongTip);
          g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 28, 0, 100); unlockAch('first_pay'); gainXP(35);
          ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🍛 +₱${pay}!`, '#ffd166');
          ctx.ui.addToast(`🍛 Karinderya Shift (${score} orders)! Earned +₱${pay}!`, 'gold');
          ctx.ui.advanceTime(150); saveGame();
        }
      }, 1000);
    }, false);
  };

  // 13. Freelance Encoding Gig
  mg.startEncodingMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 24) { ctx.ui.addToast('💧 Pagod na ang mata! Pahinga muna (needs 24 Lakas).', 'warn'); return; }
    let words = 0, timeLeft = 20;
    let target = TYPING_WORDS[Math.floor(Math.random() * TYPING_WORDS.length)];
    ctx.ui.openModal('⌨️ FREELANCE ENCODING GIG!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;"><span>⏱️ <strong id="enc-t" style="color:#ff6b4a;">20s</strong></span><span>📄 Entries: <strong id="enc-s" style="color:#38d9a9;">0</strong></span></div>
        <div class="mg-order-box"><div class="mg-big" id="enc-w" style="letter-spacing:4px;">${target}</div></div>
        <input type="text" id="enc-i" class="mg-input" autocomplete="off" />
        <div style="text-align:center;margin-top:8px;"><button class="px-btn" id="enc-tp">📱 TAP +1 LETTER</button></div>`;
      const inp = body.querySelector('#enc-i');
      const nxt = () => {
        words++; ctx.AudioSys.sfxCoin();
        body.querySelector('#enc-s').textContent = words;
        target = TYPING_WORDS[Math.floor(Math.random() * TYPING_WORDS.length)];
        body.querySelector('#enc-w').textContent = target;
        inp.value = '';
      };
      inp.addEventListener('input', () => { if (inp.value.trim().toUpperCase() === target) nxt(); });
      body.querySelector('#enc-tp').addEventListener('click', () => {
        inp.value = target.slice(0, inp.value.length + 1);
        if (inp.value.toUpperCase() === target) nxt();
      });
      registerModalTimeout(() => inp.focus(), 60);
      const timerId = registerModalInterval(() => {
        timeLeft--;
        const tE = body.querySelector('#enc-t');
        if (tE) tE.textContent = timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timerId);
          const pay = workPayBonus(180 + Math.min(words * 28, 170) + (g.gear.powerbank ? 45 : 0), true);
          g.money += pay; g.dailyIncome = (g.dailyIncome || 0) + pay; g.energy = clamp(g.energy - 26, 0, 100); unlockAch('first_pay'); gainXP(35);
          ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `⌨️ +₱${pay}!`, '#38d9a9');
          ctx.ui.addToast(`⌨️ Encoding Gig (${words} entries)! Earned +₱${pay}!`, 'gold');
          ctx.ui.advanceTime(150); saveGame();
        }
      }, 1000);
    }, false);
  };

  // 14. Class Recitation & Final Exam Quiz
  mg.startQuizMinigame = (isFinal) => {
    const g = ctx.game;
    const cnt = isFinal ? 5 : 1;
    const pool = [...QUIZ_BANK].sort(() => Math.random() - 0.5).slice(0, cnt);
    let idx = 0, cor = 0;
    function rQ() {
      const q = pool[idx];
      ctx.ui.openModal(isFinal ? `📝 FINAL EXAM (${idx + 1}/${cnt})` : '🏫 RECITATION', (body) => {
        body.innerHTML = `<div class="mg-order-box"><div style="font-size:20px;color:#ffd166;">${q.q}</div></div><div class="mg-grid" id="qo"></div>`;
        q.opts.forEach((o, oi) => {
          const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = o;
          b.addEventListener('click', () => {
            if (oi === q.ans) { cor++; ctx.AudioSys.sfxGood(); } else ctx.AudioSys.sfxBad();
            idx++;
            if (idx < cnt) rQ(); else fin();
          });
          body.querySelector('#qo').appendChild(b);
        });
      }, !isFinal);
    }
    function fin() {
      ctx.ui.closeModal();
      if (isFinal) {
        if (g.flags.kodigoBought && Math.random() < 0.4) { g.flags.caughtCheating = true; g.karma -= 5; g.flags.examScore = 0; }
        else g.flags.examScore = Math.min(5, cor + (g.gear.scicalc ? 1 : 0) + (g.flags.kodigoBought ? 2 : 0));
        g.flags.examTaken = true;
        if (!g.flags.caughtCheating && g.flags.examScore >= 3) ctx.ui.openCareerSelector();
        else ctx.ui.triggerEnding();
      } else {
        const gain = studyGainBonus(cor > 0 ? 22 : 14);
        g.study = clamp(g.study + gain, 0, 100);
        g.energy = clamp(g.energy - 18, 0, 100);
        gainXP(30);
        ctx.ui.addToast(`🏫 Recitation done! +${gain}% Aral!`, 'gold');
        ctx.ui.advanceTime(120);
        saveGame();
      }
    }
    rQ();
  };

  // 15. Maligaya Creek Fishing Mini-Game — FIXED SPACEBAR + RICH 480×185 ANIMATED CREEK!
  mg.startFishingMinigame = () => {
    const g = ctx.game;
    if (!g.gear.fishing_rod && !g.creativeMode) {
      ctx.ui.addToast('🎣 Buy a Bamboo Pamingwit (Fishing Rod) at Tatay Mario Bait Hut by the Creek!', 'warn');
      return;
    }
    if (!g.creativeMode && g.energy < 8) {
      ctx.ui.addToast('💧 Too tired to fish! Eat or rest first (needs 8 Lakas).', 'warn');
      return;
    }
    const useBait = (g.inventory.fish_bait || 0) > 0;
    let pos = 10, dir = 1, sweetStart = useBait ? 28 : 32, sweetW = useBait ? 44 : 36, splashed = false;

    ctx.ui.openModal('🎣 MALIGAYA CREEK FISHING — Reel In Your Catch!', (body) => {
      body.innerHTML = `<p style="margin:0 0 6px;">${useBait ? '🪱 <strong>Earthworm Bait Active!</strong> Wider sweet spot + higher odds for Silver Bangus &amp; Golden Koi!' : 'Cast into Maligaya Creek! Tip: Buy Bait at Tatay Mario for Legendary Fish!'}</p>
        <div class="mg-stage-wrap"><canvas id="fs-cv" width="480" height="185"></canvas></div>
        <div class="mg-order-box" style="padding:10px 14px;">
          <div style="font-size:18px;color:#38bdf8;margin-bottom:4px;">🌊 Bobber dipped! Press <strong>[SPACE]</strong> or tap when the hook hits the GREEN sweet spot!</div>
          <div class="grill-bar-wrap"><div class="grill-sweet" style="left:${sweetStart}%;width:${sweetW}%;"></div><div class="grill-cursor" id="fs-cur"></div></div>
        </div>
        <div style="text-align:center;"><button class="px-btn blue" id="fs-reel" data-space-act="1" style="padding:11px 28px;font-size:13px;">🎣 REEL IN! [SPACE]</button></div>`;

      const cv = body.querySelector('#fs-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        // Tropical sky & creek gradient
        const sky = gc.createLinearGradient(0, 0, 0, 74);
        sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#7dd3fc');
        gc.fillStyle = sky; gc.fillRect(0, 0, 480, 74);
        // Far bamboo banks
        gc.fillStyle = '#15803d'; gc.fillRect(0, 56, 480, 24);
        for (let b = 0; b < 11; b++) {
          gc.fillStyle = '#22c55e'; gc.fillRect(24 + b * 42 + Math.sin(t * 2 + b) * 2, 18, 5, 44);
        }
        // Rippling Maligaya Creek water
        const wat = gc.createLinearGradient(0, 74, 0, 185);
        wat.addColorStop(0, '#0ea5e9'); wat.addColorStop(0.5, '#0369a1'); wat.addColorStop(1, '#082f49');
        gc.fillStyle = wat; gc.fillRect(0, 74, 480, 111);
        for (let w = 0; w < 6; w++) {
          gc.strokeStyle = 'rgba(224,242,254,0.28)'; gc.lineWidth = 2;
          const wy = 92 + w * 16;
          gc.beginPath(); gc.moveTo(0, wy);
          for (let wx = 0; wx <= 480; wx += 40) gc.lineTo(wx, wy + Math.sin(t * 3 + wx * 0.04 + w) * 3);
          gc.stroke();
        }
        // Darting fish silhouette under the bobber
        const fx = 240 + Math.sin(t * 2.6) * 78;
        const fy = 136 + Math.cos(t * 3.1) * 14;
        gc.fillStyle = useBait ? 'rgba(250,204,21,0.55)' : 'rgba(56,189,248,0.45)';
        gc.beginPath(); gc.ellipse(fx, fy, 20, 8, 0, 0, Math.PI * 2); gc.fill();
        gc.beginPath(); gc.moveTo(fx - 18, fy); gc.lineTo(fx - 30, fy - 7); gc.lineTo(fx - 30, fy + 7); gc.closePath(); gc.fill();
        // Expanding water ripple rings around bobber
        const bobY = 104 + Math.sin(t * 7) * 5;
        for (let r = 0; r < 2; r++) {
          const rad = 10 + ((t * 28 + r * 22) % 44);
          gc.strokeStyle = `rgba(224,242,254,${Math.max(0, 1 - rad / 54)})`; gc.lineWidth = 2;
          gc.beginPath(); gc.ellipse(240, 108, rad, rad * 0.35, 0, 0, Math.PI * 2); gc.stroke();
        }
        // Flexing Bamboo Fishing Rod & Line
        gc.strokeStyle = '#ca8a04'; gc.lineWidth = 5;
        gc.beginPath(); gc.moveTo(14, 178); gc.quadraticCurveTo(92, 60, 185, 30 + Math.sin(t * 7) * 4); gc.stroke();
        gc.strokeStyle = '#f8fafc'; gc.lineWidth = 1.4;
        gc.beginPath(); gc.moveTo(185, 30 + Math.sin(t * 7) * 4); gc.lineTo(240, bobY); gc.stroke();
        // Red & White Fishing Bobber
        gc.fillStyle = '#ef4444'; gc.beginPath(); gc.arc(240, bobY - 3, 9, Math.PI, 0); gc.fill();
        gc.fillStyle = '#f8fafc'; gc.beginPath(); gc.arc(240, bobY - 3, 9, 0, Math.PI); gc.fill();
      });

      const cur = body.querySelector('#fs-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 2.6;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#fs-reel').addEventListener('click', () => {
        if (splashed) return;
        splashed = true;
        clearInterval(timerId);
        if (useBait) g.inventory.fish_bait = Math.max(0, (g.inventory.fish_bait || 0) - 1);
        const center = pos + 2;
        const hit = center >= sweetStart - 2 && center <= sweetStart + sweetW + 2;
        ctx.ui.closeModal();
        g.energy = clamp(g.energy - 8, 0, 100);
        if (!hit) {
          ctx.AudioSys.sfxBad();
          ctx.ui.addToast('💦 The fish slipped off the hook! Try again!', 'warn');
          ctx.ui.advanceTime(20);
          return;
        }
        const weights = FISH_SPECIES.map(f => useBait && f.price >= 120 ? f.weight * 2.6 : f.weight);
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total, caught = FISH_SPECIES[0];
        for (let i = 0; i < FISH_SPECIES.length; i++) {
          r -= weights[i];
          if (r <= 0) { caught = FISH_SPECIES[i]; break; }
        }
        const itemId = 'fish_' + caught.id;
        g.inventory[itemId] = (g.inventory[itemId] || 0) + 1;
        recordAlmanac('fish', caught.id);
        unlockAch('master_angler');
        gainXP(24); g.mood = clamp(g.mood + 10, 0, 100);
        ctx.AudioSys.sfxGood();
        ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `${caught.icon} Caught ${caught.name}!`, '#38bdf8');
        ctx.ui.addToast(`🎣 Caught ${caught.icon} ${caught.name} (${caught.rarity}, worth ₱${caught.price})! Donate to Museum or Sell!`, 'gold');
        ctx.ui.advanceTime(25); saveGame();
      });
    }, false);
  };

  // 16. Bug Catching Net Mini-Game (Animated 2D Fluttering Garden + Spacebar!)
  mg.startBugCatchMinigame = (zoneKind = 'plaza') => {
    const g = ctx.game;
    if (!g.gear.bug_net && !g.creativeMode) {
      ctx.ui.addToast('🥅 Buy a Lambat Bug Catching Net at Tatay Mario Bait Hut or Aling Rosa Nursery!', 'warn');
      return;
    }
    if (!g.creativeMode && g.energy < 5) {
      ctx.ui.addToast('💧 Too tired to chase bugs (needs 5 Lakas)!', 'warn');
      return;
    }
    const hr = g.timeMin / 60;
    const isNight = hr >= 18 || hr < 5.5;
    let pool = BUG_SPECIES.filter(b => b.time === 'any' || (isNight ? b.time === 'night' : b.time === 'day'));
    if (zoneKind === 'creek') pool = isNight ? [BUG_SPECIES[3], BUG_SPECIES[4]] : [BUG_SPECIES[2], BUG_SPECIES[0]];
    if (!pool.length) pool = [BUG_SPECIES[0]];
    const target = pool[Math.floor(Math.random() * pool.length)];

    let pos = 10, dir = 1, done = false;
    ctx.ui.openModal(`🥅 LAMBAT BUG CATCHING — ${target.icon} ${target.name}!`, (body) => {
      body.innerHTML = `<div class="mg-stage-wrap"><canvas id="bg-cv" width="480" height="165"></canvas></div>
        <div class="mg-order-box" style="padding:10px 14px;">
          <div style="font-size:18px;color:#4ade80;margin-bottom:4px;">A wild <strong>${target.icon} ${target.name}</strong> is fluttering nearby! Press <strong>[SPACE]</strong> in the GREEN zone!</div>
          <div class="grill-bar-wrap"><div class="grill-sweet" style="left:32%;width:36%;"></div><div class="grill-cursor" id="bg-cur"></div></div>
        </div>
        <div style="text-align:center;"><button class="px-btn green" id="bg-hit" data-space-act="1" style="padding:11px 28px;">🥅 SWIPE NET! [SPACE]</button></div>`;

      const cv = body.querySelector('#bg-cv'), gc = cv.getContext('2d');
      registerModalRaf((t) => {
        const bg = gc.createLinearGradient(0, 0, 0, 165);
        bg.addColorStop(0, isNight ? '#0f172a' : '#166534');
        bg.addColorStop(1, isNight ? '#1e1b4b' : '#14532d');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 165);
        // Swaying flowers / bushes
        for (let f = 0; f < 9; f++) {
          const fx = 28 + f * 54, sway = Math.sin(t * 2.5 + f) * 5;
          gc.strokeStyle = '#22c55e'; gc.lineWidth = 3;
          gc.beginPath(); gc.moveTo(fx, 165); gc.quadraticCurveTo(fx + sway, 136, fx + sway * 1.4, 118); gc.stroke();
          gc.fillStyle = ['#f472b6', '#facc15', '#fb923c', '#38bdf8'][f % 4];
          gc.beginPath(); gc.arc(fx + sway * 1.4, 115, 7, 0, Math.PI * 2); gc.fill();
        }
        // Fluttering bug in figure-8 flight
        const bx = 240 + Math.sin(t * 3.1) * 115;
        const by = 68 + Math.sin(t * 6.2) * 24;
        if (isNight) {
          gc.fillStyle = 'rgba(250,204,21,0.28)'; gc.beginPath(); gc.arc(bx, by, 22, 0, Math.PI * 2); gc.fill();
        }
        const wing = Math.abs(Math.sin(t * 22)) * 12 + 4;
        gc.fillStyle = '#fde047';
        gc.beginPath(); gc.ellipse(bx - 10, by - 4, 10, wing, -0.3, 0, Math.PI * 2); gc.fill();
        gc.beginPath(); gc.ellipse(bx + 10, by - 4, 10, wing, 0.3, 0, Math.PI * 2); gc.fill();
        gc.fillStyle = '#0f172a'; gc.beginPath(); gc.ellipse(bx, by, 5, 11, 0, 0, Math.PI * 2); gc.fill();
      });

      const cur = body.querySelector('#bg-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 2.8;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#bg-hit').addEventListener('click', () => {
        if (done) return;
        done = true;
        clearInterval(timerId);
        const center = pos + 2;
        const ok = center >= 32 && center <= 68;
        ctx.ui.closeModal();
        g.energy = clamp(g.energy - 5, 0, 100);
        if (!ok) {
          ctx.AudioSys.sfxBad();
          ctx.ui.addToast(`💨 ${target.icon} ${target.name} fluttered away!`, 'warn');
          return;
        }
        const itemId = 'bug_' + target.id;
        g.inventory[itemId] = (g.inventory[itemId] || 0) + 1;
        recordAlmanac('bugs', target.id);
        unlockAch('bug_hunter');
        gainXP(20); g.mood = clamp(g.mood + 10, 0, 100);
        ctx.AudioSys.sfxGood();
        ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `${target.icon} Caught ${target.name}!`, '#4ade80');
        ctx.ui.addToast(`🥅 Caught ${target.icon} ${target.name} (worth ₱${target.price})! Donate to Maligaya Nature Museum!`, 'gold');
        ctx.ui.advanceTime(15); saveGame();
      });
    }, false);
  };

  // 17. NEW! CONYO KYLE ACADEMIC QUIZ DUEL (Replaces old infinite ₱350 trap — real 3-Q Showdown, 1×/day!)
  mg.startKyleQuizDuel = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.flags.kyleDuelDay === g.day) {
      ctx.ui.addToast('🕶️ Conyo Kyle: "Bro, rematch tomorrow na! Once a day lang ang Quiz Duel!"', 'warn');
      return;
    }
    if (!g.creativeMode && g.money < 100) {
      ctx.ui.addToast('🕶️ Conyo Kyle: "Need ₱100 entry bet para sa Quiz Duel, pare!"', 'warn');
      return;
    }
    if (!g.creativeMode && g.energy < 15) {
      ctx.ui.addToast('💧 Too tired to duel Conyo Kyle (needs 15 Lakas)!', 'warn');
      return;
    }
    if (!g.creativeMode) g.money -= 100;
    g.flags.kyleDuelDay = g.day;

    const pool = [...QUIZ_BANK].sort(() => Math.random() - 0.5).slice(0, 3);
    let idx = 0, junScore = 0, kyleScore = 0;

    function renderRound() {
      const q = pool[idx];
      ctx.ui.openModal(`🕶️ CONYO KYLE QUIZ DUEL — Round ${idx + 1} / 3 (Win ₱300!)`, (body) => {
        body.innerHTML = `<div class="mg-stage-wrap"><canvas id="kd-vs-cv" width="480" height="135"></canvas></div>
          <div class="mg-order-box" style="padding:10px 14px;">
            <div style="font-size:15px;color:#93c5fd;margin-bottom:4px;">Conyo Kyle: "Let's see if a Barangay Iskolar knows this, bro!"</div>
            <div style="font-size:20px;color:#ffd166;">${q.q}</div>
          </div>
          <div class="mg-grid" id="kqd-opts"></div>`;

        const cv = body.querySelector('#kd-vs-cv'), gc = cv.getContext('2d');
        registerModalRaf((t) => {
          const bg = gc.createLinearGradient(0, 0, 480, 135);
          bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.5, '#1e3a8a'); bg.addColorStop(1, '#3b0764');
          gc.fillStyle = bg; gc.fillRect(0, 0, 480, 135);
          // Electric lightning bolt center divider
          gc.strokeStyle = '#facc15'; gc.lineWidth = 3;
          gc.beginPath(); gc.moveTo(246, 0); gc.lineTo(234, 52); gc.lineTo(248, 66); gc.lineTo(232, 135); gc.stroke();
          // Jun-Jun badge (Left)
          gc.fillStyle = '#0ea5e9'; gc.beginPath(); gc.arc(92, 66, 36, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#f1c27d'; gc.beginPath(); gc.arc(92, 60, 18, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#111827'; gc.beginPath(); gc.arc(92, 54, 18, Math.PI, 0); gc.fill();
          gc.fillStyle = '#fff'; gc.font = 'bold 16px VT323, monospace'; gc.textAlign = 'center';
          gc.fillText(`JUN-JUN: ${junScore}`, 92, 122);
          // Conyo Kyle badge (Right)
          gc.fillStyle = '#9333ea'; gc.beginPath(); gc.arc(388, 66, 36, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#f1c27d'; gc.beginPath(); gc.arc(388, 60, 18, 0, Math.PI * 2); gc.fill();
          gc.fillStyle = '#0f172a'; gc.fillRect(374, 55, 28, 8); // Cool sunglasses
          gc.fillStyle = '#fff'; gc.fillText(`CONYO KYLE: ${kyleScore}`, 388, 122);
          // Animated VS emblem
          const pulse = 1 + Math.sin(t * 7) * 0.08;
          gc.save(); gc.translate(240, 68); gc.scale(pulse, pulse);
          gc.fillStyle = '#facc15'; gc.font = 'bold 28px VT323, monospace'; gc.fillText('VS', 0, 9);
          gc.restore(); gc.textAlign = 'left';
        });

        q.opts.forEach((opt, oi) => {
          const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = opt;
          b.addEventListener('click', () => {
            if (oi === q.ans) { junScore++; ctx.AudioSys.sfxGood(); }
            else { kyleScore++; ctx.AudioSys.sfxBad(); }
            idx++;
            if (idx < pool.length) renderRound();
            else {
              ctx.ui.closeModal();
              g.energy = clamp(g.energy - 15, 0, 100);
              if (junScore >= 2) {
                g.money += 300; g.dailyIncome = (g.dailyIncome || 0) + 300;
                g.karma += 3; g.mood = clamp(g.mood + 18, 0, 100);
                g.flags.kyleBeaten = true;
                gainXP(35);
                ctx.AudioSys.sfxGood();
                ctx.ui.addPopup3D(g.player.x, 3.2, g.player.z, '🏆 BEAT CONYO KYLE! +₱300!', '#4ade80');
                ctx.ui.addToast(`🏆 You beat Conyo Kyle (${junScore}/3)! Won ₱300, +3 Karma & +35 XP!`, 'gold');
              } else {
                g.study = clamp(g.study + 6, 0, 100);
                ctx.AudioSys.sfxBad();
                ctx.ui.addToast(`🕶️ Kyle won (${junScore}/3). Lost ₱100 bet, but gained +6% Aral! Rematch tomorrow!`, 'warn');
              }
              ctx.ui.advanceTime(45);
              saveGame();
            }
          });
          body.querySelector('#kqd-opts').appendChild(b);
        });
      }, false);
    }
    renderRound();
  };

  // 18. BAKAL GYM HEAVY BAG COMBO RUSH (Animated 480x170 Boxing Ring + Power Meter!)
  mg.startGymPunchMinigame = () => {
    const g = ctx.game;
    const cost = g.creativeMode ? 0 : 40;
    if (!g.creativeMode && g.flags.gymWorkoutDay === g.day) {
      ctx.ui.addToast('🥊 Already finished today’s Bakal Gym boxing session! Come back tomorrow!', 'warn');
      return;
    }
    if (g.money < cost) { ctx.ui.addToast('Need ₱40 for Bakal Gym boxing session!', 'warn'); return; }
    if (!g.creativeMode && g.energy < 16) { ctx.ui.addToast('💧 Need 16+ Lakas to train on the heavy bag!', 'warn'); return; }

    let hits = 0, perfects = 0, cursor = 10, dir = 1, bagAngle = 0, bagVel = 0, flash = 0, alive = true;
    const goal = 8;

    ctx.ui.openModal('🥊 BAKAL GYM — HEAVY BAG COMBO RUSH (Hit 8 Combos!)', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:18px;margin-bottom:6px;">
        <span>Combos: <strong id="gp-cnt" style="color:#ffd166;">0 / ${goal}</strong></span>
        <span>Perfect KOs: <strong id="gp-perf" style="color:#4ade80;">0</strong></span></div>
        <div class="mg-stage-wrap"><canvas id="gp-cv" width="480" height="170"></canvas></div>
        <div class="grill-bar-wrap"><div class="grill-sweet"></div><div class="grill-bullseye"></div><div class="grill-cursor" id="gp-cur"></div></div>
        <div style="text-align:center;margin-top:8px;">
          <button class="px-btn primary" id="gp-punch" data-space-act="1" style="padding:11px 28px;">🥊 PUNCH! [SPACE]</button>
        </div>`;

      const cv = body.querySelector('#gp-cv'), gc = cv.getContext('2d');
      const curEl = body.querySelector('#gp-cur');

      registerModalRaf((t) => {
        // Spring-pendulum heavy bag physics!
        bagVel += (-bagAngle * 14 - bagVel * 2.8) * 0.016;
        bagAngle += bagVel * 0.016;
        flash = Math.max(0, flash - 0.07);

        const bg = gc.createLinearGradient(0, 0, 0, 170);
        bg.addColorStop(0, '#18181b'); bg.addColorStop(0.75, '#27272a'); bg.addColorStop(1, '#3f3f46');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 170);
        // Boxing ring ropes
        gc.strokeStyle = '#ef4444'; gc.lineWidth = 3;
        [68, 96, 124].forEach(ry => { gc.beginPath(); gc.moveTo(0, ry); gc.lineTo(480, ry); gc.stroke(); });
        // Spotlight
        gc.fillStyle = 'rgba(254,240,138,0.12)';
        gc.beginPath(); gc.moveTo(210, 0); gc.lineTo(270, 0); gc.lineTo(350, 170); gc.lineTo(130, 170); gc.closePath(); gc.fill();

        // Swinging Leather Heavy Bag
        gc.save(); gc.translate(256, 8); gc.rotate(bagAngle);
        gc.strokeStyle = '#cbd5e1'; gc.lineWidth = 3;
        gc.beginPath(); gc.moveTo(0, 0); gc.lineTo(0, 32); gc.stroke();
        gc.fillStyle = flash > 0.2 ? '#f97316' : '#dc2626';
        gc.beginPath(); gc.roundRect(-28, 32, 56, 98, 16); gc.fill();
        gc.fillStyle = '#18181b'; gc.fillRect(-28, 52, 56, 16);
        gc.fillStyle = '#fde047'; gc.font = 'bold 13px monospace'; gc.fillText('BAKAL', -20, 64);
        gc.restore();

        // Animated Boxing Glove punching from left!
        const gloveX = 148 + flash * 66;
        gc.fillStyle = '#2563eb';
        gc.beginPath(); gc.arc(gloveX, 94 + Math.sin(t * 7) * 4, 20, 0, Math.PI * 2); gc.fill();
        gc.fillStyle = '#f8fafc'; gc.fillRect(gloveX - 28, 86, 14, 18);
        if (flash > 0.15) {
          gc.strokeStyle = `rgba(250,204,21,${flash})`; gc.lineWidth = 3;
          gc.beginPath(); gc.arc(236, 94, (1 - flash) * 58 + 12, 0, Math.PI * 2); gc.stroke();
        }
      });

      const loopId = registerModalInterval(() => {
        if (!alive) { clearInterval(loopId); return; }
        cursor += dir * (2.6 + hits * 0.15);
        if (cursor >= 96) { cursor = 96; dir = -1; }
        if (cursor <= 2)  { cursor = 2;  dir = 1; }
        if (curEl) curEl.style.left = cursor + '%';
      }, 22);

      body.querySelector('#gp-punch').addEventListener('click', () => {
        if (!alive) return;
        if (cursor >= 34 && cursor <= 66) {
          const isGold = cursor >= 44 && cursor <= 56;
          hits++;
          if (isGold) perfects++;
          bagVel = isGold ? 6.8 : 4.4;
          flash = 1;
          ctx.AudioSys.sfxGood();
          body.querySelector('#gp-cnt').textContent = `${hits} / ${goal}`;
          body.querySelector('#gp-perf').textContent = String(perfects);
          if (hits >= goal) {
            alive = false; clearInterval(loopId); ctx.ui.closeModal();
            g.money -= cost;
            g.flags.gymWorkoutDay = g.day;
            g.energy = clamp(g.energy - 16, 0, 100);
            g.mood = clamp(g.mood + 22 + perfects * 2, 0, 100);
            const sparBonus = perfects >= 3 ? 85 : 45;
            g.money += sparBonus; g.dailyIncome = (g.dailyIncome || 0) + sparBonus;
            gainXP(35 + perfects * 4);
            ctx.AudioSys.sfxGood();
            ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🥊 KO COMBO! +₱${sparBonus} Tip!`, '#f87171');
            ctx.ui.addToast(`🥊 Solid Heavy Bag Session (${perfects} Perfect KOs)! +22 Saya, +35 XP & +₱${sparBonus} Sparring Prize!`, 'gold');
            ctx.ui.advanceTime(45); saveGame();
          }
        } else {
          bagVel = 1.4;
          ctx.AudioSys.sfxBad();
          ctx.ui.addToast('🥊 Whiffed! Time your punch inside the green/gold zone!', 'warn');
        }
      });
    }, false);
  };

  // 19. KANTO RETRO CLAW MACHINE MINIGAME (Animated 480x195 Glass Cabinet + Left/Right + Drop Grab!)
  mg.startClawMachineMinigame = () => {
    const g = ctx.game;
    if (g.flags.clawDay !== g.day) { g.flags.clawDay = g.day; g.flags.clawPlays = 0; }
    const cost = g.creativeMode ? 0 : 25;
    if (!g.creativeMode && (g.flags.clawPlays || 0) >= 5) {
      ctx.ui.addToast('🕹️ Machine restocking plushies! Max 5 Claw Machine plays per day!', 'warn');
      return;
    }
    if (g.money < cost) { ctx.ui.addToast('Need ₱25 arcade token to play the Claw Machine!', 'warn'); return; }

    if (!g.creativeMode) g.money -= cost;
    g.flags.clawPlays = (g.flags.clawPlays || 0) + 1;

    const prizes = [
      { x: 112, y: 158, r: 17, col: '#f472b6', kind: 'plush', name: 'Cute Kalabaw Plushie 🧸', val: 0 },
      { x: 178, y: 156, r: 16, col: '#facc15', kind: 'cash',  name: 'Golden Coin Capsule (+₱95) 🪙', val: 95 },
      { x: 244, y: 160, r: 17, col: '#38bdf8', kind: 'plush', name: 'Cute Kalabaw Plushie 🧸', val: 0 },
      { x: 308, y: 156, r: 16, col: '#4ade80', kind: 'cash',  name: 'Lucky Cash Capsule (+₱65) 💵', val: 65 },
      { x: 374, y: 158, r: 17, col: '#fb923c', kind: 'mood',  name: 'Giant Perya Candy Jar (+28 Saya) 🍬', val: 0 },
      { x: 422, y: 155, r: 15, col: '#fde047', kind: 'cash',  name: 'VIP Jackpot Capsule (+₱120) ✨', val: 120 }
    ];
    let clawX = 96, clawY = 34, moveDir = 0, phase = 'aim', caught = null, finished = false;

    ctx.ui.openModal(`🕹️ KANTO RETRO CLAW MACHINE (Play ${g.flags.clawPlays}/5 · ₱${cost})`, (body) => {
      body.innerHTML = `<p style="margin:0 0 6px;font-size:17px;">Move the claw over a prize with <strong>◀ LEFT / ▶ RIGHT</strong>, then press <strong>⬇️ DROP CLAW [SPACE]</strong>!</p>
        <div class="mg-stage-wrap"><canvas id="cl-cv" width="480" height="195"></canvas></div>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:8px;flex-wrap:wrap;">
          <button class="px-btn blue" id="cl-l" style="padding:10px 18px;">◀ LEFT</button>
          <button class="px-btn primary" id="cl-drop" data-space-act="1" style="padding:10px 24px;">⬇️ DROP CLAW [SPACE]</button>
          <button class="px-btn blue" id="cl-r" style="padding:10px 18px;">▶ RIGHT</button>
        </div>`;

      const cv = body.querySelector('#cl-cv'), gc = cv.getContext('2d');
      const resolvePrize = (pr) => {
        if (finished) return;
        finished = true;
        ctx.ui.closeModal();
        if (pr) {
          g.mood = clamp(g.mood + 20, 0, 100);
          gainXP(22);
          ctx.AudioSys.sfxGood();
          if (pr.kind === 'plush') {
            g.inventory.claw_plush = (g.inventory.claw_plush || 0) + 1;
            ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, '🧸 WON KALABAW PLUSHIE!', '#f472b6');
            ctx.ui.addToast('🕹️ CLAW GRAB! Won a Cute Kalabaw Plushie (in Bag — gift for +2 Hearts!)', 'gold');
          } else if (pr.kind === 'cash') {
            g.money += pr.val; g.dailyIncome = (g.dailyIncome || 0) + pr.val;
            ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🪙 +₱${pr.val} CLAW WIN!`, '#fde047');
            ctx.ui.addToast(`🕹️ CLAW JACKPOT! Grabbed ${pr.name}!`, 'gold');
          } else {
            g.mood = clamp(g.mood + 28, 0, 100);
            ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, '🍬 +28 SAYA!', '#fb923c');
            ctx.ui.addToast(`🕹️ Grabbed ${pr.name}!`, 'gold');
          }
        } else {
          g.mood = clamp(g.mood + 6, 0, 100);
          ctx.AudioSys.sfxBad();
          ctx.ui.addToast('🕹️ Almost! The claw slipped off the prize — try lining up right over center!', 'warn');
        }
        ctx.ui.advanceTime(10); saveGame();
      };

      let lastT = null;
      registerModalRaf((t) => {
        const dt = lastT === null ? 0.016 : Math.min(0.25, Math.max(0.008, t - lastT));
        lastT = t;
        if (phase === 'aim') {
          clawX = clamp(clawX + moveDir * 220 * dt, 76, 434);
        } else if (phase === 'drop') {
          clawY += 245 * dt;
          if (clawY >= 140) {
            clawY = 140;
            // Check nearest prize within grab tolerance
            let best = null, bestD = 999;
            prizes.forEach(pr => {
              const d = Math.abs(pr.x - clawX);
              if (d < bestD) { bestD = d; best = pr; }
            });
            if (best && bestD < 20 && Math.random() < (bestD < 10 ? 0.85 : 0.55)) {
              caught = best;
              ctx.AudioSys.sfxCoin();
            }
            phase = 'lift';
          }
        } else if (phase === 'lift') {
          clawY -= 220 * dt;
          if (caught) { caught.x = clawX; caught.y = clawY + 22; }
          if (clawY <= 34) { clawY = 34; phase = 'return'; }
        } else if (phase === 'return') {
          clawX = Math.max(46, clawX - 270 * dt);
          if (caught) { caught.x = clawX; caught.y = clawY + 22; }
          if (clawX <= 46) {
            phase = 'done';
            registerModalTimeout(() => resolvePrize(caught), 180);
          }
        }

        const bg = gc.createLinearGradient(0, 0, 0, 195);
        bg.addColorStop(0, '#0f0728'); bg.addColorStop(1, '#2e1065');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 195);
        // Prize chute on left
        gc.fillStyle = '#090d1e'; gc.fillRect(14, 128, 64, 58);
        gc.strokeStyle = '#38bdf8'; gc.lineWidth = 2; gc.strokeRect(14, 128, 64, 58);
        gc.fillStyle = '#93c5fd'; gc.font = 'bold 12px monospace'; gc.fillText('CHUTE', 24, 158);
        // Glass floor & top rail
        gc.fillStyle = '#1e1b4b'; gc.fillRect(80, 174, 386, 14);
        gc.fillStyle = '#ec4899'; gc.fillRect(14, 12, 452, 10);

        // Draw prizes
        prizes.forEach(pr => {
          gc.fillStyle = pr.col;
          gc.beginPath(); gc.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); gc.fill();
          gc.strokeStyle = '#fff'; gc.lineWidth = 2; gc.stroke();
          gc.fillStyle = '#0f172a'; gc.font = 'bold 13px sans-serif'; gc.textAlign = 'center';
          gc.fillText(pr.kind === 'cash' ? '₱' : (pr.kind === 'plush' ? '🧸' : '🍬'), pr.x, pr.y + 5);
        });
        gc.textAlign = 'left';

        // Vertical Guide Laser when aiming
        if (phase === 'aim') {
          gc.strokeStyle = 'rgba(250,204,21,0.32)'; gc.setLineDash([5, 5]); gc.lineWidth = 2;
          gc.beginPath(); gc.moveTo(clawX, clawY + 14); gc.lineTo(clawX, 174); gc.stroke(); gc.setLineDash([]);
        }
        // Trolley, Cable & Articulated Steel Claw
        gc.fillStyle = '#facc15'; gc.fillRect(clawX - 16, 10, 32, 14);
        gc.strokeStyle = '#e2e8f0'; gc.lineWidth = 3;
        gc.beginPath(); gc.moveTo(clawX, 24); gc.lineTo(clawX, clawY); gc.stroke();
        const spread = (phase === 'lift' || phase === 'return') ? 10 : 18;
        gc.strokeStyle = '#facc15'; gc.lineWidth = 3.5;
        gc.beginPath();
        gc.moveTo(clawX - spread, clawY + 18); gc.lineTo(clawX - 8, clawY + 4); gc.lineTo(clawX, clawY);
        gc.lineTo(clawX + 8, clawY + 4); gc.lineTo(clawX + spread, clawY + 18);
        gc.stroke();
        // Animated corner stars
        gc.fillStyle = Math.sin(t * 6) > 0 ? '#fde047' : '#f472b6';
        gc.fillRect(16, 14, 6, 6); gc.fillRect(458, 14, 6, 6);
      });

      const bindHoldDir = (sel, d) => {
        const el = body.querySelector(sel);
        if (!el) return;
        el.addEventListener('pointerdown', (e) => { e.preventDefault(); moveDir = d; });
        const stop = () => { if (moveDir === d) moveDir = 0; };
        el.addEventListener('pointerup', stop); el.addEventListener('pointerleave', stop); el.addEventListener('pointercancel', stop);
        el.addEventListener('click', () => { if (phase === 'aim') clawX = clamp(clawX + d * 24, 76, 434); });
      };
      bindHoldDir('#cl-l', -1); bindHoldDir('#cl-r', 1);
      body.querySelector('#cl-drop').addEventListener('click', () => {
        if (phase !== 'aim') return;
        moveDir = 0;
        phase = 'drop';
        ctx.AudioSys.sfxClick();
      });
    }, false);
  };

  // 20. OPM HARANA ACOUSTIC GUITAR BUSKING MINIGAME (Animated 480x170 Guitar Fretboard!)
  mg.startHaranaBuskingMinigame = () => {
    const g = ctx.game;
    if (g.flags.haranaDay !== g.day) { g.flags.haranaDay = g.day; g.flags.haranaPlays = 0; }
    if (!g.creativeMode && (g.flags.haranaPlays || 0) >= 2) {
      ctx.ui.addToast('🎸 Crowd needs a breather! Max 2 OPM Harana busking sets per day!', 'warn');
      return;
    }
    if (!g.creativeMode && g.energy < 12) { ctx.ui.addToast('💧 Need 12+ Lakas to play an OPM Harana set!', 'warn'); return; }

    const CHORDS = [
      { key: '1', name: 'G',  y: 42,  col: '#facc15', freq: 392.0 },
      { key: '2', name: 'D',  y: 72,  col: '#38bdf8', freq: 440.0 },
      { key: '3', name: 'Em', y: 102, col: '#f472b6', freq: 493.88 },
      { key: '4', name: 'C',  y: 132, col: '#4ade80', freq: 523.25 }
    ];
    let notes = [], score = 0, combo = 0, spawned = 0, strumFlash = 0, alive = true;
    const totalNotes = 12;

    ctx.ui.openModal('🎸 OPM HARANA BUSKING — Strum Chords on the Golden Bar!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:18px;margin-bottom:6px;">
        <span>Chords Hit: <strong id="hr-sc" style="color:#ffd166;">0 / ${totalNotes}</strong></span>
        <span>Crowd Combo: <strong id="hr-cb" style="color:#4ade80;">0×</strong></span></div>
        <div class="mg-stage-wrap"><canvas id="hr-cv" width="480" height="170"></canvas></div>
        <div class="rhythm-btns" id="hr-btns">
          ${CHORDS.map((c, i) => `<button class="px-btn" data-mg-key="${c.key}" data-ch="${i}" style="border-color:${c.col};padding:10px 4px;">🎸 ${c.name} [${c.key}]</button>`).join('')}
        </div>`;

      const cv = body.querySelector('#hr-cv'), gc = cv.getContext('2d');
      const finishSet = () => {
        if (!alive) return;
        alive = false;
        ctx.ui.closeModal();
        g.flags.haranaPlays = (g.flags.haranaPlays || 0) + 1;
        const gearMult = 1 + (g.gear && g.gear.acoustic_guitar ? 0.35 : 0) + (g.gear && g.gear.ukulele_pro ? 0.20 : 0);
        const tips = Math.round(workPayBonus(95 + score * 11) * gearMult);
        g.money += tips; g.dailyIncome = (g.dailyIncome || 0) + tips;
        g.energy = clamp(g.energy - 12, 0, 100);
        g.mood = clamp(g.mood + 22, 0, 100);
        g.karma += 1;
        unlockAch('first_pay'); gainXP(30);
        ctx.AudioSys.sfxGood();
        ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🎸 +₱${tips} HARANA TIPS!`, '#fde047');
        ctx.ui.addToast(`🎸 Harana Encore (${score}/${totalNotes} chords)! Earned +₱${tips} Tips, +22 Saya & +1 Karma!`, 'gold');
        ctx.ui.advanceTime(30); saveGame();
      };

      const strum = (chIdx) => {
        if (!alive) return;
        strumFlash = 1;
        const hitIdx = notes.findIndex(n => !n.done && n.ch === chIdx && Math.abs(n.x - 92) < 42);
        if (hitIdx >= 0) {
          notes[hitIdx].done = true;
          score++; combo++;
          ctx.AudioSys.playTone(CHORDS[chIdx].freq, 0.22, 'triangle', 0.12);
          body.querySelector('#hr-sc').textContent = `${score} / ${totalNotes}`;
          body.querySelector('#hr-cb').textContent = `${combo}×`;
        } else {
          combo = 0;
          ctx.AudioSys.sfxBad();
          body.querySelector('#hr-cb').textContent = '0×';
        }
      };

      body.querySelectorAll('[data-ch]').forEach(btn => {
        btn.addEventListener('click', () => strum(Number(btn.dataset.ch)));
      });

      const spawner = registerModalInterval(() => {
        if (!alive) { clearInterval(spawner); return; }
        if (spawned < totalNotes) {
          notes.push({ ch: Math.floor(Math.random() * 4), x: 465, done: false });
          spawned++;
        } else if (notes.every(n => n.done || n.x < 10)) {
          clearInterval(spawner);
          finishSet();
        }
      }, 740);

      let lastHT = null;
      registerModalRaf((t) => {
        const dt = lastHT === null ? 0.016 : Math.min(0.1, Math.max(0.008, t - lastHT));
        lastHT = t;
        strumFlash = Math.max(0, strumFlash - 4.8 * dt);
        // Warm Rosewood Acoustic Guitar Fretboard
        const bg = gc.createLinearGradient(0, 0, 0, 170);
        bg.addColorStop(0, '#451a03'); bg.addColorStop(0.5, '#78350f'); bg.addColorStop(1, '#451a03');
        gc.fillStyle = bg; gc.fillRect(0, 0, 480, 170);
        // Soundhole circle at strum zone
        gc.fillStyle = '#1c1917'; gc.beginPath(); gc.arc(92, 87, 56, 0, Math.PI * 2); gc.fill();
        gc.strokeStyle = '#facc15'; gc.lineWidth = 3; gc.stroke();
        // Frets
        gc.strokeStyle = 'rgba(253,230,138,0.28)'; gc.lineWidth = 2;
        for (let fx = 160; fx < 470; fx += 58) { gc.beginPath(); gc.moveTo(fx, 18); gc.lineTo(fx, 156); gc.stroke(); }
        // Golden Strum Hit-Zone Line
        gc.fillStyle = `rgba(250,204,21,${0.22 + strumFlash * 0.35})`;
        gc.fillRect(72, 18, 40, 138);
        // 4 Guitar Strings
        CHORDS.forEach(c => {
          gc.strokeStyle = '#fef3c7'; gc.lineWidth = 2;
          gc.beginPath(); gc.moveTo(20, c.y); gc.lineTo(470, c.y); gc.stroke();
          gc.fillStyle = c.col; gc.font = 'bold 15px monospace'; gc.fillText(c.name, 24, c.y + 5);
        });
        // Moving Chord Orbs
        notes.forEach(n => {
          if (n.done) return;
          n.x -= 240 * dt;
          if (n.x < 12) { n.done = true; combo = 0; }
          const c = CHORDS[n.ch];
          gc.fillStyle = c.col; gc.beginPath(); gc.arc(n.x, c.y, 13, 0, Math.PI * 2); gc.fill();
          gc.strokeStyle = '#fff'; gc.lineWidth = 2; gc.stroke();
          gc.fillStyle = '#0f172a'; gc.font = 'bold 13px monospace'; gc.textAlign = 'center';
          gc.fillText(c.name, n.x, c.y + 5);
        });
        gc.textAlign = 'left';
      });
    }, false);
  };

  return mg;
}
