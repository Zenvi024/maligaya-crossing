# THE PHILIPPINES SIMULATOR (3D)

> *Formerly **Baon & Pangarap 3D** and **Takipsilim: Barangay Maligaya***

An atmospheric, Filipino-culture-rich 3D voxel/low-poly life simulation game set in **Barangay Maligaya** (Quezon City / Metro Manila inspired), with intercity travel to **Makati / Cubao CBD** and **Baguio City (Burnham Park)**. Built as a single self-contained HTML file powered by **Three.js r128**, 100% procedural `CanvasTexture` pixel-art materials, and a synthesized **Web Audio API** multi-track soundtrack and SFX engine.

---

## 1. Core Vision & Aesthetic Direction

- **Setting & Protagonist**: Play as working student **Jun-Jun Reyes** navigating a 7-day Finals Week & bills-payment story (or play endlessly in **Sandbox Mode** or **Creative Mode**).
- **Signature Atmosphere**: Every new game begins at **5:00 PM Golden Sunset** (*Takipsilim*)—warm coral clouds, slanted volumetric sunbeams, glowing dusk bistro string lights, and a vibrant saturated palette (never bleached or washed out).
- **Cultural Authenticity**: Taglish dialogue, Sarao Jeepneys with chrome hood horses and swinging *sampaguita* garlands, TODA Tricycles, covered switchback LRT-2 station stairs, Spanish-Colonial Baroque church architecture, *Perya* Color Game, *Halo-Halo*, *Ihaw-Ihaw*, *Taho*, *Sorbetes*, *Sipa*, and *Simbang Gabi*.
- **Zero External Media Assets**: Every texture, sign, 2D animated shop vignette, sound effect, and musical track is generated procedurally in-browser.

---

## 2. Complete Development History (Chronological)

This project evolved iteratively through 18 major milestones:

1. **v1 — 2D Side-Scrolling Prototype (`baon_at_pangarap.html`)**: Terraria-style 2D pixel life sim with a 7-day tuition/bills story, part-time jobs, school quizzes, weather, and Web Audio chiptune music.
2. **v2 — Full 3D Voxel Engine**: Migrated to Three.js r128 with `THREE.NearestFilter` procedural `CanvasTexture` art, dynamic shadows, 3D jeepneys/tricycles, Ihaw-Ihaw, Ukay-Ukay 3D outfits, Kanto Videoke, and Aling Marites.
3. **v3 — Open Town Expansion**: Added multi-street layout, live GTA-style minimap, 3-slot `localStorage` Save/Load + Base64 Save Code Export/Import, Health Center, Simbahan, Sanglaan/Micro-Loan, Karma & Debt consequences, random life events, and AABB building collisions.
4. **v4 — Grand Town & 360° Camera**: Added walkable 3D **Maligaya Supermall** interior (4 stalls), Panaderia, Barbershop, hail-to-ride (`F`) TODA Tricycles, 360° camera rotation (`Q`/`E` + drag) with camera-relative movement, and Title Screen Story/Sandbox/Difficulty selectors.
5. **v5 — Metro Maligaya Ultimate Edition**: Added dynamic tropical Skybox Dome, volumetric streetlamp cones, wet rain roads, 3 walkable interiors (Bahay ni Nanay, Pamantasan Classroom & Library, Supermall), Palengke *Tawad* & Night Market, Smartphone OS (`P`), 4 Skill Trees (`K`), ownable/rideable 3D BMX & E-Bike (`R`), cinematic commuter rides, NPC Friendship Hearts, and Exam *Kodigo*.
6. **v6 — Master Edition**: Added pitched gable roofs (`ExtrudeGeometry`), unobstructed framed signs, Elevated LRT-2 Viaduct with animated 4-car Skytrain, First-Person POV (`V`), ownable/upgradeable Milk Tea & Siomai Business (Lv 1–3), Bahay 3D Home Renovations (Bed, AC, PC, TV, 3D Trophy Shelf), free Home-Cooking Kitchen, 4-Lane Rhythm Videoke (`D/F/J/K`), Barangay Fiesta 3-Point Basketball Liga, Typhoon Signal #2 floodwaters, Town Beautification Projects, Post-Graduation Career Paths, and 12-Medal Achievement Tracker.
7. **v7 — Exploit & Input Bug Fixes**:
   - Fixed infinite delivery cash exploit by converting deliveries to 2-stage **Pick-Up → Drop-Off** across distant locations + `-10` Energy + `35s` cooldown (`game.deliveryCooldown`).
   - Fixed tab-switch stuck-walking bug via `clearAllKeys()` bound to `blur`, `focus`, `visibilitychange`, `openModal()`, and `showDialogue()`.
