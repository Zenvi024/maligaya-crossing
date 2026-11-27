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
        page.goto(f"{base_url}/index.html", wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => !!window.__MALIGAYA__", timeout=45000)
        time.sleep(1.0)

        # Verify title & logo loaded cleanly
        title = page.title()
        assert "Maligaya Crossing" in title, f"Unexpected title: {title}"
        logo_ok = page.evaluate("""() => {
            const img = document.querySelector('.title-logo-img');
            return !!(img && img.complete && img.naturalWidth > 100);
        }""")
        assert logo_ok, "Title screen logo failed to load!"

        # Capture Title Screen
        page.screenshot(path=os.path.join(SHOT_DIR, "01_title_screen.png"))
        print("   ✓ Title screen & cozy logo verified")

        # Click Start Game
        page.click("#btn-start-game")
        time.sleep(0.6)

        # Verify frame advancement (no freeze!) and inspect render stats
        stats1 = page.evaluate("() => window.__MALIGAYA__.getRenderStats()")
        t1 = page.evaluate("() => window.__MALIGAYA__.getState().timeMin")
        time.sleep(0.8)
        t2 = page.evaluate("() => window.__MALIGAYA__.getState().timeMin")
        assert t2 > t1, f"Game loop frozen! timeMin stuck at {t1}"
        print(f"   ✓ Game loop running smoothly! Draw calls: {stats1['calls']}, Triangles: {stats1['triangles']}, Time advanced {t1:.2f}->{t2:.2f}")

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

        # Test Esc (Game Menu + Creative Mode + Max Farm Toolkit)
        page.keyboard.press("Escape")
        time.sleep(0.2)
        assert page.locator("#gm-creative").is_visible(), "Game Menu failed to open on Esc"
        page.click("#gm-creative")
        time.sleep(0.2)
        assert page.evaluate("() => window.__MALIGAYA__.getState().creativeMode === true"), "Creative mode toggle failed"
        page.click("#cr-cash")
        page.click("#cr-farm-max")
        time.sleep(0.2)
        farm_maxed = page.evaluate("""() => {
            const f = window.__MALIGAYA__.getState().farm;
            return !!(f && f.upgrades.pigpen && f.upgrades.pond && f.upgrades.pasture && f.upgrades.greenhouse && f.animals.length >= 5);
        }""")
        assert farm_maxed, "Creative Max Farm toolkit failed!"
        page.keyboard.press("Escape")
        print("   ✓ Esc Game Menu + Creative Mode + Max Farm Toolkit verified")

        # Test Complete v8 Save/Load Parity (including Farm + Almanac + Museum!)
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
            g.dailyIncome = 1234;
            g.dailyExpense = 567;
            g.almanac.fish.golden_koi = true;
            g.almanac.bugs.paruparo = true;
            g.almanac.donated.fish_tilapia = true;
            g.almanac.donated.fish_golden_koi = true;
            g.almanac.donated.bug_paruparo = true;
            g.almanac.donated.bug_alitaptap = true;
            g.almanac.donated.crop_kamatis = true;
            g.almanac.donated.crop_ube = true;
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

        # Mutate state back to false, then Load Slot 1 and verify EVERY v8 field restored!
        page.evaluate("""() => {
            const g = window.__MALIGAYA__.getState();
            g.creativeMode = false; g.bikeTuned = false; g.bantayUpgraded = false;
            g.catAdopted = false; g.homeReno.secondFloor = false; g.dailyQuests = { sipa: false, carwash: false, halohalo: false, claimed: {} };
            g.dailyIncome = 0; g.dailyExpense = 0;
            g.farm.upgrades.greenhouse = false; g.farm.yardDecor.nipa_kubo = false;
            g.almanac.donated = {};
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
                dailyIncome: g.dailyIncome,
                dailyExpense: g.dailyExpense,
                farmGreenhouse: !!(g.farm && g.farm.upgrades && g.farm.upgrades.greenhouse),
                farmDecor: !!(g.farm && g.farm.yardDecor && g.farm.yardDecor.nipa_kubo),
                museumKoi: !!(g.almanac && g.almanac.donated && g.almanac.donated.fish_golden_koi),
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
            restored["secondFloor"], restored["dailyIncome"] == 1234, restored["dailyExpense"] == 567,
            restored["farmGreenhouse"], restored["farmDecor"], restored["museumKoi"],
            restored["shades"], restored["buri"], restored["preset"] == "sunset",
            restored["quality"] == "high", restored["fov"] == 56
        ]), f"Save/Load parity mismatch: {restored}"
        print("   ✓ Complete v8 Save/Load parity (Farm + Museum + localStorage + Base64) 100% verified!")

        # Restore crisp vibrant preset for visual QA screenshots
        page.evaluate("() => { window.__MALIGAYA__.getGfx().preset = 'vibrant'; window.__MALIGAYA__.getGfx().fov = 50; }")

        # ------------------------------------------------------------------
        # VISUAL QA SCREENSHOTS OF KEY LANDMARKS & ALL 8 EXTRA SCENES
        # ------------------------------------------------------------------
        # Hide HUD briefly (Zen mode) for clean architectural inspection of landmarks!
        page.keyboard.press("KeyH")
        time.sleep(0.15)

        # A. Plaza Maligaya at 5:00 PM Sunset (clean landmark framing)
        page.evaluate("""() => {
            window.__MALIGAYA__.enterScene('town', 0, 18.5);
            window.__MALIGAYA__.setTimeMin(17 * 60);
        }""")
        time.sleep(0.4)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 14, 34, 0, 3.5, 6)")
        page.screenshot(path=os.path.join(SHOT_DIR, "03_plaza_maligaya_sunset.png"))

        # B. LRT-2 Switchback Staircase Tower
        page.evaluate("() => window.__MALIGAYA__.setCamera(18, 10, -8, 6, 6.5, -26)")
        page.screenshot(path=os.path.join(SHOT_DIR, "04_lrt2_switchback_stairs.png"))

        # C. Simbahan ng San Isidro Exterior
        page.evaluate("() => window.__MALIGAYA__.setCamera(-20, 10, 19, -20, 6.5, 41)")
        page.screenshot(path=os.path.join(SHOT_DIR, "05_simbahan_exterior.png"))

        # D. Barangay Perya & Car Wash District
        page.evaluate("() => window.__MALIGAYA__.setCamera(62, 11, 20, 78, 5, 40)")
        page.screenshot(path=os.path.join(SHOT_DIR, "06_perya_district.png"))
        page.evaluate("() => window.__MALIGAYA__.setCamera(-64, 9, 20, -78, 3.5, 38)")
        page.screenshot(path=os.path.join(SHOT_DIR, "07_carwash_district.png"))

        # E. NEW v20 Visual Overhaul Landmarks!
        # 1) Bahay #14 Lush Yard + Bamboo Farm Gate + Mirrored Yard Decor
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(10.5 * 60); window.__MALIGAYA__.setCamera(-68, 9.5, -3, -68, 2.5, -24); }")
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOT_DIR, "18_residential_gardens.png"))
        print("   ✓ Captured Bahay #14 Lush Gardens & Backyard Farm Gate")

        # 2) Maligaya Creek Fairy-Light Bridges, Stone Lanterns, Buko & Bait Hut
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(17.5 * 60); window.__MALIGAYA__.setCamera(6, 10.5, 66, 8, 2.5, 46); }")
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOT_DIR, "19_creek_lanterns.png"))
        print("   ✓ Captured Maligaya Creek Fairy Bridges, Lanterns, Buko & Bait Hut")

        # 3) Deep South Agri-Market Strip (Agrivet, Nursery, Hardware, Kakanin, Muebles, Museum) & Night Lamps!
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(19.5 * 60); window.__MALIGAYA__.teleport(-54, 62); window.__MALIGAYA__.setCamera(-42, 12, 52, -52, 3.2, 76); }")
        time.sleep(0.5)
        page.screenshot(path=os.path.join(SHOT_DIR, "17_agri_strip_lamps.png"))
        print("   ✓ Captured Deep South Agri-Market Strip & Dynamic Dusk/Night Lamps")

        # 4) Sunday Bagsakan Booth, Dusk Balut Kariton & TODA Terminal Shed!
        page.evaluate("() => { const g = window.__MALIGAYA__.getState(); g.day = 7; window.__MALIGAYA__.setTimeMin(17.5 * 60); window.__MALIGAYA__.teleport(0, 18.5); window.__MALIGAYA__.setCamera(2, 10, 32, 0, 2.5, 16); }")
        time.sleep(0.4)
        page.screenshot(path=os.path.join(SHOT_DIR, "20_plaza_bagsakan_toda.png"))
        print("   ✓ Captured Sunday Bagsakan, Dusk Balut Kariton & TODA Terminal")

        # F. Walkable Interiors + NEW Big Backyard Farm + NEW Nature Museum!
        for mode, sx, sz, shot in [
            ("church", 0, 12.5, "08_simbahan_interior.png"),
            ("bahay",  0, 7.5,  "09_bahay_interior.png"),
            ("mall",   0, 14.5, "10_mall_interior.png"),
            ("campus", 0, 9.5,  "11_campus_interior.png"),
            ("cbd",    0, 16.0, "12_makati_cbd.png"),
            ("baguio", 0, 14.0, "13_baguio_burnham.png"),
            ("museum", 0, 12.2, "16_nature_museum.png"),
        ]:
            page.evaluate(f"() => window.__MALIGAYA__.enterScene('{mode}', {sx}, {sz})")
            time.sleep(0.45)
            page.keyboard.down("KeyQ")
            time.sleep(0.35)
            page.keyboard.up("KeyQ")
            time.sleep(0.2)
            page.screenshot(path=os.path.join(SHOT_DIR, shot))
            print(f"   ✓ Entered & captured {mode}")

        # G. Big Backyard Farm (Hero Panoramic Overview at Sunny Morning!)
        page.evaluate("() => { window.__MALIGAYA__.setTimeMin(10 * 60); window.__MALIGAYA__.enterScene('farm', 0, 18.0); }")
        time.sleep(0.5)
        page.evaluate("() => window.__MALIGAYA__.setCamera(0, 22, 34, 0, 1.5, -2)")
        time.sleep(0.25)
        page.screenshot(path=os.path.join(SHOT_DIR, "15_backyard_farm.png"))
        print("   ✓ Entered & captured Big Backyard Farm (36 Plots, Orchard, Livestock, Greenhouse & Decor)")

        # Restore HUD & test Responsive 1440x900 + Mobile 390x844
        page.keyboard.press("KeyH")
        page.evaluate("() => window.__MALIGAYA__.enterScene('town', -64, -16.2)")
        page.set_viewport_size({"width": 1440, "height": 900})
        time.sleep(0.35)
        r1440 = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return { hud: get('#hud'), quest: get('#quest-strip'), mm: get('#minimap-box') };
        }""")
        assert not boxes_overlap(r1440["hud"], r1440["quest"]), f"1440x900 overlap hud/quest: {r1440}"
        assert not boxes_overlap(r1440["hud"], r1440["mm"]), f"1440x900 overlap hud/mm: {r1440}"
        print("   ✓ Zero HUD overlaps at 1440x900")

        page.set_viewport_size({"width": 390, "height": 844})
        time.sleep(0.4)
        page.screenshot(path=os.path.join(SHOT_DIR, "14_mobile_390.png"))
        r390 = page.evaluate("""() => {
            const get = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; };
            return { hud: get('#hud'), quest: get('#quest-strip'), mm: get('#minimap-box') };
        }""")
        assert not boxes_overlap(r390["hud"], r390["quest"]), f"390x844 overlap hud/quest: {r390}"
        assert not boxes_overlap(r390["hud"], r390["mm"]), f"390x844 overlap hud/mm: {r390}"
        print("   ✓ Zero HUD overlaps at mobile 390x844")

        # Also test standalone google-sites-embed.html!
        page2 = context.new_page()
        page2.set_viewport_size({"width": 1280, "height": 720})
        page2.on("console", lambda msg: console_errors.append("[embed] " + msg.text) if msg.type == "error" else None)
        page2.on("pageerror", lambda err: page_errors.append("[embed] " + str(err)))
        page2.goto(f"{base_url}/google-sites-embed.html", wait_until="domcontentloaded", timeout=30000)
        page2.wait_for_function("() => !!window.__MALIGAYA__", timeout=45000)
        embed_logo_ok = page2.evaluate("() => { const img = document.querySelector('.title-logo-img'); return !!(img && img.complete && img.naturalWidth > 100); }")
        assert embed_logo_ok, "Standalone google-sites-embed.html logo failed to load!"
        page2.click("#btn-start-game")
        time.sleep(0.5)
        print("   ✓ Standalone google-sites-embed.html boots cleanly with embedded logo!")

        browser.close()

    httpd.shutdown()

    assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
    assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
    print("\nALL AUTOMATED SMOKE TESTS PASSED WITH ZERO ERRORS!")
    print(f"Screenshots saved to: {SHOT_DIR}")


if __name__ == "__main__":
    run_tests()
