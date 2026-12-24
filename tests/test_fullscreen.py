"""Full screen: the corner button, the menu line and the V key; the choice is kept, and a device without it is told what to do."""
from pathlib import Path

from test_gameplay import browser  # noqa: F401, F811 - a fixture

ROOT = Path(__file__).resolve().parent.parent
ON = "!!document.fullscreenElement"
# Chrome without a window grants no full screen, so the browser's side of it is played here
FAKE = """(() => { let el = null; const set = (v) => { el = v; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
  Object.defineProperty(document, 'fullscreenElement', { get: () => el, configurable: true });
  Element.prototype.requestFullscreen = function () { return set(this); }; document.exitFullscreen = () => set(null); })();"""
MENU = "() => !document.getElementById('menu').classList.contains('off')"


def open_game(browser, w=900, h=560, touch=False, before=FAKE):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch)
    page.add_init_script(before)
    page.goto((ROOT / "dist" / "index.html").as_uri())
    page.wait_for_function("window.__game && __game.info && document.getElementById('load').classList.contains('off')", timeout=60000)
    page.wait_for_timeout(600)
    return page


def test_computer_menu_key_and_play(browser):  # noqa: F811
    page = open_game(browser)
    page.click("#mPlay")
    page.wait_for_timeout(300)
    assert not page.evaluate(ON)  # a computer is never put in full screen unasked
    page.keyboard.press("KeyV")
    page.wait_for_function(ON, timeout=5000)
    page.wait_for_timeout(400)
    assert not page.evaluate(MENU)  # the game goes on
    page.evaluate("() => { __game.showMenu(true); }")
    page.click("#mFull")
    page.wait_for_function("!document.fullscreenElement", timeout=5000)
    assert page.inner_text("#mFull") == "На весь экран"
    page.click("#mFull")
    page.wait_for_function(ON, timeout=5000)
    assert page.inner_text("#mFull") == "Выйти из полного экрана"
    # left by the browser, not by the button: the next Play brings it back
    page.evaluate("() => document.exitFullscreen()")
    page.wait_for_function("!document.fullscreenElement", timeout=5000)
    page.wait_for_timeout(1500)
    page.click("#mPlay")
    page.wait_for_function(ON, timeout=5000)
    page.wait_for_timeout(400)
    assert not page.evaluate(MENU)
    page.close()


def test_phone_button_turns_it_off_for_good(browser):  # noqa: F811
    page = open_game(browser, 844, 390, True)
    page.tap("#mPlay")
    page.wait_for_function(ON, timeout=5000)
    page.tap("#bFull")
    page.wait_for_function("!document.fullscreenElement", timeout=5000)
    page.tap("#bPause")
    page.tap("#mPlay")
    page.wait_for_timeout(500)
    assert not page.evaluate(ON)
    page.close()


def test_iphone_is_told_about_the_home_screen(browser):  # noqa: F811
    gone = "delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen;" \
           "Object.defineProperty(navigator, 'userAgent', { get: () => 'iPhone' });"
    page = open_game(browser, 844, 390, True, gone)
    page.tap("#mFull")
    assert "На экран Домой" in page.inner_text("#mFsHelp")
    page.tap("#mPlay")
    page.tap("#bFull")
    assert "На экран Домой" in page.inner_text("#toast")
    page.close()