8. **v8 — Metro & Baguio Intercity Expansion**: Added 2 new playable 3D maps (**Makati / Cubao CBD** via ₱25 LRT-2 with BPO Night Shift, Recto Review Center, Cineplex, Studio Condo, and Rival Conyo Kyle; **Baguio City Burnham Park** via ₱700 Provincial Bus with pine trees, lake boat ride, Strawberry Stall, and Night Ukay), **Kanto Bilyaran** 3-Ball Pool, **Jeepney Konduktor** *Sukli* Rush, Wholesale Business Stocking (2x profit), adoptable **Bantay the Aspin**, Bahay Backyard *Gulayan*, *Simbang Gabi* Ber-Months mode, and dawn rooster *tilaok* SFX.
9. **v9 — Visual Overhaul + Cinema & Photo Mode**: Added weathered textures, Sierra Madre mountain ridge, 3D curbs & storm-drain grates, Meralco pole transformers, volumetric headlight beams, doorway light pools, wind-swaying palms & flag, *gamu-gamo* moths, tire dust, sleeping cat, scattering *maya* birds, 3D Delivery Beacon, smooth fade transitions, Manila Bay sun-halo flare, cloud shadows, raindrop ripples, wet footprints, NPC rain umbrellas, scrolling Supermall LED billboard, Videoke equalizer, Jeepney chrome hood horses, and **3D Photo Mode (`O`)** with 4 film filters & PNG export.
10. **v10 — Lighting & Color-Space Calibration Fix**: Fixed user-reported washed-out/overly bright rendering by removing Three.js r128 `outputEncoding = THREE.sRGBEncoding` / `ACESFilmicToneMapping` double-gamma washout and calibrating time-of-day `hemiLight` / `ambientLight` / `sunLight` curves.
11. **v11 — Grand Visual Showcase Update**: Added working 3D intersection traffic lights, Dr. Jose Rizal 3D Monument on a radial mosaic Plaza Maligaya, LRT-2 Arched Glass Canopy, spinning rooftop AC fans, stainless water tanks, street murals, 3D Plaza Fireworks (`AudioSys.sfxFirework()`), night shooting stars, blinking high-altitude Manila airplanes, Baguio Burnham Lake 3D Swan Boats & mountain mist, spinning vehicle/bike wheels with exhaust puffs & red taillights, visible equipped 3D gear on Jun-Jun (headphones, reviewer book, glowing phone), and the live **`⚙️ GFX`** control panel.
12. **v12 — Grand UI/UX Overhaul & Creative Mode**: Added GTA-style **Radial Quick-Wheel (`Tab`)**, **Zen Screenshot HUD (`H`)**, animated rolling cash counter with floating `±₱` deltas, critical stat pulse (`< 25%`), rich context-aware `[F]` action cards, **Full-Screen Metro & Intercity GPS Map (`M`)** with category filters, click-to-pin 3D cyan waypoint beam & top RPG Compass Bar, realistic **Jun-Jun OS Smartphone Frame** with App Grid & **Daily Pera & Tuition Tracker**, **Messenger-style Chat Pop-Ups**, **Stardew/Persona-style End-of-Day Report Card**, one-tap **Controls Cheat-Sheet (`?`)**, UI Scale selector (85% / 100% / 115%), and **Pause / Game Menu (`Esc`)** with **Restart** and **Creative Mode** (infinite stats + instant `+₱10,000`, time, weather, and unlock toolkit).
13. **v13 — Cozy Lived-In Barangay, Polished Interiors & Audio Fix**: Fixed missing music/SFX (remapped `M` from silent mute to Full-Screen Map, added auto-resume on every click/keypress, boosted warm BGM gain, added Music & SFX volume sliders in `⚙️ GFX`, and added soft night *kuliglig* crickets). Added dusk bistro string lights, *papag* & plaza benches with seated neighbors, swaying *sampayan* laundry, crosswalks, Panaderia/Ihaw/Taho steam wisps, drifting golden leaves, and fully furnished **Supermall** (2nd-floor glass balcony, skylight beams, palms, benches, directory kiosk, arcade cabinets), **Bahay ni Nanay** (rug, dining table with *pandesal*, framed photos, capiz window, altar candle), and **Pamantasan** (chalkboard text, podium, PH flag, student desks, colorful bookshelves, reading table with banker's lamp, ceiling fans).
14. **v14 — Golden Manila Engine Visual Overhaul**: Added shimmering rain puddles, volumetric golden-hour sunbeams, flickering 3D neon storefront tubes, striped shop awnings, 2nd-floor balconies, steel *sari-sari* grilles, Meralco meter boxes, grounded contact shadows on all characters/vehicles, breathing/blinking/head-turning NPCs, running water splashes, dawn *tandang* rooster, *paruparo* butterflies, fountain *alitaptap*, LRT-2 train headlights & waiting commuters, Makati CBD beacons & stock ticker, Baguio lakeside lanterns & lotus pads, smooth minute-by-minute sky/lighting interpolation, dynamic bike-speed FOV, and 21:9 Cinema Letterbox bars in Photo Mode.
15. **v15 — 2x City Expansion, Sunset Start & Full UI Audit**: Expanded playable town to **2x size** (`-132..132` × `-38..92`) with 26+ residential houses, distant out-of-bounds horizon villages, dense trees, fire hydrants, *basurahan* bins, road studs, and sari-sari coolers. Changed every new game to start at **5:00 PM Sunset**. Fixed Plaza road bleeding via a split Cross Ave + raised Cobblestone & Sandstone Apron Promenade with stone bollards; grounded all bistro string lights on cast-iron posts; added full 3D student chairs behind every school desk; upgraded Videoke to a Song Selection Modal + 360° stall access; replaced auto-haircut at Barbershop with a proper Haircut Style Modal.
16. **v16 — Filipino Baroque Church Interior & Animated 2D Indoor Shop Vignettes**: Remodeled **Simbahan ng San Isidro** into a grand Spanish-Colonial Baroque church (twin belfry bell towers, bronze bells, rose window, stepped pediment) with a **walkable 3D Church interior** (crimson aisle carpet, dark-wood pews, golden *retablo* altar, stained-glass floor shafts, flickering votive candles, Padre Tomas). Built a reusable animated **2D pixel-art vignette canvas engine (`mountShopVignette`)** inside Barbershop, Karinderya, Panaderia, Sari-Sari, and Comshop modals. Upgraded to a bigger painted Basketball Court (`18×12`) with evening floodlights, sagging multi-strand Meralco cables, organic multi-cluster trees & curved coconut palms, Supermall 3D escalator, and coral sunset clouds.
17. **v17 — Mabuhay Masterpiece Overhaul & Plaza Intersection Fix**: Fixed the Plaza entrance curb-slicing & squished dashed road artifact with a clean dark asphalt intersection box, seamless cobblestone entrance walkway, and split curbs. Added 320 twinkling 3D stars, moon halo, distant Metro Manila skyline with twinkling windows, golden dust motes, radial streetlamp halos, Philippine Pedestrian Overpass, East/West Barangay Welcome Arches, roaming *Sorbetes* cart, evening *Fishball/Kwek-Kwek* kariton, kids playing basketball, scenic **Maligaya Creek** with arched stone footbridges, Fiesta *tarpaulin*, live **`🌅 SUN`** scrubber in Photo Mode, Golden Cinema Glow toggle, and 2D vignettes for Ukay-Ukay, Palengke, Sanglaan, and Barangay Hall.
18. **v18 — THE PHILIPPINES SIMULATOR + Freeze Fix, 3x FPS Boost & Mega Barangay Features**:
    - Renamed game to **THE PHILIPPINES SIMULATOR**.
    - Fixed the first-play freeze caused by a TDZ `ReferenceError` (`lampsOn`/`bistroOn` accessed before declaration in `update(dt)`) and wrapped `loop(ts)` in a crash-safe `requestAnimationFrame`.
    - Applied a **3x FPS optimization pass**: capped `pixelRatio` to `1.25`, halved `sunLight.shadow.mapSize` to `512`, disabled `castShadow` on distant out-of-bounds houses, reused `tmpCamVec`, and throttled HUD (`8 FPS`), Minimap (`12 FPS`), and dynamic `CanvasTexture` uploads (`10 FPS`).
    - Rebuilt LRT-2 stairs into an authentic covered Philippine switchback (zig-zag) staircase tower flush beside the station.
    - Restored buying **Isaw/BBQ Skewers**, **Kwek-Kwek**, and **Fishball** at **Kuya Boy's Ihaw-Ihaw** with a 2D charcoal grill vignette.
    - Added 8 more walking NPCs, porch canopies/glowing porch lights/flower boxes/water tanks on residential houses, post-rain rainbows, typhoon wind debris, Tanod Outpost, *Waiting Shed ni Kapitan*, Piso-WiFi machine, Karinderya wall TV, *sampaguita* garlands, scrolling water ripples, wearable 3D accessories (Shades, *Buri* Hat, Scarf, Graduation *Sablay*), and a Title Screen golden-hour drone flyover.
    - Added **5 new buildings** (**Barangay Perya** with spinning 3D Ferris Wheel & **Color Game**, **Mang Ramon's Car Wash** with **Jeepney Wash Rush** & bike tune-up, **Aling Celia's Halo-Halo** with **Halo-Halo Rush**, **Tubig & Labada Express**, and **Maligaya Pet Shop** with Bantay super-sniffer & adoptable **Muning the Puspin Cat**), **Barangay Side-Quest Bulletin Board** (with **Sipa Challenge**), **Habal-Habal** commuter rides, and **2nd-Story Bahay Expansion**.

---

## 3. Architecture & Feature Map

The entire game currently lives in a single self-contained file (`baon_at_pangarap.html`):

| Section | Key Systems & Functions |
| :--- | :--- |
| **Dependencies** | `three.js` r128 (`cdnjs`), Google Fonts (`Press Start 2P`, `VT323`) |
| **Audio Engine** | `AudioSys` (Web Audio API oscillators + noise buffers, `musicVol`, `sfxVol`, Rondalla Day / Lo-Fi Night / Mall Pop / Night *Kuliglig* crickets / Rain ambience / SFX) |
| **7 Playable 3D Scenes** | `game.sceneMode`: `'town'` (`townGroup`), `'mall'` (`mallGroup`), `'bahay'` (`bahayGroup`), `'campus'` (`campusGroup`), `'church'` (`churchGroup`), `'cbd'` (`cbdGroup`), `'baguio'` (`baguioGroup`) |
| **25 Town Locations** | `LOCATIONS[]` + `townColliders[]`, plus 26+ non-interactive residential houses (`buildCozyHouse`) and out-of-bounds horizon villages |
| **11+ Mini-Games** | `startIhawMinigame`, `startKarinderyaMinigame`, `startEncodingMinigame`, `startQuizMinigame`, `startRhythmVideoke`, `startBasketballLiga`, `startBilyaranMinigame`, `startKonduktorMinigame`, `startBPOMinigame`, `startColorGame`, `startCarWashMinigame`, `startHaloHaloMinigame`, `startSipaMinigame` |
| **Animated 2D Shop UI** | `mountShopVignette(container, kind)` — supports `'barber'`, `'karinderya'`, `'panaderia'`, `'sarisari'`, `'comshop'`, `'ukay'`, `'palengke'`, `'sanglaan'`, `'barangay'`, `'ihaw'` |
| **UI / UX Systems** | `toggleRadialWheel` (`Tab`), `toggleZenHud` (`H`), `openFullMap` (`M`), `openSmartphone` (`P`), `openGfxPanel` (`G`), `togglePhotoMode` (`O`), `openGameMenu` (`Esc` — Restart & Creative Mode), `openControlsSheet` (`?`), `showMessengerPopup`, `showEndOfDaySummary` |
| **Persistence** | `localStorage` prefix `'baon_master3d_'` (`auto`, `slot1`, `slot2`, `slot3`) + Base64 Save Code export/import |

### Controls Reference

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
| `G` | Open Graphics, Audio Mixer, UI Scale & Fireworks Panel |
| `F5` / `?` | Save Manager / Controls Cheat-Sheet |

---

## 4. Critical Engineering Notes for Antigravity Agent

Read these carefully before editing—each rule prevents a previously encountered bug:

1. **DO NOT Enable `sRGBEncoding` or `ACESFilmicToneMapping` in Three.js r128**:
   - Keep `renderer.toneMapping = THREE.NoToneMapping`. Setting `renderer.outputEncoding = THREE.sRGBEncoding` without manually converting every procedural `CanvasTexture` and hex color causes severe double-gamma washout (everything turns overly white/bright).
   - Keep `preserveDrawingBuffer: true` on `THREE.WebGLRenderer` (required for Photo Mode PNG snapshots).
2. **Lighting & Variable Hoisting in `update(dt)`**:
   - Always keep `const lampsOn` and `const bistroOn` declared immediately after `isNight` and `brownout` at the top of `if (game.sceneMode === 'town')`. Putting them lower caused a TDZ `ReferenceError` that froze the game upon clicking Play.
   - Keep the `try { update(dt); renderer.render(scene, camera); } catch (err) { ... }` guard inside `loop(ts)` so `requestAnimationFrame` never dies silently.
3. **Performance / FPS Budget**:
   - Keep `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))` and `sunLight.shadow.mapSize = 512`.
   - Never enable `castShadow = true` on distant out-of-bounds horizon buildings or foliage.
   - Keep throttling on `updateHUD()` (`~8 FPS`), `renderMinimap()` (`~12 FPS`), and dynamic `CanvasTexture` billboards (`~10 FPS`).
   - Prefer shared `THREE.BufferGeometry` / `THREE.Material` instances for transient particles to avoid GC spikes and WebGL memory leaks.
4. **Audio Reliability**:
   - `AudioSys.init()` is bound to global `pointerdown` and `keydown`, and `playTone()` calls `this.ctx.resume().catch(() => {})` whenever suspended.
   - Keep **`M`** mapped to **Full-Screen Map** (not mute—players intuitively press `M` for Map and previously muted the whole game by accident).
5. **Input & Gameplay Integrity**:
   - Preserve `clearAllKeys()` on `blur`, `focus`, `visibilitychange`, `openModal()`, and `showDialogue()` to prevent stuck-walking after browser tab switches.
   - Preserve 2-stage Pick-Up → Drop-Off + `-10` Energy + `35s` cooldown on LalaBilis / Habal-Habal deliveries to prevent infinite cash loops.
   - Never make shop `[F]` interactions silently deduct money without opening a confirmation/choice modal (fixed for Barbershop & Ihaw-Ihaw).
6. **Zero Floating Geometry & Clean Road/Plaza Seams**:
   - `crossRoad` is intentionally split around Plaza Maligaya (`interBox` + `plazaEntry` cobblestone walkway + `crossSouth`), and sidewalk curbs at `z = -5.2, 20.7, 29.3` are split around `x = -4.8..4.8` so no asphalt bleeds under the plaza and no curb slices across an intersection.
   - Every overhead string light or banner must be anchored to grounded vertical posts (`y = 0`).

---

## 5. Recommended Next Steps for Antigravity Agent

1. **Modularize the Codebase (Vite + ES Modules)**: Split the ~4,900-line single HTML file into clean modules (`src/audio.js`, `src/state.js`, `src/world/town.js`, `src/world/interiors.js`, `src/minigames/`, `src/ui/`) while keeping a single-file build option if desired.
2. **GPU Instancing (`THREE.InstancedMesh`)**: Batch repeated static geometry (trees, residential houses, bollards, road studs, streetlamps, church pews) into `InstancedMesh` calls to cut draw calls by 70%+ and lock 60–120 FPS even on mobile.
3. **Interactive Interiors & Deeper Story**: Expand walkable interiors (e.g., *Perya* tent interior, Makati Condo interior), add full NPC daily schedules, and add multi-day branching story cutscenes with Nanay Rosa, Ate Bea, and Conyo Kyle.
4. **Object Pooling for Particles**: Replace remaining `new THREE.Mesh` spawns in `exhaustPuffs`, `steamPuffs`, `rainRipples`, `waterSplashes`, and `fireworkParticles` with fixed-size object pools for zero-allocation frames.
5. **Automated Smoke Tests**: Add a lightweight Playwright test that loads the page, clicks Play, checks for zero `console.error` / `pageerror` events, walks around, and opens key modals (`Tab`, `M`, `P`, `G`, `Esc`).
