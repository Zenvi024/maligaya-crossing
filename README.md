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

## 2. Highlights of the v20 "Bukid & Grand Visual Overhaul" Expansion

- **Grand Barangay Visual Overhaul**:
  - **Full-Town Streetlamp Network**: Warm GPU-instanced streetlamps lining every boulevard, side avenue, and creek bank (Main flanks, South Blvd, Deep South Agri Strip, West/East/Cross Avenues, Creek stone lantern bollards & fairy-light bridge arches), powered by **dynamic nearest-4 point lights** following the player at dusk/night!
  - **Lush Residential Yards & Gardens**: Every residential house now features fenced front/side yards, green lawns, stepping stones, blooming garden beds, side trees, and cozy *papag* benches — plus **30+ extra Acacia, Golden-Mango & Coconut Palm trees**, zebra crosswalks at all 9 intersections, wildflowers, creek reeds, a **TODA Tricycle Terminal Shed**, a **Patintero chalk grid**, sweeping/watering living neighbors, free-range *looban* hens, and creek dragonflies.
- **Big Walkable 3D Backyard Farm (*Likod-Bahay Bukid*)**:
  - Accessible right behind **Bahay ni Nanay #14** via the visible **Bamboo Farm Gate** outside OR directly through **Bahay's Back Door**!
  - **36 Dynamic 3D Crop Plots** (18 starter + 18 expandable) growing 10 Pinoy *Bahay Kubo* crops (*Pechay, Kamatis, Talong, Sitaw, Okra, Sili Labuyo, Kalabasa, Ampalaya, Mais, Ube*) with 4 growth stages, wet soil darkening, fertilizer star quality, spinning **Brass Auto-Sprinklers**, and a **Typhoon-Proof Bamboo Shade Greenhouse**.
  - **5 Permanent Tropical Orchard Fruit Trees** (*Calamansi, Mangga, Saging, Papaya, Buko*).
  - **Animated 3D Backyard Livestock**: Roaming **Native Chickens (*Manok / Sisiw*)**, **Pink Piglets (*Biik → Prize Hog*)**, swimming **Itik Ducks**, **Dairy Goats (*Kambing*)**, and a **Mini Kalabaw** (+25% overnight shipping bonus!) across upgradeable Coop, Pigpen, Duck Pond & Grazing Pasture zones.
  - **Homestead Crafting & Decor**: Refreshing *Posong Tubig* well, **Artisan *Gawaan* Shed** (*Atchara, Itlog na Maalat, Calamansi Cooler, Banana Cue, Ube Halaya, Compost*), **Palengke Shipping Crate**, and **8 placeable 3D Yard Decor sets** synced across both the Backyard Farm and Bahay front yard!
- **10 New Cozy Shops & Landmarks (34 Grounded Town Buildings + 24 Animated 2D Vignettes)**:
  - **Mang Ernesto's Agrivet & Poultry Supply** · **Aling Rosa's Binhi & Plant Nursery** · **Kuya Danny's Hardware & Panday** · **Lola Caring's Kakanin & Kapehan** · **Kuya Elmer's Buko & Fruit Stand** · **Muebles ni Mang Cesar (3D Yard Decor)** · **Sampaguita & Bulaklak Corner** · **Tatay Mario's Pamingwit & Bait Hut** · **Glowing Dusk Balut, Penoy & Chicharon Kariton** · **Walkable 3D Maligaya Nature Museum & Collector's Hall** (live Aquarium, Butterfly Terrarium & Prize Harvest Pedestals with Curator Ate Clara!).
