# Maligaya Crossing - Philippines Simulator

<p align="center">
  <img src="./assets/maligaya-crossing-logo.png" alt="Maligaya Crossing - Philippines Simulator Logo" width="420">
</p>

> *A cozy, atmospheric 3D Filipino barangay life simulation game set in **Barangay Maligaya**, with intercity travel to **Makati / Cubao CBD** and **Baguio City (Burnham Park)**.*
>
> *Formerly **Baon & Pangarap 3D**, **Takipsilim: Barangay Maligaya**, and **The Philippines Simulator (3D)**.*

---

## Play & Launch

- **GitHub Pages (Live Web Build)**: Enable GitHub Pages from `main` / `(root)` to serve [`index.html`](./index.html) at `https://zenvi024.github.io/maligaya-crossing/`.
- **Google Sites Embed**:
  - **Recommended (Best Save Support)**: Insert → **Embed** → **By URL** → paste your GitHub Pages URL (`https://zenvi024.github.io/maligaya-crossing/`).
  - **Single-File Embed (No Hosting Needed)**: Copy [`google-sites-embed.html`](./google-sites-embed.html) into Google Sites via Insert → **Embed** → **Embed code**.

---

## 1. Core Vision & Aesthetic Direction

- **Setting & Protagonist**: Play as working student **Jun-Jun Reyes** navigating a 7-day Finals Week & bills-payment story (or play endlessly in **Sandbox Mode** or **Creative Mode**).
- **Signature Atmosphere**: Every new game begins at **5:00 PM Golden Sunset** (*Takipsilim*) — warm coral clouds, slanted volumetric sunbeams, glowing dusk bistro string lights, and a rich saturated palette.
- **Cultural Authenticity**: Taglish dialogue, Sarao Jeepneys with chrome hood horses and swinging *sampaguita* garlands, TODA Tricycles, covered switchback LRT-2 station stairs, Spanish-Colonial Baroque church architecture, *Perya* Color Game, *Halo-Halo*, *Ihaw-Ihaw*, *Taho*, *Sorbetes*, *Sipa*, and *Simbang Gabi*.
- **Custom Cozy Logo + Procedural 3D World**: Pairs a warm hand-illustrated wooden-plaque title logo with 100% procedural `CanvasTexture` pixel-art 3D geometry and a synthesized **Web Audio API** multi-track soundtrack and SFX engine.

---

## 2. Highlights of the v19 Polish & Indie Release

- **Cozy Illustrated Rebrand**: Rebranded to **Maligaya Crossing - Philippines Simulator** with a custom wooden-plaque sunset logo (`assets/maligaya-crossing-logo.webp` / `.png`) and matching favicon on a clean, unobstructed golden-hour drone title screen.
- **Clean Modular Architecture + Dual Build**: Split the 5,200-line monolith into maintainable ES modules under [`src/`](./src/) bundled via `esbuild` into both a fast GitHub Pages web app ([`index.html`](./index.html) + [`dist/`](./dist/)) and a self-contained [`google-sites-embed.html`](./google-sites-embed.html).
- **GPU Instancing & Zero-Allocation Particle Pools**:
  - Batched repeated static geometry (36 residential/horizon houses, 62 trees/palms, curbs, bollards, road studs, Meralco poles/wires, Sierra Madre peaks, Manila skyline, church pews, classroom desks/chairs/books, Baguio pines/lanterns/lily pads) via [`InstancedBatcher`](./src/vfx/instancing.js).
  - Replaced all 10 per-frame particle mesh allocations (`exhaustPuffs`, `steamPuffs`, `tireDust`, `waterSplashes`, `fallingLeaves`, `windDebris`, `fireworkParticles`, `shootingStars`, `rainRipples`, `wetFootprints`) with 3 fixed-size instanced pools in [`ParticlePools`](./src/vfx/pools.js).
  - Added **Low / Medium / High** Graphics Quality Presets inside `⚙️ GFX`.
- **Spatial & 3D Visual QA Fixes**:
  - Relocated 6 creek-submerged trees to the banks of Maligaya Creek and cleared the palm blocking the LRT-2 staircase entrance.
  - Trimmed `westAve` and `eastAve` cleanly to Main Blvd so residential blocks and LRT piers never overlap asphalt; split road curbs cleanly around all 3 cross-avenues.
  - Shifted `mybiz` clear of Plaza bollards, moved the Perya Ferris Wheel cleanly behind the Perya tent, aligned Simbahan's signboard clear of Baroque pilasters, framed the LRT-2 station sign between Meralco poles, clamped all signboard text to prevent clipping, added colliders for Tanod Outpost / Waiting Shed / Overpass Piers / Arch Columns / LRT Stairs / Bleachers, hid the 1st-floor Bahay gable roof on 2nd-story expansion, and replaced the floating blue Church exit wall with an illuminated oak threshold.
  - Added smooth **ray-vs-AABB interior camera wall-avoidance** across Bahay, Supermall, Campus, and Simbahan.
