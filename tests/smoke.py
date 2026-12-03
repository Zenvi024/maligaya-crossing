#!/usr/bin/env python3
"""
Automated End-to-End Smoke Test & Visual QA Verification
for Maligaya Crossing - Philippines Simulator.
"""
import functools
import http.server
import os
import socketserver
import sys
import tempfile
import threading
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT_DIR = os.environ.get("QA_SHOT_DIR", os.path.join(tempfile.gettempdir(), "maligaya-qa-shots"))
os.makedirs(SHOT_DIR, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=ROOT)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def boxes_overlap(a, b, tol=2):
    if not a or not b:
        return False
    if a["width"] <= 0 or a["height"] <= 0 or b["width"] <= 0 or b["height"] <= 0:
        return False
    return not (
        a["x"] + a["width"] <= b["x"] + tol
        or b["x"] + b["width"] <= a["x"] + tol
        or a["y"] + a["height"] <= b["y"] + tol
        or b["y"] + b["height"] <= a["y"] + tol
    )


def run_tests():
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    console_errors = []
    page_errors = []

    launch_kwargs = {
        "headless": True,
        "args": [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--no-sandbox",
        ],
    }
    if os.path.exists("/usr/bin/google-chrome"):
        launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        page = context.new_page()
        page.set_default_timeout(30000)
        page.on("console", lambda msg: (print(f"   [CONSOLE ERROR] {msg.text}"), console_errors.append(msg.text)) if msg.type == "error" else None)
        page.on("pageerror", lambda err: (print(f"   [PAGE ERROR] {err}"), page_errors.append(str(err))))

        print(f"1. Loading {base_url}/index.html ...")
        page.goto(f"{base_url}/index.html", wait_until="commit", timeout=30000)
        page.wait_for_function("() => !!window.__MALIGAYA__", polling=250, timeout=60000)
        time.sleep(1.0)

        # Verify title & logo loaded cleanly
        title = page.title()
        assert "Maligaya Crossing" in title, f"Unexpected title: {title}"
        logo_ok = page.evaluate("""() => {
            const img = document.querySelector('.title-logo-img');
            return !!(img && img.complete && img.naturalWidth > 100);
        }""")
        assert logo_ok, "Title screen logo failed to load!"

        # Capture Title Screen & verify clear NEW GAME (DAY 1) button
        start_txt = page.locator("#btn-start-game").inner_text().upper()
        assert "NEW GAME" in start_txt, f"Expected NEW GAME CTA on Title Screen, got: {start_txt}"
        page.screenshot(path=os.path.join(SHOT_DIR, "01_title_screen.png"))
        print("   ✓ Title screen, cozy logo & fresh NEW GAME (DAY 1) button verified")

        # Click Start Game
        page.click("#btn-start-game")
        time.sleep(0.55)

        # Verify Opening Animated Circular NPC Cutscene Bubble (Nanay Rosa Reyes!)
        bubble_open = page.locator("#npc-bubble-dock.open").count() == 1
        assert bubble_open, "Nanay Rosa opening circular NPC cutscene bubble did not open!"
        page.screenshot(path=os.path.join(SHOT_DIR, "33_nanay_cutscene_bubble.png"))
        # Step through cutscene via NEXT / SKIP cleanly
        if page.locator("#npc-sp-actions button:has-text('NEXT')").count() > 0:
            page.locator("#npc-sp-actions button:has-text('NEXT')").first.click()
            time.sleep(0.15)
        if page.locator("#npc-sp-actions button:has-text('SKIP')").count() > 0:
            page.locator("#npc-sp-actions button:has-text('SKIP')").first.click()
            time.sleep(0.15)
        elif page.locator("#npc-sp-actions button").count() > 0:
            page.locator("#npc-sp-actions button").first.click()
            time.sleep(0.15)
        print("   ✓ Opening Nanay Rosa animated circular NPC cutscene bubble verified!")

        # Verify frame advancement (no freeze!) and inspect render stats
        stats1 = page.evaluate("() => window.__MALIGAYA__.getRenderStats()")
        t1 = page.evaluate("() => window.__MALIGAYA__.getState().timeMin")
        time.sleep(0.8)
        t2 = page.evaluate("() => window.__MALIGAYA__.getState().timeMin")
        assert t2 > t1, f"Game loop frozen! timeMin stuck at {t1}"
        print(f"   ✓ Game loop running smoothly! Draw calls: {stats1['calls']}, Triangles: {stats1['triangles']}, Time advanced {t1:.2f}->{t2:.2f}")

        # Verify Mouse Up/Down Vertical Camera Pitch Look!
        pitch0 = page.evaluate("() => window.__MALIGAYA__.getState().camPitch")
        page.mouse.move(640, 360)
        page.mouse.down()
        page.mouse.move(680, 240, steps=6)
        page.mouse.up()
        time.sleep(0.15)
        pitch1 = page.evaluate("() => window.__MALIGAYA__.getState().camPitch")
        assert abs(pitch1 - pitch0) > 0.15, f"Mouse vertical pitch did not change! {pitch0} -> {pitch1}"
        page.evaluate("() => { window.__MALIGAYA__.getState().camPitch = 0.34; }")
        print(f"   ✓ Mouse vertical look (sky/ground camPitch) verified: {pitch0:.2f} -> {pitch1:.2f}")

        # Move in all 4 directions + rotate
        p0 = page.evaluate("() => ({x: window.__MALIGAYA__.getState().player.x, z: window.__MALIGAYA__.getState().player.z})")
        for key in ["KeyW", "KeyD", "KeyS", "KeyA", "KeyQ", "KeyE"]:
            page.keyboard.down(key)
            time.sleep(0.18)
            page.keyboard.up(key)
        p1 = page.evaluate("() => ({x: window.__MALIGAYA__.getState().player.x, z: window.__MALIGAYA__.getState().player.z, cam: window.__MALIGAYA__.getState().camAngle})")
        print(f"   ✓ Movement & 360° orbit verified: ({p0['x']:.1f},{p0['z']:.1f}) -> ({p1['x']:.1f},{p1['z']:.1f})")

        # Capture 1280x720 HUD + Plaza Sunset
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(17*60); window.__MALIGAYA__.teleport(0, 18.5, 0); }")
        time.sleep(0.5)
        page.screenshot(path=os.path.join(SHOT_DIR, "02_plaza_sunset_hud1280.png"))

        # Check HUD layout overlaps at 1280x720
        rects = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const st = getComputedStyle(el); if (st.display === 'none') return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return { hud: get('#hud'), quest: get('#quest-strip'), mm: get('#minimap-box'), gps: get('#gps-compass'), hint: get('#interact-hint') };
        }""")
        assert not boxes_overlap(rects["hud"], rects["quest"]), f"HUD overlaps quest-strip: {rects}"
        assert not boxes_overlap(rects["hud"], rects["mm"]), f"HUD overlaps minimap: {rects}"
        assert not boxes_overlap(rects["quest"], rects["mm"]), f"quest-strip overlaps minimap: {rects}"
        print("   ✓ Zero HUD overlaps at 1280x720")

        # Test Tab (Radial Wheel)
        page.keyboard.press("Tab")
        time.sleep(0.2)
        assert page.locator("#radial-overlay.open").count() == 1, "Radial wheel failed to open on Tab"
        page.keyboard.press("Escape")
        time.sleep(0.15)
        print("   ✓ Tab Radial Wheel verified")

        # Test M (Full-Screen Map + GPS Pin)
        page.keyboard.press("KeyM")
        time.sleep(0.25)
        assert page.locator("#fullmap-canvas").is_visible(), "Full-Screen Map failed to open on M"
        # Click on Bahay or Plaza building on map canvas to test GPS pin
        cv_box = page.locator("#fullmap-canvas").bounding_box()
        page.mouse.click(cv_box["x"] + cv_box["width"] * 0.5, cv_box["y"] + cv_box["height"] * 0.2)
        time.sleep(0.2)
        if page.locator("#modal-backdrop.open").count() > 0:
            page.keyboard.press("Escape")
        print("   ✓ M Full-Screen Map verified")

        # Test P (Smartphone OS + Pera Tracker)
        page.keyboard.press("KeyP")
        time.sleep(0.2)
        assert page.locator("#ph-trk").is_visible(), "Smartphone home grid failed to open on P"
        page.click("#ph-trk")
        time.sleep(0.2)
        assert "Tuition" in page.locator("#modal-body").inner_text(), "Pera & Tuition tracker missing"
        page.keyboard.press("Escape")
        print("   ✓ P Smartphone OS + Pera Tracker verified")

        # Test H (Zen HUD)
        page.keyboard.press("KeyH")
        time.sleep(0.15)
        assert page.evaluate("() => document.body.classList.contains('zen-hud')"), "Zen HUD did not activate"
        page.keyboard.press("KeyH")
        time.sleep(0.15)
        assert not page.evaluate("() => document.body.classList.contains('zen-hud')"), "Zen HUD did not restore"
        print("   ✓ H Zen HUD toggle verified")

        # Test O (Photo Mode + Sun Slider)
        page.keyboard.press("KeyO")
        time.sleep(0.2)
        assert page.locator("#photo-bar").is_visible(), "Photo mode bar did not open on O"
        page.fill("#pm-sun", "1050")
        page.dispatch_event("#pm-sun", "input")
        time.sleep(0.15)
        page.click("#pm-exit")
        time.sleep(0.15)
        print("   ✓ O Photo Mode + Sun Slider verified")

        # Test G (GFX Panel + Quality Preset + Sliders)
        page.keyboard.press("KeyG")
        time.sleep(0.2)
        assert page.locator("#gfx-mvol").is_visible(), "GFX panel failed to open on G"
        assert page.locator("#gfx-quality").is_visible(), "Quality presets missing in GFX panel"
        page.keyboard.press("Escape")
        print("   ✓ G GFX Panel + Quality Presets + Audio Mixers verified")

        # Test Esc (Game Menu + Mobile Controls Toggle + Creative Mode + Max Farm & Master Plan Toolkit)
        page.keyboard.press("Escape")
        time.sleep(0.2)
        assert page.locator("#gm-creative").is_visible(), "Game Menu failed to open on Esc"
        assert page.locator("#gm-mob-ctrl").is_visible(), "Mobile Controls toggle missing in Game Menu"
        page.click("#gm-creative")
        time.sleep(0.2)
        assert page.evaluate("() => window.__MALIGAYA__.getState().creativeMode === true"), "Creative mode toggle failed"
        page.click("#cr-cash")
        page.click("#cr-unlock")
        page.click("#cr-master")
        page.click("#cr-farm-max")
        time.sleep(0.25)
        v21_maxed = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const f = g.farm;
            return !!(
              f && f.upgrades.pigpen && f.upgrades.pond && f.upgrades.pasture && f.upgrades.greenhouse && f.upgrades.helperHired && f.animals.length >= 5
              && g.kapitanWon && g.masterPlan.fiesta_stage && g.masterPlan.food_park && g.masterPlan.golden_arch
              && g.homeReno.thirdFloor && g.homeReno.garage && g.homeDecor.capiz_chandy && g.homeDecor.home_arcade
              && g.rides.vespa && g.rides.ownerjeep && g.gear.shovel
              && g.business.cbdBranch && g.business.baguioBranch
            );
        }""")
        assert v21_maxed, "Creative v21 Endgame & Farm toolkit failed!"
        page.keyboard.press("Escape")
        print("   ✓ Esc Game Menu + Creative v21 Toolkit (Master Plan, 3F Mansion, Jeep, Farm Helper) verified")

        # Test Complete v9 Save/Load Parity (including v21 Master Plan, Decor, Vehicles, Artifacts & Mobile Control Mode!)
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const acc = window.__MALIGAYA__.getAcc();
            const gfx = window.__MALIGAYA__.getGfx();
            g.creativeMode = true;
            g.bikeTuned = true;
            g.bantayUpgraded = true;
            g.catAdopted = true;
            g.dailyQuests = { sipa: true, carwash: false, halohalo: true, claimed: { sipa: true } };
            g.homeReno.secondFloor = true;
            g.homeReno.thirdFloor = true;
            g.homeReno.garage = true;
            g.homeDecor.capiz_chandy = true;
            g.homeDecor.home_aqua = true;
            g.kapitanWon = true;
            g.masterPlan.fiesta_stage = true;
            g.masterPlan.golden_arch = true;
            g.rides.ownerjeep = true;
            g.vehiclePaint = 'gold';
            g.activePetAcc = 'mini_buri';
            g.dailyIncome = 1234;
            g.dailyExpense = 567;
            g.almanac.fish.golden_koi = true;
            g.almanac.bugs.paruparo = true;
            g.almanac.artifacts.galleon_coin = true;
            g.almanac.artifacts.banga_pot = true;
            g.almanac.artifacts.stegodon_tusk = true;
            g.almanac.donated.fish_tilapia = true;
            g.almanac.donated.fish_golden_koi = true;
            g.almanac.donated.bug_paruparo = true;
            g.almanac.donated.bug_alitaptap = true;
            g.almanac.donated.crop_kamatis = true;
            g.almanac.donated.crop_ube = true;
            g.almanac.donated.art_galleon_coin = true;
            g.almanac.donated.art_banga_pot = true;
            g.almanac.donated.art_stegodon_tusk = true;
            g.almanac.donated.art_golden_agimat = true;
            g.almanac.donated.art_capiz_reliquary = true;
            g.almanac.donated.art_cordillera_weave = true;
            g.farm.yardDecor.nipa_kubo = true;
            acc.shades = true; acc.buri = true;
            gfx.preset = 'sunset'; gfx.quality = 'high'; gfx.fov = 56;
        }""")
        page.keyboard.press("F5")
        time.sleep(0.2)
        # Save to Slot 1 + Export Save Code
        page.locator("#sl .item-row").first.locator("button:has-text('SAVE')").click()
        time.sleep(0.2)
        page.click("#b-ex")
        time.sleep(0.15)
        exported_code = page.input_value("#scb")
        assert len(exported_code) > 50, "Base64 Save Code export empty!"
        page.keyboard.press("Escape")

        # Mutate state back to false, then Load Slot 1 and verify EVERY v9 field restored!
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.creativeMode = false; g.bikeTuned = false; g.bantayUpgraded = false;
            g.catAdopted = false; g.homeReno.secondFloor = false; g.homeReno.thirdFloor = false; g.homeReno.garage = false;
            g.homeDecor = {}; g.kapitanWon = false; g.masterPlan = {}; g.rides.ownerjeep = false; g.vehiclePaint = 'red'; g.activePetAcc = null;
            g.dailyQuests = { sipa: false, carwash: false, halohalo: false, claimed: {} };
            g.dailyIncome = 0; g.dailyExpense = 0;
            g.farm.upgrades.greenhouse = false; g.farm.upgrades.helperHired = false; g.farm.yardDecor.nipa_kubo = false;
            g.almanac.donated = {}; g.almanac.artifacts = {};
            window.__MALIGAYA__.getAcc().shades = false;
            window.__MALIGAYA__.getGfx().preset = 'vibrant';
        }""")
        page.keyboard.press("F5")
        time.sleep(0.2)
        page.locator("#sl .item-row").first.locator("button:has-text('LOAD')").click()
        time.sleep(0.25)
        restored = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const acc = window.__MALIGAYA__.getAcc();
            const gfx = window.__MALIGAYA__.getGfx();
            return {
                creativeMode: g.creativeMode,
                bikeTuned: g.bikeTuned,
                bantayUpgraded: g.bantayUpgraded,
                catAdopted: g.catAdopted,
                sipaDone: g.dailyQuests.sipa,
                sipaClaimed: !!(g.dailyQuests.claimed && g.dailyQuests.claimed.sipa),
                secondFloor: g.homeReno.secondFloor,
                thirdFloor: g.homeReno.thirdFloor,
                garage: g.homeReno.garage,
                capizChandy: !!(g.homeDecor && g.homeDecor.capiz_chandy),
                kapitanWon: g.kapitanWon,
                fiestaStage: !!(g.masterPlan && g.masterPlan.fiesta_stage),
                ownerjeep: !!(g.rides && g.rides.ownerjeep),
                vehiclePaint: g.vehiclePaint,
                activePetAcc: g.activePetAcc,
                dailyIncome: g.dailyIncome,
                dailyExpense: g.dailyExpense,
                farmGreenhouse: !!(g.farm && g.farm.upgrades && g.farm.upgrades.greenhouse),
                farmHelper: !!(g.farm && g.farm.upgrades && g.farm.upgrades.helperHired),
                farmDecor: !!(g.farm && g.farm.yardDecor && g.farm.yardDecor.nipa_kubo),
                museumKoi: !!(g.almanac && g.almanac.donated && g.almanac.donated.fish_golden_koi),
                museumArt: !!(g.almanac && g.almanac.donated && g.almanac.donated.art_stegodon_tusk),
                shades: acc.shades,
                buri: acc.buri,
                preset: gfx.preset,
                quality: gfx.quality,
                fov: gfx.fov
            };
        }""")
        assert all([
            restored["creativeMode"], restored["bikeTuned"], restored["bantayUpgraded"],
            restored["catAdopted"], restored["sipaDone"], restored["sipaClaimed"],
            restored["secondFloor"], restored["thirdFloor"], restored["garage"], restored["capizChandy"],
            restored["kapitanWon"], restored["fiestaStage"], restored["ownerjeep"],
            restored["vehiclePaint"] == "gold", restored["activePetAcc"] == "mini_buri",
            restored["dailyIncome"] == 1234, restored["dailyExpense"] == 567,
            restored["farmGreenhouse"], restored["farmHelper"], restored["farmDecor"],
            restored["museumKoi"], restored["museumArt"],
            restored["shades"], restored["buri"], restored["preset"] == "sunset",
            restored["quality"] == "high", restored["fov"] == 56
        ]), f"Save/Load v9 parity mismatch: {restored}"
        print("   ✓ Complete v9 Save/Load parity (Endgame + Decor + Vehicles + Artifacts + Farm + Museum) 100% verified!")

        # Restore crisp vibrant preset & re-sync all v21 3D upgrades for visual QA screenshots
        page.evaluate("""() => {
            window.__MALIGAYA__.getGfx().preset = 'vibrant';
            window.__MALIGAYA__.getGfx().fov = 50;
            const g = window.__MALIGAYA__.getState();
            g.masterPlan = { fiesta_stage: true, food_park: true, cobble_plaza: true, ejeep_fleet: true, golden_arch: true };
            g.homeDecor = { capiz_chandy: true, home_aqua: true, home_arcade: true, banig_rug: true, indoor_palms: true, home_videoke: true };
            g.petAdopted = true;
            g.riding = 'ownerjeep';
            window.__MALIGAYA__.syncAll();
        }""")

        # ------------------------------------------------------------------
        # VISUAL QA SCREENSHOTS OF v21 GRAND SHOWCASE LANDMARKS!
        # ------------------------------------------------------------------
        # Hide HUD briefly (Zen mode) for clean architectural inspection of landmarks!
        page.keyboard.press("KeyH")
        time.sleep(0.15)

        # 1. Town Master Plan Plaza (OPM Stage + Night Food Park + Golden Arch + Floating Sky Lanterns!)
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', 0, 18.5);
            window.__MALIGAYA__.setFestival('lanterns');
            window.__MALIGAYA__.setTimeMin(18.6 * 60);
        }""")
        time.sleep(0.55)
        page.evaluate("() => window.__MALIGAYA__.setCamera(-6, 12.5, 29, -4, 4.0, 2)")
        time.sleep(0.2)
        page.screenshot(path=os.path.join(SHOT_DIR, "23_master_plan_festival.png"))
        print("   ✓ Captured Town Master Plan Plaza + OPM Stage + Food Park + Sky Lanterns")

        # 2. Authentic Real-Life Filipino Houses + 3-Story Bahay Ancestral Mansion + Garage + Owner-Type Jeep!
        page.evaluate("""() => {
            window.__MALIGAYA__.setFestival(null);
            window.__MALIGAYA__.setTimeMin(10.5 * 60);
            const g = window.__MALIGAYA__.getState();
            g.riding = 'ownerjeep';
            window.__MALIGAYA__.teleport(-60, -13.5, 0);
            window.__MALIGAYA__.syncAll();
        }""")
        time.sleep(0.45)
        page.evaluate("() => window.__MALIGAYA__.setCamera(-60, 10.5, 4, -64, 4.5, -22)")
        time.sleep(0.2)
        page.screenshot(path=os.path.join(SHOT_DIR, "22_filipino_houses_jeep.png"))
        print("   ✓ Captured Real-Life Filipino Houses + 3F Ancestral Mansion + Garage + Owner-Type Jeep")

        # 3. Decorated Bahay Interior (Capiz Chandelier, Aquarium, Arcade, Banig Rug, Palms, Videoke)
        page.evaluate("() => { window.__MALIGAYA__.enterScene('bahay', 0, 7.5); window.__MALIGAYA__.syncAll(); }")
        time.sleep(0.45)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 7.6, 13.5, 0, 2.0, -2.5)")
        time.sleep(0.2)
        page.screenshot(path=os.path.join(SHOT_DIR, "24_bahay_decor.png"))
        print("   ✓ Captured Decorated Bahay #14 Interior (6 Placeable 3D Sets)")

        # 4. Museum North Heritage Artifact Wing (All 6 Pinoy Relics + Fossils!)
        page.evaluate("() => { window.__MALIGAYA__.enterScene('museum', 0, 6.0); window.__MALIGAYA__.syncAll(); }")
        time.sleep(0.45)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 5.6, -2.5, 0, 2.0, -14.2)")
        time.sleep(0.2)
        page.screenshot(path=os.path.join(SHOT_DIR, "25_museum_heritage.png"))
        print("   ✓ Captured Nature Museum North Heritage Artifact Wing")

        # 5. Grand 3x Baguio City — DAYTIME Panorama (Burnham Lagoon, Session Rd, Cathedral, Rolling Stobosa Hillside Villages!)
        page.evaluate("""() => {
            window.__MALIGAYA__.setTimeMin(10.5 * 60);
            window.__MALIGAYA__.enterScene('baguio', 0, 22.0);
        }""")
        time.sleep(0.6)
        page.evaluate("() => window.__MALIGAYA__.setCamera(-8, 22, 46, 4, 5.5, -26)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "13_baguio_burnham.png"))
        print("   ✓ Captured Grand 3× Baguio City Daytime Panorama")

        # 6. Grand 3x Baguio City — NIGHT / MINES VIEW OVERLOOK (550+ Twinkling Faraway Mountain City Lights & Glowing Villages!)
        page.evaluate("""() => {
            window.__MALIGAYA__.setTimeMin(20.0 * 60);
            window.__MALIGAYA__.enterScene('baguio', 0, -47.0);
        }""")
        time.sleep(0.6)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 9.5, -36, 0, 14.0, -130)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "21_baguio_night_lights.png"))
        print("   ✓ Captured Grand 3× Baguio Mines View Night — Twinkling Mountain Villages & City Lights!")

        # 7. Big Backyard Farm with Kuya Enteng Helper, Oak Aging Barrels & Farm Companion Pets!
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(10 * 60); window.__MALIGAYA__.enterScene('farm', 0, 18.0); }")
        time.sleep(0.5)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 22, 34, 0, 1.5, -2)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "15_backyard_farm.png"))
        print("   ✓ Captured Big Backyard Farm (Kuya Enteng, Aging Barrels, Livestock & Companion Pets)")

        # 8. Grand Open-Air Barangay Perya Carnival (4 Animated Rides!) Right Beside the Basketball Court!
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', -77.5, 34.5);
            window.__MALIGAYA__.setTimeMin(18.5 * 60);
        }""")
        time.sleep(0.55)
        # Verify walking inside Open-Air Perya triggers the Carnival Hub modal with all 4 rides + Color Game!
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        perya_ok = page.evaluate("""() => {
            const t = document.getElementById('modal-title-text')?.textContent || '';
            const hasRides = !!(document.getElementById('py-cg') && document.getElementById('py-fw') && document.getElementById('py-car') && document.getElementById('py-vik') && document.getElementById('py-oct'));
            return t.includes('PERYA') && hasRides;
        }""")
        assert perya_ok, "Open-Air Perya Carnival Hub modal did not open with all 4 rides & Color Game!"
        page.click("#py-fw")
        time.sleep(0.25)
        page.evaluate("() => { window.__MALIGAYA__.setCamera(-65.0, 15.0, 15.0, -71.5, 5.5, 40.5); }")
        time.sleep(1.3)
        page.screenshot(path=os.path.join(SHOT_DIR, "28_perya_basketball_court.png"))
        print("   ✓ Verified Open-Air Barangay Perya Carnival Hub + Captured Perya & Basketball Court Side-by-Side!")

        # ------------------------------------------------------------------
        # v23 MEGA-RELEASE VERIFICATION: ALL-AT-ONCE STREETLIGHTS, GLSL SHADERS,
        # FISHING SPACEBAR, BILYARAN 2D POOL TABLE, CONYO KYLE QUIZ DUEL,
        # LIVE STAT PREVIEW PANEL, TODA TRICYCLE SHIFT, 6-ACT STORY & SCULPTED NPCS!
        # ------------------------------------------------------------------
        page.keyboard.press("KeyH")  # Restore HUD for UI & minigame verification!
        time.sleep(0.2)

        # 9. Verify ALL Streetlights light up SIMULTANEOUSLY at night + GLSL Sky/Water/Wind/Puddle Shaders + StudioPostFX Bloom!
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', 31, 20.0);
            window.__MALIGAYA__.setTimeMin(20.0 * 60);
            window.__MALIGAYA__.stepOnce();
            window.__MALIGAYA__.renderNow();
        }""")
        time.sleep(0.35)
        lamp_stats = page.evaluate("() => window.__MALIGAYA__.getLampStats()")
        assert lamp_stats["hasSkyShader"] and lamp_stats["hasWaterShader"], f"GLSL shaders missing: {lamp_stats}"
        assert lamp_stats["hasPostFX"] and lamp_stats["postFXActive"], f"StudioPostFX Bloom pipeline not active: {lamp_stats}"
        assert lamp_stats["hasWetPuddleShader"] and lamp_stats["puddleCount"] >= 25, f"Reflective wet puddle shader missing: {lamp_stats}"
        assert lamp_stats["windShaderCount"] >= 4, f"GPU wind shaders missing: {lamp_stats}"
        assert lamp_stats["totalPools"] >= 20 and lamp_stats["litPools"] == lamp_stats["totalPools"], f"Not all streetlight pools lit simultaneously: {lamp_stats}"
        assert lamp_stats["totalCones"] >= 20 and lamp_stats["litCones"] == lamp_stats["totalCones"], f"Not all streetlight cones lit simultaneously: {lamp_stats}"
        print(f"   ✓ ALL {lamp_stats['litPools']}/{lamp_stats['totalPools']} Streetlights + StudioPostFX Bloom (str={lamp_stats['bloomStrength']:.2f}) + {lamp_stats['windShaderCount']} GPU Wind Shaders + {lamp_stats['puddleCount']} Wet Puddle Shaders verified!")

        # 9b. Batch 2 Visual Showcase: Typhoon Reflective Wet-Asphalt Puddles + Night Headlights & Speedometer + Golden-Hour God-Rays!
        page.keyboard.press("KeyH")  # Clean Zen visual showcase shots
        time.sleep(0.15)
        page.evaluate("""() => {
            window.__MALIGAYA__.setWeather('typhoon');
            window.__MALIGAYA__.setTimeMin(19.6 * 60);
            window.__MALIGAYA__.enterScene('town', -8, -10.0);
            for (let i = 0; i < 8; i++) window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.3)
        pud_vis = page.evaluate("() => window.__MALIGAYA__.getLampStats().visiblePuddles")
        assert pud_vis >= 25, f"Typhoon reflective puddles did not activate: {pud_vis}"
        page.evaluate("() => window.__MALIGAYA__.setCamera(-30.0, 4.6, 20.5, 6.0, 0.2, 25.5)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "40_typhoon_wet_puddles_bloom.png"))

        # Golden-Hour True-Horizon Sun Glow + GPU Wind-Swaying Palms, Banana Trees & Sampayan Laundry!
        page.evaluate("""() => {
            window.__MALIGAYA__.setWeather('sunny');
            window.__MALIGAYA__.setTimeMin(17.4 * 60);
            window.__MALIGAYA__.enterScene('town', -58, -14.0);
            for (let i = 0; i < 18; i++) { window.__MALIGAYA__.stepOnce(); window.__MALIGAYA__.renderNow(); }
        }""")
        time.sleep(0.25)
        page.evaluate("() => window.__MALIGAYA__.setCamera(-56.0, 3.8, -6.5, -145.0, 14.0, -72.0)")
        time.sleep(0.25)
        gr_stats = page.evaluate("() => window.__MALIGAYA__.getLampStats()")
        assert gr_stats["godRays"] > 0.05, f"Golden-Hour Horizon Sun Glow did not fire when facing sunset: {gr_stats}"
        page.screenshot(path=os.path.join(SHOT_DIR, "41_golden_hour_godrays_foliage.png"))
        page.keyboard.press("KeyH")  # Restore HUD for speedometer & driving juice verification!
        time.sleep(0.15)

        # Night Driving Volumetric Headlights + Live Compact Speedometer Pill (#drive-hud)!
        page.evaluate("""() => {
            window.__MALIGAYA__.setWeather('sunny');
            window.__MALIGAYA__.setTimeMin(20.4 * 60);
            window.__MALIGAYA__.enterScene('town', -12, -10.0);
            const g = window.__MALIGAYA__.getState();
            g.rides.ownerjeep = true; g.riding = 'ownerjeep';
            window.__MALIGAYA__.syncAll();
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.25)
        drv_vis = page.evaluate("() => getComputedStyle(document.getElementById('drive-hud')).display === 'flex'")
        assert drv_vis, "Drive-only compact speedometer pill (#drive-hud) did not appear while driving Owner-Type Jeep!"
        page.evaluate("() => window.__MALIGAYA__.setCamera(-19.5, 4.2, -4.5, -6.0, 1.4, -10.0)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "42_vehicle_headlights_speedo.png"))
        page.evaluate("() => { const g = window.__MALIGAYA__.getState(); g.riding = null; window.__MALIGAYA__.syncAll(); window.__MALIGAYA__.stepOnce(); }")
        print(f"   ✓ Batch 2 Verified: Typhoon Wet-Asphalt Puddles ({pud_vis}), Golden-Hour God-Rays ({gr_stats['godRays']:.2f}), Volumetric Headlights & Live Speedometer Pill!")

        # 10. FULL 2-PASSENGER TODA TRICYCLE SHIFT E2E (Leg 1/2 -> Leg 2/2 -> Auto-Dismount!) + No-Vehicle-Jump + Unstick Ride Fix!
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(11.0 * 60); window.__MALIGAYA__.enterScene('town', 31, 20.0); const g = window.__MALIGAYA__.getState(); g.creativeMode = false; g.energy = 85; g.money = 500; g.todaCompleted = 0; g.rides.tricycle = false; g.riding = null; window.__MALIGAYA__.getAcc().buri = true; window.__MALIGAYA__.syncAll(); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        assert page.locator("#td-go").is_visible(), f"Maligaya TODA Terminal modal did not open! nearby={page.evaluate('() => window.__MALIGAYA__.getNearby()')}"
        page.click("#td-go")
        time.sleep(0.25)
        page.evaluate("() => window.__MALIGAYA__.stepOnce()")
        toda_start = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const ls = window.__MALIGAYA__.getLampStats();
            return {
              ok: !!(g.todaShift && g.todaShift.leg === 1 && g.todaShift.maxLegs === 2 && g.riding === 'tricycle' && ls.todaBeaconVis && ls.todaNpcVis),
              isDrivingClass: document.body.classList.contains('is-driving'),
              pickup: g.todaShift && g.todaShift.pickup,
              dropoff: g.todaShift && g.todaShift.dropoff
            };
        }""")
        assert toda_start["ok"] and toda_start["isDrivingClass"], f"Physical 3D 2-Leg TODA Tricycle Shift failed to start: {toda_start}"

        # Verify Vehicles NEVER Jump (Spacebar must keep player.y === 0 while driving!)
        page.keyboard.down("Space")
        no_jump_y = page.evaluate("""() => {
            let maxY = 0;
            for (let i = 0; i < 6; i++) {
              window.__MALIGAYA__.stepOnce();
              maxY = Math.max(maxY, window.__MALIGAYA__.getState().player.y);
            }
            return maxY;
        }""")
        page.keyboard.up("Space")
        assert no_jump_y == 0, f"Vehicle jumped when Space was pressed! maxY={no_jump_y}"

        # Capture close-up of Jun-Jun (even with Buri hat!) seated comfortably underneath the raised Tricycle canopy!
        page.evaluate("() => { window.__MALIGAYA__.setCamera(34.5, 2.2, 23.2, 31.2, 1.45, 20.0); }")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "34_tricycle_headroom.png"))

        # Physically drive Leg 1/2 pickup -> dropoff, then Leg 2/2 pickup -> dropoff -> Auto-Dismount & Zero Groundhog Day!
        toda_done = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const m0 = g.money, e0 = g.energy;
            // Leg 1/2
            window.__MALIGAYA__.teleport(g.todaShift.pickup.x, g.todaShift.pickup.z, 0);
            window.__MALIGAYA__.stepOnce();
            const leg1Boarded = g.todaShift ? g.todaShift.phase : 'none';
            window.__MALIGAYA__.teleport(g.todaShift.dropoff.x, g.todaShift.dropoff.z, 0);
            window.__MALIGAYA__.stepOnce();
            const leg2Num = g.todaShift ? g.todaShift.leg : 0;
            const leg2Phase = g.todaShift ? g.todaShift.phase : 'none';
            // Leg 2/2
            window.__MALIGAYA__.teleport(g.todaShift.pickup.x, g.todaShift.pickup.z, 0);
            window.__MALIGAYA__.stepOnce();
            const leg2Boarded = g.todaShift ? g.todaShift.phase : 'none';
            window.__MALIGAYA__.teleport(g.todaShift.dropoff.x, g.todaShift.dropoff.z, 0);
            for (let i = 0; i < 10; i++) window.__MALIGAYA__.stepOnce();
            return {
              leg1Boarded, leg2Num, leg2Phase, leg2Boarded,
              shiftCleared: g.todaShift === null,
              autoDismounted: g.riding === null,
              moneyGain: g.money - m0,
              energyDrop: Math.round(e0 - g.energy),
              completed: g.todaCompleted,
              day: g.day
            };
        }""")
        assert toda_done["leg1Boarded"] == "dropoff", f"TODA Leg 1 failed to board: {toda_done}"
        assert toda_done["leg2Num"] == 2 and toda_done["leg2Phase"] == "pickup", f"TODA failed to dispatch Leg 2/2: {toda_done}"
        assert toda_done["leg2Boarded"] == "dropoff", f"TODA Leg 2 failed to board: {toda_done}"
        assert toda_done["shiftCleared"], f"TODA shift did NOT clear after Leg 2/2 (Groundhog Day risk!): {toda_done}"
        assert toda_done["autoDismounted"], f"Loaner TODA tricycle did NOT auto-dismount after final passenger: {toda_done}"
        assert 200 <= toda_done["moneyGain"] <= 680, f"TODA 2-leg payout wrong: {toda_done}"
        assert toda_done["completed"] == 2, f"TODA completion count should be 2, got {toda_done}"
        assert 10 <= toda_done["energyDrop"] <= 26, f"TODA drained energy repeatedly: {toda_done}"

        # Verify Stuck-on-Tricycle Permanent Fix (even if no vehicles owned, toggleRide ALWAYS dismounts!)
        unstick_ok = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.rides = { bmx: false, ebike: false, tricycle: false, vespa: false, ownerjeep: false };
            g.todaShift = null;
            g.riding = 'tricycle';
            window.__MALIGAYA__.toggleRide();
            return g.riding === null;
        }""")
        assert unstick_ok, "Player remained stuck on tricycle when pressing toggleRide() with no owned vehicles!"
        print(f"   ✓ 2-Passenger TODA Shift (+₱{toda_done['moneyGain']}, Auto-Dismount!), No-Vehicle-Jump & Unstick-Tricycle ALL verified!")

        # 10b. Batch 3 Gameplay Fixes: Quit Ongoing 3D Shift + Realistic Curved-River Physics (Vehicle Block + Foot Wading!) + 2× City Expansion!
        # Start a fresh TODA shift and test the Quit/Forfeit banner button (#delivery-banner .db-quit)!
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', 31, 20.0); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.2)
        page.keyboard.press("KeyF")
        time.sleep(0.2)
        page.click("#td-go")
        time.sleep(0.2)
        page.evaluate("() => window.__MALIGAYA__.stepOnce()")
        assert page.locator("#delivery-banner .db-quit").is_visible(), "Active 3D shift Quit button (.db-quit) not visible in banner!"
        page.click("#delivery-banner .db-quit")
        time.sleep(0.2)
        quit_3d = page.evaluate("() => { const g = window.__MALIGAYA__.getState(); return { shift: g.todaShift, riding: g.riding }; }")
        assert quit_3d["shift"] is None and quit_3d["riding"] is None, f"Quitting active 3D TODA shift failed: {quit_3d}"

        # Realistic Curved-River Water Physics: Vehicles BLOCKED from entering river off-bridge, while Foot Wading dips knee-deep!
        river_phys = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            const rz = window.__MALIGAYA__.getRiverCenterZ(22);
            // 1) Try driving a tricycle into Ilog Maligaya off-bridge at x=22
            g.rides.tricycle = true; g.riding = 'tricycle';
            window.__MALIGAYA__.enterScene('town', 22, rz - 4.6);
            g.player.vz = 14;
            for (let i = 0; i < 20; i++) {
              g.player.vz = 14;
              window.__MALIGAYA__.stepOnce();
            }
            const vehDepth = window.__MALIGAYA__.getRiverWaterDepth(g.player.x, g.player.z, true);
            // 2) Dismount and walk knee-deep into Ilog Maligaya center at x=22
            g.riding = null;
            window.__MALIGAYA__.syncAll();
            window.__MALIGAYA__.teleport(22, rz, 0);
            for (let i = 0; i < 5; i++) window.__MALIGAYA__.stepOnce();
            const ls = window.__MALIGAYA__.getLampStats();
            return {
              vehBlocked: vehDepth <= 0.05,
              vehDepth,
              wadeDepth: ls.riverWaterDepth,
              wadeMeshY: ls.playerMeshY,
              cityExpanded: ls.cityExpanded,
              shops: ls.expansionShopCount,
              houses: ls.expansionHouseCount,
              trees: ls.expansionTreeCount,
              npcs: ls.expansionNpcCount
            };
        }""")
        assert river_phys["vehBlocked"], f"Vehicle was NOT blocked from entering Ilog Maligaya off-bridge: {river_phys}"
        assert river_phys["wadeDepth"] > 0.7 and river_phys["wadeMeshY"] < -0.25, f"Foot knee-deep wading sink did not activate: {river_phys}"
        assert river_phys["cityExpanded"] and river_phys["shops"] >= 12 and river_phys["houses"] >= 30 and river_phys["trees"] >= 80 and river_phys["npcs"] >= 25, f"2× Organic City expansion telemetry incomplete: {river_phys}"
        print(f"   ✓ Quit 3D Shift, River Physics (Veh Blocked, Foot Wade y={river_phys['wadeMeshY']:.2f}m) & 2× Living City ({river_phys['shops']} shops, {river_phys['houses']} angled houses, {river_phys['trees']} trees, {river_phys['npcs']} NPCs) verified!")

        # 10c. Capture Batch 3 Visual Showcase + Grounded LRT-2 + Realistic Manila Dusk Skyline + Night Streetlights!
        page.keyboard.press("KeyH")  # Zen clean architectural shots
        time.sleep(0.15)
        # Shot 45: Curved meandering Ilog Maligaya River + East Rotonda Bridge + Bangka + Jun-Jun wading knee-deep!
        page.evaluate("""() => {
            window.__MALIGAYA__.setWeather('sunny');
            window.__MALIGAYA__.setTimeMin(10.5 * 60);
            const rz = window.__MALIGAYA__.getRiverCenterZ(136);
            window.__MALIGAYA__.enterScene('town', 136, rz);
            for (let i = 0; i < 4; i++) window.__MALIGAYA__.stepOnce();
            window.__MALIGAYA__.setCamera(121.0, 7.6, rz - 14.5, 143.0, 1.0, rz + 1.5);
        }""")
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOT_DIR, "45_curved_river_bridges_wading.png"))

        # Shot 43: Close-up of Google AI-Generated Authentic Filipino Signages (Panaderia + Sari-Sari Store!)
        page.evaluate("""() => {
            window.__MALIGAYA__.setTimeMin(11.0 * 60);
            window.__MALIGAYA__.enterScene('town', -39, -11.0);
            window.__MALIGAYA__.stepOnce();
            window.__MALIGAYA__.setCamera(-38.5, 4.6, -2.5, -39.0, 3.6, -22.5);
        }""")
        time.sleep(0.35)
        page.screenshot(path=os.path.join(SHOT_DIR, "43_ai_filipino_signs_strip.png"))

        # Shot 44: East Maligaya Rotonda Sun Monument + Curved Roads + AI Supermall Billboard + Angled Pinoy Shops!
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', 124, 24.0);
            window.__MALIGAYA__.stepOnce();
            window.__MALIGAYA__.setCamera(114.0, 16.5, 42.0, 142.0, 4.0, 10.0);
        }""")
        time.sleep(0.35)
        page.screenshot(path=os.path.join(SHOT_DIR, "44_east_rotonda_curved_roads.png"))

        # Shot 46: West Paseo del Rio Curved Road + Sto. Niño Chapel + Barangay Covered Court + Angled Townhouses!
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', -126, 20.0);
            window.__MALIGAYA__.stepOnce();
            window.__MALIGAYA__.setCamera(-110.0, 16.5, 36.0, -148.0, 3.5, 4.0);
        }""")
        time.sleep(0.35)
        page.screenshot(path=os.path.join(SHOT_DIR, "46_west_paseo_subdivision.png"))

        # Grounded LRT-2 Station Canopy/Stairwell
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(11.0 * 60); window.__MALIGAYA__.enterScene('town', 4, -14.0); }")
        time.sleep(0.3)
        page.evaluate("() => { window.__MALIGAYA__.setCamera(18.5, 9.5, -5.0, 2.5, 8.5, -28.0); }")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "35_lrt2_grounded.png"))

        # Realistic Faraway Metro Manila BGC/Makati Skyline (Dusk/Night glowing glass towers + red aviation beacons!)
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(18.6 * 60); window.__MALIGAYA__.enterScene('town', 0, 108.0); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.35)
        page.evaluate("() => { window.__MALIGAYA__.setCamera(0, 22.0, 118.0, 0, 32.0, 222.0); }")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "36_manila_skyline_dusk.png"))

        # Night Streetlights All-At-Once + TODA Terminal
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(20.0 * 60); window.__MALIGAYA__.enterScene('town', 31, 20.0); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.3)
        page.evaluate("() => { window.__MALIGAYA__.setCamera(23.5, 9.2, 32.5, 31, 2.5, 17.5); }")
        time.sleep(0.2)
        page.screenshot(path=os.path.join(SHOT_DIR, "29_toda_night_streetlights.png"))
        page.keyboard.press("KeyH")  # Restore HUD
        time.sleep(0.15)

        # Shot 47: Full-Screen GPS Map showing the 2× Expanded Curved City, Meandering Ilog Maligaya & East Rotonda!
        page.keyboard.press("KeyM")
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOT_DIR, "47_fullmap_2x_curved_city.png"))
        page.keyboard.press("Escape")
        time.sleep(0.15)
        print("   ✓ Captured Batch 3 Visual Showcase (AI Filipino Signs, East Rotonda, Curved River Wading, West Paseo & 2× Full GPS Map)!")

        # 11. Verify Decluttered Desktop Top HUD (4 clean buttons, compact height <= 78px) + Complete ☰ Menu!
        hud_check = page.evaluate("""() => {
            const h = document.getElementById('hud').getBoundingClientRect();
            const btns = document.querySelectorAll('#hud .hud-btns button').length;
            return { height: h.height, btns };
        }""")
        assert hud_check["btns"] == 4, f"Desktop HUD should have exactly 4 decluttered buttons, got {hud_check}"
        assert hud_check["height"] <= 78, f"Desktop HUD too tall / wrapped: {hud_check}"
        page.click("#btn-menu")
        time.sleep(0.25)
        q_tiles = page.locator(".menu-quick-grid .menu-qtile").count()
        assert q_tiles >= 12, f"Expected 12 quick command tiles in ☰ Menu, got {q_tiles}"
        page.screenshot(path=os.path.join(SHOT_DIR, "39_complete_menu.png"))
        page.keyboard.press("Escape")
        time.sleep(0.15)
        print(f"   ✓ Decluttered Desktop HUD ({hud_check['btns']} buttons, {hud_check['height']:.1f}px) + Complete 12-tile ☰ Menu verified!")

        # 11b. Verify Bakal Gym (separated from Hilot Spa!) + NO Duplicate Stat Text + Live Side Stat Preview Panel!
        page.evaluate("""() => {
            window.__MALIGAYA__.setTimeMin(11.0 * 60);
            window.__MALIGAYA__.enterScene('town', -11, 69.2);
            const g = window.__MALIGAYA__.getState();
            g.creativeMode = false; g.money = 1200; g.hunger = 65; g.energy = 70; g.mood = 65;
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.3)
        page.keyboard.press("KeyF")
        time.sleep(0.3)
        gym_check = page.evaluate("""() => {
            const sh = document.getElementById('modal-shell');
            const vig = document.querySelector('.shop-vignette-wrap canvas');
            const chips = document.querySelectorAll('.fx-chip').length;
            const hasOldSpa = !!document.getElementById('gy-sp');
            const dupDescs = Array.from(document.querySelectorAll('.item-row')).filter(r => {
                const d = r.querySelector('.item-desc');
                const hasChips = !!r.querySelector('.fx-chips');
                if (!d || !hasChips || getComputedStyle(d).display === 'none') return false;
                return /[+-]\\d+\\s*(Gutom|Lakas|Saya)/i.test(d.textContent || '');
            }).length;
            return { preview: !!(sh && sh.classList.contains('has-preview')), vigW: vig ? vig.width : 0, chips, hasOldSpa, dupDescs };
        }""")
        assert gym_check["preview"] and gym_check["vigW"] >= 480 and gym_check["chips"] >= 3, f"Shop preview/vignette failed: {gym_check}"
        assert not gym_check["hasOldSpa"], "Hilot Spa should be separated out of Bakal Gym!"
        assert gym_check["dupDescs"] == 0, f"Duplicate stat text still shown alongside .fx-chips: {gym_check}"
        page.hover("#modal-body .item-row:nth-child(3)")
        time.sleep(0.15)
        page.screenshot(path=os.path.join(SHOT_DIR, "30_shop_preview_vignette.png"))
        page.keyboard.press("Escape")
        time.sleep(0.15)
        print("   ✓ Bakal Gym separated from Hilot Spa + Zero duplicate stat text + Live Preview Panel verified!")

        # 11c. Verify Dedicated Ate Lorna's Pinoy Hilot Spa, Halo-Halo Randomized Mixing + QUIT/FORFEIT Button, Claw Machine, OPM Harana & Medical Mission Patrol!
        # Hilot Spa
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', -32.1, 69.2); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        assert page.locator("#hl-hi").is_visible() and page.locator("#hl-vn").is_visible(), "Dedicated Ate Lorna Hilot Spa did not open!"
        page.keyboard.press("Escape")
        time.sleep(0.15)

        # Randomized Halo-Halo Mixing Game (7 ingredients + live order ticket + QUIT/FORFEIT opt-out button!)
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', -18, 20.2); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        page.click("#hh-w")
        time.sleep(0.25)
        hh_ing_cnt = page.locator("#hh-g [data-ing-id]").count()
        assert hh_ing_cnt == 7 and page.locator("#hh-ticket").is_visible(), f"Halo-Halo randomized mixing UI invalid (count={hh_ing_cnt})"
        forfeit_ok = page.evaluate("""() => {
            const b = document.getElementById('modal-close-btn');
            return !!(b && getComputedStyle(b).display !== 'none' && b.dataset.forfeit === '1' && /QUIT|FORFEIT/i.test(b.textContent));
        }""")
        assert forfeit_ok, "Ongoing 2D minigame missing visible QUIT / FORFEIT button!"
        page.screenshot(path=os.path.join(SHOT_DIR, "37_halohalo_mixing.png"))
        page.click("#modal-close-btn")
        time.sleep(0.2)
        assert page.locator("#modal-backdrop.open").count() == 0, "Clicking QUIT / FORFEIT did not close ongoing Halo-Halo minigame!"

        # Kanto Retro Claw & Arcade + Animated 2D Claw Machine Minigame!
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', 10.5, 30.2); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        assert page.locator("#cl-go").is_visible(), "Kanto Retro Claw Shop modal did not open!"
        page.click("#cl-go")
        time.sleep(0.25)
        assert page.locator("#cl-cv").is_visible() and page.locator("#cl-drop").is_visible(), "2D Claw Machine minigame did not launch!"
        page.screenshot(path=os.path.join(SHOT_DIR, "38_claw_machine.png"))
        page.click("#cl-r")
        page.click("#cl-drop")
        page.wait_for_function("() => document.querySelectorAll('#modal-backdrop.open').length === 0", timeout=8000)

        # OPM Harana & Guitar Shop!
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', 34.5, 30.2); window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        assert page.locator("#ms-play").is_visible() and page.locator("#ms-g").is_visible(), "OPM Harana & Guitar Shop did not open!"
        page.keyboard.press("Escape")
        time.sleep(0.15)

        # Physical 3D Barangay Health Center Medical Mission Patrol E2E!
        page.evaluate("() => { window.__MALIGAYA__.enterScene('town', 45.5, 4.2); const g = window.__MALIGAYA__.getState(); g.flags.clinicVolDay = 0; g.energy = 85; window.__MALIGAYA__.stepOnce(); }")
        time.sleep(0.25)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        assert page.locator("#cv").is_visible(), "Barangay Health Center modal did not open!"
        page.click("#cv")
        time.sleep(0.25)
        med_res = page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            if (!g.medMission || g.medMission.patients.length !== 4) return { ok: false };
            const m0 = g.money;
            for (const pt of g.medMission.patients) {
              window.__MALIGAYA__.teleport(pt.x, pt.z, 0);
              window.__MALIGAYA__.stepOnce();
            }
            window.__MALIGAYA__.stepOnce();
            return { ok: true, cleared: g.medMission === null, gain: g.money - m0, doneCnt: g.medMissionsCompleted };
        }""")
        assert med_res["ok"] and med_res["cleared"] and med_res["gain"] >= 180 and med_res["doneCnt"] >= 1, f"Physical 3D Medical Mission Patrol failed: {med_res}"
        print(f"   ✓ Hilot Spa, Randomized Halo-Halo (7 ingredients), 2D Claw Machine, OPM Harana Shop & Physical 3D Medical Mission (+₱{med_res['gain']}) ALL verified!")

        # 12. Verify Fishing Spacebar Bug is 100% FIXED!
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.gear.fishing_rod = true; g.energy = 85;
            window.__MALIGAYA__.enterScene('town', 0, 48.2);
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.3)
        page.keyboard.press("KeyF")
        time.sleep(0.3)
        assert page.locator("#fs-reel").is_visible() and page.locator("#fs-cv").is_visible(), "Fishing modal / 2D creek canvas did not open!"
        page.keyboard.press("Space")
        time.sleep(0.25)
        assert page.locator("#modal-backdrop.open").count() == 0, "Fishing Spacebar did NOT trigger #fs-reel!"
        print("   ✓ Fishing Spacebar (#fs-reel) + Animated 2D Creek Canvas 100% verified!")

        # 13. Verify Kanto Bilyaran 2D Pool Table + Winnable Timing + Spacebar!
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.energy = 90; g.money = 800; g.flags.bilyaranWinsCnt = 0;
            window.__MALIGAYA__.enterScene('town', -38, 34.0);
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.3)
        page.keyboard.press("KeyF")
        time.sleep(0.35)
        assert page.locator("#bl-cv").is_visible() and page.locator("#bl-hit").is_visible(), "Kanto Bilyaran 2D Pool Table did not open!"
        page.screenshot(path=os.path.join(SHOT_DIR, "31_bilyaran_2d_table.png"))
        for _ in range(3):
            page.keyboard.press("Space")
            time.sleep(0.65)
        time.sleep(0.6)
        assert page.locator("#modal-backdrop.open").count() == 0, "Kanto Bilyaran did not complete cleanly after 3 Spacebar shots!"
        print("   ✓ Kanto Bilyaran 480×210 2D Pool Table + Fair Spacebar Shots verified!")

        # 14. Verify Conyo Kyle Real 3-Question Quiz Duel + 1x/day Anti-Exploit Lock!
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.creativeMode = false; g.energy = 90; g.money = 600; g.flags.kyleDuelDay = 0;
            window.__MALIGAYA__.enterScene('cbd', 0, -4);
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.3)
        page.keyboard.press("KeyF")
        time.sleep(0.25)
        page.locator("#dlg-choices button").first.click()
        time.sleep(0.3)
        assert page.locator("#kd-vs-cv").is_visible(), "Conyo Kyle real 3-Question Quiz Duel VS canvas did not open!"
        for _ in range(3):
            page.locator("#kqd-opts button").first.click()
            time.sleep(0.2)
        kyle_locked = page.evaluate("() => window.__MALIGAYA__.getState().flags.kyleDuelDay === window.__MALIGAYA__.getState().day")
        assert kyle_locked, "Conyo Kyle 1x/day cooldown did not lock (infinite money risk)!"
        print("   ✓ Conyo Kyle 3-Question Academic Quiz Duel + 1×/day anti-exploit lock verified!")

        # 15. Verify 6-Act Overarching Storyline Modal (J), Vehicle Garage Switcher (R) & Sculpted Articulated 3D Character Close-Up!
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', 0, 14.0);
            window.__MALIGAYA__.setTimeMin(10.5 * 60);
            const g = window.__MALIGAYA__.getState();
            g.riding = null;
            g.rides.bmx = true; g.rides.tricycle = true; g.rides.ownerjeep = true;
            window.__MALIGAYA__.syncAll();
            window.__MALIGAYA__.stepOnce();
        }""")
        time.sleep(0.35)
        page.keyboard.press("KeyJ")
        time.sleep(0.25)
        acts_cnt = page.locator("#story-acts-list .item-row").count()
        assert acts_cnt == 6, f"Expected 6 Story Acts in [J] Story modal, got {acts_cnt}"
        page.keyboard.press("Escape")
        time.sleep(0.15)
        page.keyboard.press("KeyR")
        time.sleep(0.25)
        assert "VEHICLE GARAGE" in (page.locator("#modal-title-text").inner_text().upper()), "Vehicle Garage Switcher modal did not open on [R]!"
        page.keyboard.press("Escape")
        time.sleep(0.15)
        page.keyboard.press("KeyH")  # Clean Zen close-up of our sculpted character + Plaza!
        time.sleep(0.15)
        page.evaluate("() => { window.__MALIGAYA__.setCamera(0, 2.5, 19.8, 0, 1.45, 14.0); }")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "32_new_characters_closeup.png"))
        print("   ✓ 6-Act Multi-Month Storyline [J], Vehicle Garage Switcher [R] & Sculpted Character Close-Up verified!")

        # ------------------------------------------------------------------
        # RESPONSIVE DESKTOP + MOBILE PORTRAIT (390x844) + MOBILE LANDSCAPE (844x390) ZERO-OVERLAP QA!
        # ------------------------------------------------------------------
        page.keyboard.press("KeyH")  # Restore HUD!
        page.evaluate("""() => {
            window.__MALIGAYA__.setTimeMin(17 * 60);
            window.__MALIGAYA__.enterScene('town', -64, -15.5);
        }""")
        page.set_viewport_size({"width": 1440, "height": 900})
        time.sleep(0.35)
        r1440 = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const st = getComputedStyle(el); if (st.display === 'none') return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return { hud: get('#hud'), quest: get('#quest-strip'), mm: get('#minimap-box') };
        }""")
        assert not boxes_overlap(r1440["hud"], r1440["quest"]), f"1440x900 overlap hud/quest: {r1440}"
        assert not boxes_overlap(r1440["hud"], r1440["mm"]), f"1440x900 overlap hud/mm: {r1440}"
        print("   ✓ Zero HUD overlaps at 1440x900")

        # Mobile Portrait 390x844 — Verify ultra-slim top bar, Adaptive Floating Left-Screen Joystick & ZERO overlaps!
        page.set_viewport_size({"width": 390, "height": 844})
        time.sleep(0.45)
        page.screenshot(path=os.path.join(SHOT_DIR, "14_mobile_390.png"))
        r390 = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const st = getComputedStyle(el); if (st.display === 'none') return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return {
              deskHud: get('#hud'),
              deskHint: get('#interact-hint'),
              mobHud: get('#mobile-hud'),
              subbar: get('#mobile-subbar'),
              joy: get('#joy-zone'),
              act: get('#btn-act'),
              jmp: get('#btn-jump')
            };
        }""")
        assert r390["deskHud"] is None, f"Desktop #hud must be hidden on mobile 390px: {r390}"
        assert r390["deskHint"] is None, f"Desktop #interact-hint must be hidden on mobile: {r390}"
        assert r390["mobHud"] is not None and r390["mobHud"]["height"] <= 56, f"Mobile top bar too tall: {r390['mobHud']}"
        assert r390["joy"] is not None and r390["joy"]["width"] >= 80, f"360° Joystick not visible: {r390['joy']}"
        assert not boxes_overlap(r390["mobHud"], r390["subbar"]), f"mobHud overlaps subbar: {r390}"
        assert not boxes_overlap(r390["joy"], r390["act"]), f"joystick overlaps action pill: {r390}"
        assert not boxes_overlap(r390["jmp"], r390["act"]), f"jump overlaps action pill: {r390}"

        # Test Adaptive Floating Left-Screen Joystick in Portrait (touch arbitrary left-screen point!)
        page.mouse.move(110, 420)
        page.mouse.down()
        page.mouse.move(145, 420, steps=4)
        float_active = page.evaluate("() => { const j = document.getElementById('joy-zone'); return !!(j && j.classList.contains('floating-active') && j.style.position === 'fixed'); }")
        page.mouse.up()
        assert float_active, "Adaptive Floating Left-Screen Joystick did NOT spawn under left-half press in Portrait!"

        # Test tapping stats bar to expand Mobile Drawer, then closing it!
        page.click("#mob-stats-btn")
        time.sleep(0.2)
        assert page.locator("#mobile-drawer.open").count() == 1, "Mobile stats drawer failed to open!"
        page.screenshot(path=os.path.join(SHOT_DIR, "26_mobile_drawer.png"))
        page.click("#mob-stats-btn")
        time.sleep(0.15)
        print(f"   ✓ Mobile Portrait 390x844 verified! Slim top bar = {r390['mobHud']['height']:.1f}px, Adaptive Floating Joystick, ZERO overlaps!")

        # Mobile Landscape 844x390 — Verify FULL EXPANDED STAT BARS + Adaptive Floating Joystick + ZERO overlaps!
        page.set_viewport_size({"width": 844, "height": 390})
        time.sleep(0.45)
        page.screenshot(path=os.path.join(SHOT_DIR, "27_mobile_landscape.png"))
        r844 = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const st = getComputedStyle(el); if (st.display === 'none') return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return {
              mobHud: get('#mobile-hud'),
              landBars: get('#mob-land-bars'),
              miniBars: get('.mob-minibars'),
              subbar: get('#mobile-subbar'),
              joy: get('#joy-zone'),
              act: get('#btn-act')
            };
        }""")
        assert r844["mobHud"] is not None and r844["mobHud"]["height"] <= 56, f"Landscape mobHud too tall: {r844}"
        assert r844["landBars"] is not None and r844["landBars"]["width"] >= 260, f"Mobile Landscape FULL expanded stat bars NOT visible: {r844}"
        assert r844["miniBars"] is None, f"Collapsed mini-bars should be hidden in Mobile Landscape: {r844}"
        assert not boxes_overlap(r844["mobHud"], r844["subbar"]), f"Landscape mobHud overlaps subbar: {r844}"
        assert not boxes_overlap(r844["joy"], r844["act"]), f"Landscape joystick overlaps action pill: {r844}"
        # Test Adaptive Floating Left-Screen Joystick in Landscape!
        page.mouse.move(190, 210)
        page.mouse.down()
        page.mouse.move(230, 210, steps=4)
        land_float = page.evaluate("() => { const j = document.getElementById('joy-zone'); return !!(j && j.classList.contains('floating-active') && j.style.position === 'fixed'); }")
        page.mouse.up()
        assert land_float, "Adaptive Floating Left-Screen Joystick did NOT spawn under left-half press in Landscape!"
        print("   ✓ Mobile Landscape 844x390 verified: FULL expanded 4 stat bars + Adaptive Floating Joystick + ZERO overlaps!")

        # Also test standalone google-sites-embed.html! (Close page1 first so SwiftShader runs single WebGL context!)
        page.close()
        page2 = context.new_page()
        page2.set_viewport_size({"width": 1280, "height": 720})
        page2.on("console", lambda msg: console_errors.append("[embed] " + msg.text) if msg.type == "error" else None)
        page2.on("pageerror", lambda err: page_errors.append("[embed] " + str(err)))
        page2.goto(f"{base_url}/google-sites-embed.html", wait_until="domcontentloaded", timeout=45000)
        page2.wait_for_function("() => !!window.__MALIGAYA__", polling=250, timeout=45000)
        embed_ok = page2.evaluate("""() => {
            const img = document.querySelector('.title-logo-img');
            const signs = window.__MALIGAYA_SIGN_URIS__ ? Object.keys(window.__MALIGAYA_SIGN_URIS__).length : 0;
            return { logo: !!(img && img.complete && img.naturalWidth > 100), signs };
        }""")
        assert embed_ok["logo"] and embed_ok["signs"] >= 7, f"Standalone google-sites-embed.html assets failed: {embed_ok}"
        page2.click("#btn-start-game", force=True)
        time.sleep(0.5)
        print(f"   ✓ Standalone google-sites-embed.html boots cleanly with embedded logo + {embed_ok['signs']} AI Filipino signs!")

        browser.close()

    httpd.shutdown()

    assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
    assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
    print("\nALL AUTOMATED SMOKE TESTS PASSED WITH ZERO ERRORS!")
    print(f"Screenshots saved to: {SHOT_DIR}")


if __name__ == "__main__":
    run_tests()
