// =========================================================================
// ALL 13 MINI-GAMES & BARANGAY SIDE-QUEST BULLETIN BOARD (LEAK-FREE TIMERS!)
// =========================================================================

import {
  QUIZ_BANK, TYPING_WORDS, KARINDERYA_DISHES,
  FISH_SPECIES, BUG_SPECIES, FARM_REQUEST_POOL, ITEMS
} from '../data.js';
import {
  ctx, clamp, workPayBonus, studyGainBonus, unlockAch, gainXP, addHeart, recordAlmanac, saveGame
} from '../state.js';
import { registerModalInterval, registerModalTimeout } from '../ui/vignettes.js';

export function createMinigames() {
  const mg = {};

  // 1. 4-Lane Rhythm Videoke
  mg.startRhythmVideoke = (songTitle = 'OPM Classic') => {
    const g = ctx.game;
    if (g.money < 5) { ctx.ui.addToast('Kailangan ₱5 barya para sa Videoke!', 'warn'); return; }
    g.money -= 5;
    let score = 0, combo = 0, timeLeft = 18, notes = [], spawnT = 0;
    const laneFreqs = [523.25, 587.33, 659.25, 783.99];

    ctx.ui.openModal(`🎤 RHYTHM VIDEOKE: ${songTitle} (D / F / J / K)`, (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:19px;">
        <span>⏱️ <strong id="rv-t" style="color:#ff6b4a;">18s</strong></span>
        <span>🔥 Combo: <strong id="rv-c" style="color:#ffd166;">0</strong></span>
        <span>🎵 Score: <strong id="rv-s" style="color:#38d9a9;">0</strong></span></div>
        <div class="rhythm-stage" id="rv-stage">
          <div class="rhythm-lane" id="rv-l0"></div><div class="rhythm-lane" id="rv-l1"></div>
          <div class="rhythm-lane" id="rv-l2"></div><div class="rhythm-lane" id="rv-l3"></div>
          <div class="rhythm-hitline"></div>
        </div>
        <div class="rhythm-btns">
          <button class="px-btn primary" data-rv="0">[D] DO</button><button class="px-btn green" data-rv="1">[F] RE</button>
          <button class="px-btn blue" data-rv="2">[J] MI</button><button class="px-btn purple" data-rv="3">[K] SO</button>
        </div>`;

      const hitLane = (li) => {
        const idx = notes.findIndex(n => n.lane === li && n.y >= 158 && n.y <= 212);
        if (idx >= 0) {
          notes[idx].el.remove(); notes.splice(idx, 1);
          combo++; score += 10 + Math.min(combo * 2, 10);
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
          notes[i].y += 6.2;
          notes[i].el.style.top = notes[i].y + 'px';
          if (notes[i].y > 218) { notes[i].el.remove(); notes.splice(i, 1); combo = 0; }
        }
        timeLeft -= 0.04;
        const tE = body.querySelector('#rv-t');
        if (tE) tE.textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
        if (timeLeft <= 0) {
          clearInterval(loopId);
          const vScore = Math.min(100, 72 + Math.floor(score / 7));
          const tips = Math.min(140, Math.floor(score * 0.5));
          const moodGain = g.outfit === 'jersey' ? 30 : 26;
          g.money += tips;
          g.mood = clamp(g.mood + moodGain, 0, 100);
          gainXP(25);
          if (vScore >= 90) unlockAch('videoke_pro');
          ctx.AudioSys.sfxGood();
          ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🎤 SCORE ${vScore}! +₱${tips} Tips!`, '#ffd166');
          ctx.ui.addToast(`🎤 Rhythm Videoke Score: ${vScore}/100! Crowd Tips: +₱${tips}!`, 'gold');
          ctx.ui.advanceTime(25);
          saveGame();
        }
      }, 40);
    }, false);
  };

  // 2. Barangay Fiesta 3-Point Basketball Liga
  mg.startBasketballLiga = () => {
    const g = ctx.game;
    let made = 0, shots = 0, pos = 0, dir = 1;
    const prize = g.townProj.court ? 800 : 500;
    ctx.ui.openModal(`🏀 BARANGAY FIESTA 3-POINT LIGA! (Win ₱${prize}!)`, (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:20px;">
        <span>🏀 Shot: <strong id="bk-n" style="color:#ffd166;">1 / 8</strong></span>
        <span>🔥 Made: <strong id="bk-m" style="color:#38d9a9;">0</strong> (Need 5+ to Win!)</span></div>
        <div class="mg-order-box"><div class="grill-bar-wrap"><div class="grill-sweet"></div><div class="grill-cursor" id="bk-cur"></div></div></div>
        <div style="text-align:center;"><button class="px-btn primary" id="bk-shoot" style="font-size:13px;padding:12px 24px;">🏀 SHOOT 3-POINTER! [SPACE]</button></div>`;
      const cur = body.querySelector('#bk-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * (3.6 + shots * 0.35);
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 22);

      body.querySelector('#bk-shoot').addEventListener('click', () => {
        shots++;
        if (pos >= 36 && pos <= 64) { made++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
        body.querySelector('#bk-m').textContent = made;
        if (shots >= 8) {
          clearInterval(timerId);
          ctx.ui.closeModal();
          const moodGain = g.outfit === 'jersey' ? 28 : 22;
          g.energy = clamp(g.energy - 14, 0, 100);
          g.mood = clamp(g.mood + moodGain, 0, 100);
          if (made >= 5) {
            g.money += prize; unlockAch('liga_champ'); gainXP(40); ctx.AudioSys.sfxGood();
            ctx.ui.addToast(`🏆 FIESTA LIGA CHAMPION! (${made}/8) Won ₱${prize}!`, 'gold');
            ctx.world.triggerFireworksShow(3);
          } else {
            ctx.ui.addToast(`🏀 Good try (${made}/8)! Need 5+ baskets for the ₱${prize} trophy.`, '');
          }
          ctx.ui.advanceTime(45);
          saveGame();
        } else {
          body.querySelector('#bk-n').textContent = `${shots + 1} / 8`;
        }
      });
    }, false);
  };

  // 3. Perya Color Game (3-Dice Fiesta Classic)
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
    let picked = 'red', bet = 50, rolling = false;
    ctx.ui.openModal('🎡 PERYA COLOR GAME — 3-Dice Fiesta Classic!', (body) => {
      const render = () => {
        rolling = false;
        body.innerHTML = `<p style="margin-top:0;">Pick a fiesta color, set your bet, and pull the lever! Match 1 die = <strong>2x</strong>, 2 dice = <strong>3x</strong>, 3 dice = <strong>4x</strong>! Cash: <strong style="color:#ffd166;">₱${g.money.toLocaleString()}</strong></p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;" id="cg-cols"></div>
          <div style="display:flex;gap:6px;justify-content:center;margin-bottom:10px;" id="cg-bets"></div>
          <div style="display:flex;gap:14px;justify-content:center;margin:12px 0;" id="cg-dice">
            <div style="width:52px;height:52px;border-radius:10px;border:3px solid #ffd166;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:22px;">🎲</div>
            <div style="width:52px;height:52px;border-radius:10px;border:3px solid #ffd166;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:22px;">🎲</div>
            <div style="width:52px;height:52px;border-radius:10px;border:3px solid #ffd166;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:22px;">🎲</div>
          </div>
          <div style="text-align:center;"><button class="px-btn primary" id="cg-roll" ${g.money < bet ? 'disabled' : ''}>🎲 PULL LEVER &amp; ROLL (₱${bet})</button></div>`;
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
          ctx.AudioSys.sfxClick();
          const res = [0, 1, 2].map(() => colors[Math.floor(Math.random() * 6)]);
          const dBoxes = body.querySelector('#cg-dice').children;
          res.forEach((r, i) => {
            dBoxes[i].style.background = r.hex;
            dBoxes[i].textContent = '★';
            dBoxes[i].style.color = (r.id === 'white' || r.id === 'yellow') ? '#0f172a' : '#fff';
          });
          const hits = res.filter(r => r.id === picked).length;
          if (hits > 0) {
            const win = bet * (hits + 1);
            g.money += win; g.mood = clamp(g.mood + 14, 0, 100);
            ctx.AudioSys.sfxGood(); ctx.ui.addToast(`🎲 ${hits}x MATCH! Won ₱${win}!`, 'gold');
          } else {
            ctx.AudioSys.sfxBad(); ctx.ui.addToast('🎲 No match — try another fiesta color!', 'warn');
          }
          saveGame();
          ctx.ui.updateHUD();
          registerModalTimeout(() => render(), 950);
        });
      };
      render();
    });
  };

  // 4. Jeepney Car Wash Rush
  mg.startCarWashMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 18) { ctx.ui.addToast('Pagod na! Kain muna!', 'warn'); return; }
    const spots = Array.from({ length: 8 }, () => ({ x: 40 + Math.random() * 240, y: 26 + Math.random() * 68, clean: false }));
    let cleaned = 0;
    ctx.ui.openModal('🚿 MANG RAMON CAR WASH — Scrub the Muddy Jeepney!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Tap all <strong>8 mud spots</strong> on the Sarao Jeepney to sparkle-wash it! Cleaned: <strong id="cw-cnt" style="color:#38d9a9;">0 / 8</strong></p>
        <div class="shop-vignette-wrap"><canvas id="cw-cv" width="320" height="120" style="cursor:pointer;"></canvas></div>`;
      const cv = body.querySelector('#cw-cv'), gc = cv.getContext('2d');
      const draw = () => {
        gc.fillStyle = '#0f172a'; gc.fillRect(0, 0, 320, 120);
        gc.fillStyle = '#e63946'; gc.fillRect(28, 22, 240, 74);
        gc.fillStyle = '#ffd166'; gc.fillRect(28, 52, 240, 14);
        gc.fillStyle = '#cbd5e1'; gc.fillRect(268, 42, 34, 54);
        gc.fillStyle = '#1e293b'; gc.fillRect(46, 30, 180, 18);
        spots.forEach(s => {
          if (!s.clean) { gc.fillStyle = '#78350f'; gc.beginPath(); gc.arc(s.x, s.y, 13, 0, Math.PI * 2); gc.fill(); }
          else { gc.fillStyle = '#bae6fd'; gc.fillRect(s.x - 4, s.y - 4, 8, 8); }
        });
      };
      draw();
      cv.addEventListener('click', (ev) => {
        const r = cv.getBoundingClientRect();
        const mx = (ev.clientX - r.left) * (320 / r.width), my = (ev.clientY - r.top) * (120 / r.height);
        spots.forEach(s => {
          if (!s.clean && Math.hypot(mx - s.x, my - s.y) < 18) { s.clean = true; cleaned++; ctx.AudioSys.sfxCoin(); }
        });
        body.querySelector('#cw-cnt').textContent = `${cleaned} / 8`;
        draw();
        if (cleaned >= 8) {
          const pay = workPayBonus(210);
          g.money += pay; g.energy = clamp(g.energy - 18, 0, 100);
          g.dailyQuests.carwash = true; unlockAch('first_pay'); gainXP(30);
          ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🚿 +₱${pay}!`, '#38d9a9');
          ctx.ui.addToast(`🚿 Sparkle Clean Jeepney! Earned +₱${pay}!`, 'gold');
          ctx.ui.advanceTime(40); saveGame();
        }
      });
    });
  };

  // 5. Halo-Halo Master Assembly Rush
  mg.startHaloHaloMinigame = () => {
    const g = ctx.game;
    if (!g.creativeMode && g.energy < 16) { ctx.ui.addToast('Pagod na! Kain muna!', 'warn'); return; }
    const ing = [
      { id: 'sago', lbl: '🟣 Sago & Gulaman' },
      { id: 'ice',  lbl: '🧊 Crushed Ice' },
      { id: 'evap', lbl: '🥛 Evap Milk' },
      { id: 'ube',  lbl: '🍠 Ube Halaya' },
      { id: 'flan', lbl: '🍮 Leche Flan' }
    ];
    let step = 0, cups = 0;
    ctx.ui.openModal('🍧 ALING CELIA HALO-HALO RUSH — Build 3 Perfect Cups!', (body) => {
      const render = () => {
        body.innerHTML = `<p style="margin-top:0;">Build in exact order: <strong>Sago ➔ Ice ➔ Evap ➔ Ube ➔ Leche Flan</strong>! Cups Served: <strong style="color:#ffd166;">${cups} / 3</strong></p>
          <div class="mg-order-box">Next Layer: <strong style="color:#38d9a9;">${ing[step].lbl}</strong></div>
          <div class="mg-grid" id="hh-g"></div>`;
        ing.forEach((it, idx) => {
          const b = document.createElement('button'); b.className = 'mg-choice'; b.textContent = it.lbl;
          b.addEventListener('click', () => {
            if (idx === step) {
              ctx.AudioSys.sfxCoin(); step++;
              if (step >= ing.length) {
                step = 0; cups++;
                if (cups >= 3) {
                  const pay = workPayBonus(195);
                  g.money += pay; g.energy = clamp(g.energy - 16, 0, 100); g.mood = clamp(g.mood + 12, 0, 100);
                  g.dailyQuests.halohalo = true; unlockAch('first_pay'); gainXP(30);
                  ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
                  ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🍧 +₱${pay}!`, '#ffd166');
                  ctx.ui.addToast(`🍧 Halo-Halo Master! Earned +₱${pay}!`, 'gold');
                  ctx.ui.advanceTime(35); saveGame();
                  return;
                }
              }
              render();
            } else { ctx.AudioSys.sfxBad(); step = 0; render(); }
          });
          body.querySelector('#hh-g').appendChild(b);
        });
      };
      render();
    });
  };

  // 6. Classic Pinoy Sipa Kick-Up Challenge
  mg.startSipaMinigame = () => {
    const g = ctx.game;
    let y = 10, vy = 0, kicks = 0, alive = true;
    ctx.ui.openModal('🦶 CLASSIC PINOY SIPA CHALLENGE — Hit 10 Kicks!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">Tap <strong>KICK [SPACE]</strong> when the falling Sipa enters the green zone! Kicks: <strong id="sp-k" style="color:#ffd166;">0 / 10</strong></p>
        <div style="position:relative;height:150px;background:#0f172a;border:2px solid #38bdf8;border-radius:8px;margin:10px 0;overflow:hidden;">
          <div style="position:absolute;left:0;right:0;bottom:14px;height:38px;background:rgba(34,197,94,0.28);border-top:2px dashed #4ade80;"></div>
          <div id="sp-ball" style="position:absolute;left:50%;transform:translateX(-50%);font-size:26px;top:10px;">🪶</div>
        </div>
        <div style="text-align:center;"><button class="px-btn primary" id="bl-hit" style="padding:10px 24px;">🦶 KICK SIPA! [SPACE]</button></div>`;
      const ball = body.querySelector('#sp-ball');
      const loopId = registerModalInterval(() => {
        if (!alive) { clearInterval(loopId); return; }
        vy += 0.28; y += vy;
        if (y < 6) { y = 6; vy = 0.5; }
        if (y > 136) {
          y = 136; vy = -2.2; kicks = Math.max(0, kicks - 1);
          const kEl = body.querySelector('#sp-k'); if (kEl) kEl.textContent = `${kicks} / 10`;
        }
        ball.style.top = y + 'px';
      }, 28);

      body.querySelector('#bl-hit').addEventListener('click', () => {
        if (!alive) return;
        if (y >= 88 && y <= 136) {
          vy = -5.6; kicks++; ctx.AudioSys.sfxJump();
          body.querySelector('#sp-k').textContent = `${kicks} / 10`;
          if (kicks >= 10) {
            alive = false; clearInterval(loopId); ctx.ui.closeModal();
            const prize = 140; g.money += prize; g.mood = clamp(g.mood + 24, 0, 100); g.dailyQuests.sipa = true;
            gainXP(25); ctx.AudioSys.sfxGood();
            ctx.ui.addToast(`🦶 SIPA CHAMPION! +₱${prize} & +24 Saya!`, 'gold');
            saveGame();
          }
        } else ctx.AudioSys.sfxBad();
      });
    });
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
            g.dailyQuests.claimed[q.k] = true; g.money += 150; g.karma += 2; gainXP(25);
            ctx.AudioSys.sfxGood(); ctx.ui.addToast('🎁 Side Quest Reward Claimed! +₱150 & +2 Karma!', 'gold');
            saveGame(); mg.openBulletinBoard();
          } else q.play();
        });
        r.appendChild(b); body.querySelector('#bb-l').appendChild(r);
      });

      // Neighbor Farm & Creek Requests (Stardew Bulletin Board!)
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
          g.money += rq.reward; g.karma += 2; gainXP(35);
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

  // 8. Kanto Bilyaran 3-Ball Pool
  mg.startBilyaranMinigame = () => {
    const g = ctx.game;
    let pots = 0, shots = 0, pos = 0, dir = 1;
    ctx.ui.openModal('🎱 KANTO BILYARAN — Efren 3-Ball Trick Shot!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;"><span>🎱 Ball: <strong id="bl-n">1/3</strong></span><span>Potted: <strong id="bl-p">0</strong></span></div>
        <div class="mg-order-box"><div style="font-size:17px;color:#b8c0d9;">Strike in the GREEN sweet spot!</div><div class="grill-bar-wrap"><div class="grill-sweet"></div><div class="grill-cursor" id="bl-cur"></div></div></div>
        <div style="text-align:center;"><button class="px-btn green" id="bl-hit">🎱 SHOOT CUE! [SPACE]</button></div>`;
      const cur = body.querySelector('#bl-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * (3.8 + shots * 0.7);
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 22);

      body.querySelector('#bl-hit').addEventListener('click', () => {
        shots++;
        if (pos >= 36 && pos <= 64) { pots++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
        body.querySelector('#bl-p').textContent = pots;
        if (shots >= 3) {
          clearInterval(timerId); ctx.ui.closeModal();
          const pay = pots >= 2 ? workPayBonus(120 + pots * 60) : 0;
          if (pay > 0) {
            g.money += pay; g.mood = clamp(g.mood + 16, 0, 100); gainXP(30); ctx.AudioSys.sfxGood();
            ctx.ui.addToast(`🎱 Tumbok! Won ₱${pay} at Kanto Bilyaran!`, 'gold');
          } else {
            const loss = Math.min(g.money, 40); g.money -= loss;
            ctx.ui.addToast(`🎱 Missed! Lost ₱${loss} table bet.`, 'warn');
          }
          ctx.ui.advanceTime(45); saveGame();
        } else body.querySelector('#bl-n').textContent = `${shots + 1}/3`;
      });
    }, false);
  };

  // 9. Jeepney Konduktor Sukli Rush
  mg.startKonduktorMinigame = () => {
    const g = ctx.game;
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
              g.money += pay; g.energy = clamp(g.energy - 22, 0, 100); unlockAch('first_pay'); gainXP(35);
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
              g.money += pay; g.energy = clamp(g.energy - 30, 0, 100); unlockAch('first_pay'); gainXP(45);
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

  // 11. Ihaw-Ihaw Grill Master
  mg.startIhawMinigame = () => {
    const g = ctx.game;
    let flips = 0, hits = 0, pos = 0, dir = 1;
    ctx.ui.openModal('🔥 IHAW-IHAW GRILL MASTER!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;"><span>Skewer: <strong id="ih-n">1/5</strong></span><span>Perfect: <strong id="ih-h">0</strong></span></div>
        <div class="mg-order-box"><div class="grill-bar-wrap"><div class="grill-sweet"></div><div class="grill-cursor" id="ih-cur"></div></div></div>
        <div style="text-align:center;"><button class="px-btn primary" id="ih-flip">🔥 FLIP! [SPACE]</button></div>`;
      const cur = body.querySelector('#ih-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 3.5;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 24);

      body.querySelector('#ih-flip').addEventListener('click', () => {
        flips++;
        if (pos >= 36 && pos <= 64) { hits++; ctx.AudioSys.sfxCoin(); } else ctx.AudioSys.sfxBad();
        body.querySelector('#ih-h').textContent = hits;
        if (flips >= 5) {
          clearInterval(timerId);
          const pay = workPayBonus(140 + hits * 26);
          g.money += pay; g.energy = clamp(g.energy - 22, 0, 100); unlockAch('first_pay');
          addHeart('kuyaboy', 'Kuya Boy'); gainXP(30); ctx.AudioSys.sfxGood(); ctx.ui.closeModal();
          ctx.ui.addPopup3D(g.player.x, 3.0, g.player.z, `🔥 +₱${pay}!`, '#ffd166');
          ctx.ui.addToast(`🔥 Grill Shift Done (${hits}/5 perfect)! Earned +₱${pay}!`, 'gold');
          ctx.ui.advanceTime(120); saveGame();
        } else body.querySelector('#ih-n').textContent = `${flips + 1}/5`;
      });
    }, false);
  };

  // 12. Karinderya Turo-Turo Rush
  mg.startKarinderyaMinigame = () => {
    const g = ctx.game;
    let score = 0, timeLeft = 18;
    let cur = KARINDERYA_DISHES[Math.floor(Math.random() * 4)];
    ctx.ui.openModal('🍽️ KARINDERYA RUSH!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;"><span>⏱️ <strong id="mg-t">18s</strong></span><span>🍽️ <strong id="mg-s">0</strong></span></div>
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
          g.money += pay; g.energy = clamp(g.energy - 28, 0, 100); unlockAch('first_pay'); gainXP(35);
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
    let words = 0, timeLeft = 20;
    let target = TYPING_WORDS[Math.floor(Math.random() * TYPING_WORDS.length)];
    ctx.ui.openModal('⌨️ FREELANCE ENCODING GIG!', (body) => {
      body.innerHTML = `<div style="display:flex;justify-content:space-between;"><span>⏱️ <strong id="enc-t">20s</strong></span><span>📄 <strong id="enc-s">0</strong></span></div>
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
          g.money += pay; g.energy = clamp(g.energy - 26, 0, 100); unlockAch('first_pay'); gainXP(35);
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

  // 15. Maligaya Creek Fishing Mini-Game (Animal Crossing × Stardew Valley!)
  mg.startFishingMinigame = () => {
    const g = ctx.game;
    if (!g.gear.fishing_rod && !g.creativeMode) {
      ctx.ui.addToast('🎣 Buy a Bamboo Pamingwit (Fishing Rod) at Tatay Mario Bait Hut by the Creek!', 'warn');
      return;
    }
    const useBait = (g.inventory.fish_bait || 0) > 0;
    let pos = 10, dir = 1, sweetStart = 36, sweetW = useBait ? 30 : 24;
    ctx.ui.openModal('🎣 MALIGAYA CREEK FISHING — Reel In Your Catch!', (body) => {
      body.innerHTML = `<p style="margin-top:0;">${useBait ? '🪱 <strong>Earthworm Bait Active!</strong> Higher odds for Silver Bangus &amp; Golden Koi!' : 'Cast your line into Maligaya Creek! Tip: Buy Bait at Tatay Mario for Legendary Fish!'}</p>
        <div class="mg-order-box">
          <div style="font-size:20px;color:#38bdf8;margin-bottom:8px;">🌊 Bobber dipped! Press <strong>[SPACE]</strong> or tap when the hook hits the GREEN sweet spot!</div>
          <div class="grill-bar-wrap"><div class="grill-sweet" style="left:${sweetStart}%;width:${sweetW}%;"></div><div class="grill-cursor" id="fs-cur"></div></div>
        </div>
        <div style="text-align:center;"><button class="px-btn blue" id="fs-reel">🎣 REEL IN! [SPACE]</button></div>`;
      const cur = body.querySelector('#fs-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 3.8;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 22);

      body.querySelector('#fs-reel').addEventListener('click', () => {
        clearInterval(timerId);
        if (useBait) g.inventory.fish_bait = Math.max(0, (g.inventory.fish_bait || 0) - 1);
        const hit = pos >= sweetStart - 2 && pos <= sweetStart + sweetW + 2;
        ctx.ui.closeModal();
        g.energy = clamp(g.energy - 8, 0, 100);
        if (!hit) {
          ctx.AudioSys.sfxBad();
          ctx.ui.addToast('💦 The fish slipped off the hook! Try again!', 'warn');
          ctx.ui.advanceTime(20);
          return;
        }
        // Weighted rarity roll (Earthworm bait shifts rare weights up!)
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

  // 16. Bug Catching Net Mini-Game (Paruparo, Tutubi, Alitaptap, Salagubang!)
  mg.startBugCatchMinigame = (zoneKind = 'plaza') => {
    const g = ctx.game;
    if (!g.gear.bug_net && !g.creativeMode) {
      ctx.ui.addToast('🥅 Buy a Lambat Bug Catching Net at Tatay Mario Bait Hut or Aling Rosa Nursery!', 'warn');
      return;
    }
    const hr = g.timeMin / 60;
    const isNight = hr >= 18 || hr < 5.5;
    let pool = BUG_SPECIES.filter(b => b.time === 'any' || (isNight ? b.time === 'night' : b.time === 'day'));
    if (zoneKind === 'creek') pool = isNight ? [BUG_SPECIES[3], BUG_SPECIES[4]] : [BUG_SPECIES[2], BUG_SPECIES[0]];
    if (!pool.length) pool = [BUG_SPECIES[0]];
    const target = pool[Math.floor(Math.random() * pool.length)];

    let pos = 0, dir = 1;
    ctx.ui.openModal(`🥅 LAMBAT BUG CATCHING — ${target.icon} ${target.name}!`, (body) => {
      body.innerHTML = `<div class="mg-order-box">
          <div style="font-size:20px;color:#4ade80;margin-bottom:8px;">A wild <strong>${target.icon} ${target.name}</strong> is fluttering nearby! Swipe in the GREEN zone!</div>
          <div class="grill-bar-wrap"><div class="grill-sweet" style="left:36%;width:28%;"></div><div class="grill-cursor" id="bg-cur"></div></div>
        </div>
        <div style="text-align:center;"><button class="px-btn green" id="bg-hit">🥅 SWIPE NET! [SPACE]</button></div>`;
      const cur = body.querySelector('#bg-cur');
      const timerId = registerModalInterval(() => {
        pos += dir * 4.0;
        if (pos >= 96) { pos = 96; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cur.style.left = pos + '%';
      }, 22);

      body.querySelector('#bg-hit').addEventListener('click', () => {
        clearInterval(timerId);
        const ok = pos >= 34 && pos <= 66;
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

  return mg;
}