- **Animal Crossing × Stardew Cozy Gameplay Loops**:
  - **Maligaya Creek Fishing** mini-game (6 species incl. Legendary Golden Koi), **Bug Catching Net (*Lambat*)** mini-game (5 species), **Sunday Barangay *Bagsakan* Harvest Festival** in Plaza Maligaya, **Neighbor Farm Produce Requests** on the Bulletin Board, **NPC Gifting** (Sampaguita, Bouquets, Kakanin, Harvests), Smartphone **📖 Almanac** & **🌾 Bukid Status** apps, **Creative Mode Farm Toolkit**, and full **v8 Save/Load parity**.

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
│   ├── main.js                 # Game loop, controls, dynamic nearest-4 lights, farm/museum anims
│   ├── data.js                 # 34 locations, crops, trees, livestock, fish, bugs, decor & recipes
│   ├── state.js                # Shared state, daily farm growth & v8 Save/Load + Base64 Codes
│   ├── audio.js                # Web Audio API synth BGM + SFX + limiter
│   ├── styles.css              # Cozy UI, title screen & responsive non-overlapping HUD
│   ├── vfx/
│   │   ├── instancing.js       # THREE.InstancedMesh batcher
│   │   └── pools.js            # Zero-allocation pooled instanced particle emitters
│   ├── world/
│   │   ├── textures.js         # Cached procedural NearestFilter CanvasTextures
│   │   ├── town.js             # 2x Barangay Maligaya 3D open world (34 locations + full lamps/yards)
│   │   ├── farm.js             # Big Walkable 3D Backyard Farm (36 plots, orchard, livestock, decor)
│   │   └── interiors.js        # Supermall, Bahay, Campus, Simbahan, Nature Museum, Makati CBD & Baguio
│   ├── minigames/
│   │   └── index.js            # 15+ mini-games (Fishing, Bug Net, Sipa, Ihaw, Videoke, Liga, etc.)
│   └── ui/
│       ├── hud.js              # HUD, minimap, GPS map (w/ Farm tab), GFX & Creative Toolkit
│       ├── modals.js           # Smartphone OS, shops, renovations, transit & interactions
│       ├── farm_ui.js          # Backyard Farm, 10 new shops, Museum Curator, Almanac, Gifts & Bagsakan
│       └── vignettes.js        # 24 animated 2D pixel-art shop vignettes + timer lifecycle
└── tests/
    └── smoke.py                # Automated Playwright E2E + visual QA + v8 Save/Load verification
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
| `F` or `Enter` | Interact / Enter Building or Backyard Farm / Fish / Swing Bug Net / Hail Rides |
| `Space` | Jump / Mini-game action button |
| `Tab` | Open GTA-style Radial Quick-Wheel |
| `M` | Open Full-Screen Metro, Backyard Farm & Intercity GPS Map |
| `H` | Toggle Zen / Minimal Screenshot HUD |
| `Esc` | Open Pause / Game Menu (Restart & Creative Farm Toolkit) |
| `P` / `K` / `I` / `J` | Smartphone OS (Almanac & Bukid) / Skills & Hearts / Bag / Story Progress |
| `R` | Mount / Dismount BMX or E-Bike |
| `V` / `C` | Toggle First-Person POV / Cycle 4 Camera Modes |
| `O` | Open 3D Photo Mode (Live Sun Slider, Filters, 21:9 Bars, PNG Snap) |
| `G` | Open Graphics, Quality Presets, Audio Mixer, UI Scale & Fireworks Panel |
| `F5` / `?` | Save Manager (v8 Parity) / Controls Cheat-Sheet |

---

## 6. Critical Engineering Guardrails

1. **Three.js r128 Color Space**: Keep `renderer.toneMapping = THREE.NoToneMapping` and do **not** enable `THREE.sRGBEncoding` or `ACESFilmicToneMapping` (causes double-gamma white washout on procedural `CanvasTexture` assets). Keep `preserveDrawingBuffer: true` for Photo Mode PNG snapshots.
2. **InstancedMesh r128 Compatibility**: Always set `im.frustumCulled = false` instead of calling `im.computeBoundingSphere()` (not available in r128).
3. **TDZ & Loop Safety**: Keep `const lampsOn` and `const bistroOn` hoisted immediately after `isNight` and `brownout` at the top of `if (g.sceneMode === 'town')`, and preserve `try / catch` inside `loop(ts)`.
4. **Performance Budget**: Cap `pixelRatio <= 1.25` (preset-controlled), keep `sunLight.shadow.mapSize <= 512`, never enable `castShadow` on horizon villages, and throttle HUD/minimap/CanvasTexture updates.
5. **Input & Gameplay Integrity**: Keep `M` mapped strictly to Full-Screen Map, preserve `clearAllKeys()` on focus/blur/modal/dialogue events, preserve 2-stage Pick-Up → Drop-Off + Energy + cooldown on deliveries, and never silently deduct money on `[F]`.

---

## 7. Complete Milestone History (v1–v20)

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
20. **v20 — Bukid & Grand Barangay Overhaul**: Full-town streetlamps + dynamic nearest-4 point lights, lush residential gardens & 30+ extra trees, big walkable 3D Backyard Farm (36 plots, 5 fruit orchard trees, 5 animated livestock species, Artisan Shed, Shipping Crate & 8 3D Yard Decor sets), 10 new cozy shops & walkable 3D Nature Museum, Creek Fishing, Bug Catching Net, Sunday *Bagsakan* Harvest Contest, NPC Gifting, Smartphone Almanac, Creative Farm Toolkit, and v8 Save/Load parity.
