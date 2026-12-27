"""Checks the phone app against the Python code it copies, and in a phone-sized browser.

Needs Playwright for Python with Chromium. Set CHROMIUM to use a browser you already have. The pictures are drawn here: no blood smear photos are used.
"""
import functools
import http.server
import os
import re
import threading

import cv2
import numpy as np
import pytest

from crescent.data import DISC, find_disc, normalise
from phone_app.stamp import SITE, stamped

sync_api = pytest.importorskip("playwright.sync_api")


def drawing(w=1600, h=1200, r=520, blur=0.0):
    """A bright circle on black holding random pink discs."""
    rng = np.random.default_rng(0)
    img = np.zeros((h, w, 3), np.uint8)
    cx, cy = w // 2 + 30, h // 2 - 20
    cv2.circle(img, (cx, cy), r, (225, 225, 240), -1)
    for a, d in rng.uniform((0, 0), (2 * np.pi, r - 40), (150, 2)):
        at = (int(cx + d * np.cos(a)), int(cy + d * np.sin(a)))
        cv2.circle(img, at, 24, (150, 130, 215), -1)
    return cv2.GaussianBlur(img, (0, 0), blur) if blur else img


@pytest.fixture
def server():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=SITE))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield s
    s.shutdown()


@pytest.fixture(scope="module")
def browser():
    with sync_api.sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        yield b
        b.close()


@pytest.fixture
def context(browser):
    c = browser.new_context(viewport={"width": 390, "height": 800}, permissions=["camera"])
    yield c
    c.close()


@pytest.fixture
def page(context, server):
    p = context.new_page()
    p.goto(f"http://127.0.0.1:{server.server_port}/")
    return p


def choose(page, img, tmp_path):
    path = str(tmp_path / "photo.png")
    cv2.imwrite(path, img)
    page.set_input_files("#choose", path)
    page.wait_for_selector("#report:not([hidden])")


def test_saved_copy_is_up_to_date():
    assert (SITE / "sw.js").read_text() == stamped(), "run: python -m phone_app.stamp"


@pytest.mark.parametrize("size", [dict(), dict(w=700, h=640, r=300)])
def test_prepares_photos_like_the_training_code(page, size):
    img = drawing(**size)
    rgba = cv2.cvtColor(img, cv2.COLOR_BGR2RGBA)
    got = page.evaluate("""async ([w, h, hex]) => {
        const m = await import("./photo.js");
        const data = Uint8ClampedArray.from(hex.match(/../g), (b) => parseInt(b, 16));
        const img = {width: w, height: h, data}, disc = m.findDisc(img);
        return {disc, view: Array.from(m.normalise(img, disc).data)};
    }""", [img.shape[1], img.shape[0], rgba.tobytes().hex()])
    x, y, r = find_disc(img)
    assert [got["disc"][k] for k in "xyr"] == pytest.approx([x, y, r], abs=0.01 * r)
    view = np.array(got["view"], np.uint8).reshape(DISC, DISC, 4)[..., 2::-1].astype(int)
    c = np.hypot(*(np.mgrid[:DISC, :DISC] - DISC / 2)) < DISC / 2 * 0.9
    assert np.abs(view - normalise(img))[c].mean() < 4


@pytest.mark.parametrize("change, problem", [
    (lambda i: i, None),
    (lambda i: cv2.GaussianBlur(i, (0, 0), 7), "Focus: too blurry"),
    (lambda i: (i * 0.4).astype(np.uint8), "Light: too dark"),
    (lambda i: cv2.convertScaleAbs(i, alpha=1.8), "Light: too bright"),
    (lambda i: (i * np.linspace(0.2, 1, i.shape[1])[None, :, None]).astype(np.uint8), "Evenness: one side is darker"),
    (lambda i: np.full_like(i, 90), "Round view: not found"),
])
def test_photo_checks_and_no_result(page, tmp_path, change, problem):
    choose(page, change(drawing()), tmp_path)
    assert page.inner_text("#verdict") == ("Take this photo again" if problem else "Photo is good enough")
    assert problem is None or problem in page.inner_text("#checks")
    assert page.inner_text("#resultTitle") == "No sickle cell result"
    assert ("not a negative result" in page.inner_text("#resultText")) == (problem is None)


def test_opens_and_checks_a_photo_with_no_connection(page, context, server, tmp_path):
    page.wait_for_function("document.getElementById('offline').textContent.startsWith('Saved')")
    server.shutdown()
    server.server_close()
    context.set_offline(True)
    page.reload()
    choose(page, drawing(), tmp_path)
    assert page.inner_text("#verdict") == "Photo is good enough"


def test_no_blood_photos_or_model_in_the_app():
    names = [p.relative_to(SITE).as_posix() for p in SITE.rglob("*") if p.is_file()]
    assert not [n for n in names if re.search(r"\.(jpe?g|webp|onnx)$", n)]