- **UI/UX, Audio & Save/Load Completeness**:
  - Dynamic non-overlapping HUD layout (`--hud-bottom`, `--mm-w`, `--mm-h`) verified at `1440×900`, `1280×720`, and `390×844` mobile.
  - Expanded animated 2D pixel-art shop vignettes to **14 shops** (adding *Halo-Halo*, *Car Wash*, *Pet Shop*, and *Labada*) with leak-proof modal lifecycle timers.
  - Complete **v7 Save/Load parity** (`localStorage` + Unicode-safe Base64 Save Codes) preserving Creative Mode, bike tuning, Bantay/Muning companions, Daily Quests, 2nd-floor Bahay renovation, wearable 3D accessories, daily ledger, graphics/audio preferences, and camera state.
  - Zero silent cash deductions: every `[F]` spend now opens a clear confirmation modal.
  - Master Web Audio `DynamicsCompressorNode` limiter, `sfxVol` applied across fireworks/thunder/rain, and clean suspend/resume on tab hide.
  - Automated Playwright E2E + visual regression suite ([`tests/smoke.py`](./tests/smoke.py)).

---

## 3. Project Structure

```text
maligaya-crossing/
├── index.html                  # GitHub Pages / Web entry point
├── google-sites-embed.html     # Self-contained single-file HTML for Google Sites Embed Code
├── assets/                     # Cozy Maligaya Crossing logo (WebP/PNG) & favicon
├── dist/                       # Bundled JS + minified CSS generated by `npm run build`
├── scripts/
│   └── build.mjs               # esbuild bundler + single-file embed generator
├── src/
│   ├── main.js                 # Game loop, controls, interior camera avoidance & bootstrap
│   ├── data.js                 # Static locations, NPCs, items, recipes, presets & bounds
│   ├── state.js                # Shared state & v7 Save/Load + Base64 Save Codes
│   ├── audio.js                # Web Audio API synth BGM + SFX + limiter
│   ├── styles.css              # Cozy UI, title screen & responsive non-overlapping HUD
│   ├── vfx/
│   │   ├── instancing.js       # THREE.InstancedMesh batcher
│   │   └── pools.js            # Zero-allocation pooled instanced particle emitters
│   ├── world/
│   │   ├── textures.js         # Cached procedural NearestFilter CanvasTextures
│   │   ├── town.js             # 2x Barangay Maligaya 3D open world (25 locations)
│   │   └── interiors.js        # Supermall, Bahay, Campus, Simbahan, Makati CBD & Baguio
│   ├── minigames/
│   │   └── index.js            # 13+ interactive mini-games & Bulletin Board
│   └── ui/
│       ├── hud.js              # HUD, minimap, full-screen GPS map, GFX & Game Menu
│       ├── modals.js           # Smartphone OS, shops, renovations, transit & interactions
│       └── vignettes.js        # 14 animated 2D pixel-art shop vignettes + timer lifecycle
└── tests/
    └── smoke.py                # Automated Playwright E2E + layout + Save/Load verification
```

---

## 4. Development & Build Commands

```bash
# Install dependencies (esbuild)
npm install

# Build dist/ bundle + minified CSS + standalone google-sites-embed.html
npm run build

# Watch src/ for live local development
npm run dev

# Run automated Playwright E2E smoke test suite
npm run test:smoke
```

---

## 5. Controls Reference

| Key / Input | Action |
| :--- | :--- |
| `W / A / S / D` or Arrow Keys | Move / Ride (camera-relative) |
| `Q / E` or Mouse Drag | Rotate 360° camera orbit |
| `F` or `Enter` | Interact / Enter building / Hail passing Jeepney or Tricycle |
| `Space` | Jump / Mini-game action button |
| `Tab` | Open GTA-style Radial Quick-Wheel |
| `M` | Open Full-Screen Metro & Intercity GPS Map |
| `H` | Toggle Zen / Minimal Screenshot HUD |
| `Esc` | Open Pause / Game Menu (Restart & Creative Mode) |
| `P` / `K` / `I` / `J` | Smartphone OS / Skills & Hearts / Bag / Story Progress |
| `R` | Mount / Dismount BMX or E-Bike |
| `V` / `C` | Toggle First-Person POV / Cycle 4 Camera Modes |
| `O` | Open 3D Photo Mode (Live Sun Slider, Filters, 21:9 Bars, PNG Snap) |
| `G` | Open Graphics, Quality Presets, Audio Mixer, UI Scale & Fireworks Panel |
| `F5` / `?` | Save Manager / Controls Cheat-Sheet |

