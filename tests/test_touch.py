"""Phones and tablets play sideways: upright, a card asks to turn the device and the game waits; nothing of it on a computer."""
from pathlib import Path

from test_gameplay import browser  # noqa: F401, F811 - a fixture

ROOT = Path(__file__).resolve().parent.parent
STATE = "() => [getComputedStyle(document.getElementById('turn')).display, __game.PL.x]"


def open_game(browser, w, h, touch):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch)
    page.goto((ROOT / "dist" / "index.html").as_uri())
    page.wait_for_function("window.__game && __game.info", timeout=60000)
    page.click("#mPlay")
    return page


def test_upright_phone_is_asked_to_turn_and_the_game_waits(browser):  # noqa: F811
    page = open_game(browser, 390, 844, True)
    assert page.evaluate(STATE)[0] == "flex"
    x = page.evaluate("() => { __game.keys.KeyW = true; return __game.PL.z + __game.PL.x; }")
    page.wait_for_timeout(700)
    assert page.evaluate("() => __game.PL.z + __game.PL.x") == x
    page.set_viewport_size({"width": 844, "height": 390})
    page.wait_for_function("getComputedStyle(document.getElementById('turn')).display === 'none'", timeout=5000)
    page.wait_for_function(f"Math.abs(__game.PL.z + __game.PL.x - ({x})) > 0.05", timeout=20000)
    page.close()


def test_upright_play_is_still_possible_and_a_computer_is_never_asked(browser):  # noqa: F811
    page = open_game(browser, 390, 844, True)
    page.click("#turnOk")
    assert page.evaluate(STATE)[0] == "none"
    page.close()
    page = open_game(browser, 500, 800, False)
    assert page.evaluate(STATE)[0] == "none"
    page.close()