---

## 6. Critical Engineering Guardrails

1. **Three.js r128 Color Space**: Keep `renderer.toneMapping = THREE.NoToneMapping` and do **not** enable `THREE.sRGBEncoding` or `ACESFilmicToneMapping` (causes double-gamma white washout on procedural `CanvasTexture` assets). Keep `preserveDrawingBuffer: true` for Photo Mode PNG snapshots.
2. **InstancedMesh r128 Compatibility**: Always set `im.frustumCulled = false` instead of calling `im.computeBoundingSphere()` (not available in r128).
3. **TDZ & Loop Safety**: Keep `const lampsOn` and `const bistroOn` hoisted immediately after `isNight` and `brownout` at the top of `if (g.sceneMode === 'town')`, and preserve `try / catch` inside `loop(ts)`.
4. **Performance Budget**: Cap `pixelRatio <= 1.25` (preset-controlled), keep `sunLight.shadow.mapSize <= 512`, never enable `castShadow` on horizon villages, and throttle HUD/minimap/CanvasTexture updates.
5. **Input & Gameplay Integrity**: Keep `M` mapped strictly to Full-Screen Map, preserve `clearAllKeys()` on focus/blur/modal/dialogue events, preserve 2-stage Pick-Up → Drop-Off + Energy + cooldown on deliveries, and never silently deduct money on `[F]`.

---

## 7. Complete Milestone History (v1–v19)

1. **v1** — 2D side-scrolling prototype (`baon_at_pangarap.html`).
2. **v2** — Full Three.js r128 3D voxel engine with procedural pixel textures.
3. **v3** — Multi-street open town, GTA minimap, 3-slot saves, Karma & Sanglaan.
4. **v4** — Walkable Supermall interior, hail-to-ride TODA tricycles, 360° camera.
5. **v5** — Dynamic skybox, Bahay & Pamantasan interiors, Smartphone OS, Skills, Bikes.
6. **v6** — Elevated LRT-2 Viaduct, First-Person POV, Milk Tea Business, Home Renovations, Rhythm Videoke, 3-Point Liga, Typhoon floods.
7. **v7** — 2-stage Delivery anti-exploit & tab-switch stuck-key fixes.
8. **v8** — Makati CBD & Baguio City Burnham Park maps, Bilyaran, Konduktor, Bantay the Aspin, Simbang Gabi.
9. **v9** — Sierra Madre mountains, rain ripples/umbrellas, LED billboards, 3D Photo Mode.
10. **v10** — Lighting & color-space calibration (vibrant sunset tones).
11. **v11** — Dr. Jose Rizal Monument, Plaza mosaic, Fireworks, Baguio Swan Boats, `⚙️ GFX` panel.
12. **v12** — Radial Quick-Wheel, Zen HUD, Full-Screen GPS Map, Messenger pop-ups, Creative Mode.
13. **v13** — Cozy lived-in interiors, bistro string lights, Audio reliability & night *kuliglig* crickets.
14. **v14** — Golden Manila Engine visual overhaul (sunbeams, awnings, puddles, blinking NPCs, 21:9 bars).
15. **v15** — 2x City expansion, 5:00 PM Sunset start, Plaza cobble apron & bollards, Song/Haircut modals.
16. **v16** — Spanish-Colonial Baroque Simbahan exterior & walkable interior + 2D shop vignette engine.
17. **v17** — Mabuhay Masterpiece Overhaul: Maligaya Creek, Pedestrian Overpass, Welcome Arches, Manila skyline.
18. **v18** — 3x FPS pass, LRT-2 switchback staircase, Perya, Car Wash, Halo-Halo, Labada, Pet Shop (Muning), Bulletin Board, 2nd-story Bahay.
19. **v19 — Maligaya Crossing Release**: Rebrand + cozy custom logo, ES module refactor + `esbuild` + Google Sites single-file build, GPU instancing + zero-allocation particle pools, spatial/camera/UI audit fixes, complete v7 Save/Load parity, and automated Playwright E2E verification.
