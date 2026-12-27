# Phone app

A web app for an Android phone that takes or opens a blood smear photo and checks whether it is good
enough to use. It works with no connection once it has been opened.

**It gives no sickle cell result.** No model has been trained yet, and the app says so on its first
screen and after every photo. It is a research prototype for triage (deciding which samples a
laboratory tests first), not diagnosis.

## Open it on a phone

Browsers only allow the camera and offline use on a secure address: `https://`, or `localhost`. With
the phone on a USB cable, USB debugging on and
[adb](https://developer.android.com/tools/adb) installed, run from the repository root:

```
python -m http.server 8000 --bind 127.0.0.1 -d phone_app/site
adb reverse tcp:8000 tcp:8000
```

Then open `http://localhost:8000` in Chrome on the phone and choose "Add to Home screen". When the
Offline tile says "Saved", unplug the cable and turn on airplane mode to test it.

To look at it on a computer, run only the first command.

## What it checks

| Check | Rejects |
|---|---|
| Round view | No single bright circle with a dark edge |
| Size | A circle less than 800 pixels across |
| Light | Too dark, or so bright that detail is lost |
| Evenness | One side much darker than the other |
| Focus | Blurry cell edges, or nothing to focus on |

The pass marks are in `site/checks.js`. They were set using the 569 Uganda smartphone smear photos, so
the first row says how well they fit those photos, not how they will do on new ones:

| Photos | Passed every check |
|---|---|
| As published | 549 of 569 |
| Slightly blurred (2 pixels on a view 900 wide) | 184 of 569 |
| Blurred more (3 pixels) | 20 of 569 |
| Blurred a lot (4 pixels) | 0 of 569 |
| Darkened, overexposed, or shaded on one side | 0 of 569 each |

Known limits:

- Slight blur often gets through.
- The checks cannot tell a blood smear from any other sharp picture in a bright circle.
- Crowded or overlapping cells are not checked.
- Nothing has been tested on a real phone or a microscope lens attachment.

## The model slot

`site/model.js` is where a trained model goes, and `site/model/model.json` names its file. Today
`predict` returns nothing and the app has no wording for a positive or negative result. Adding a model
means exporting it to ONNX (a file format browsers can run), adding ONNX Runtime Web to run it,
finishing the photo preparation in `site/photo.js` to match `crescent/data.py`, and writing the result
wording with the model's measured error rates.

## Change it

There is no build step. After changing any file in `site/`, run `python -m phone_app.stamp`, or phones
keep showing the old copy. To test:

```
pip install -r requirements.txt playwright && playwright install chromium
python -m pytest phone_app
```

The fonts in `site/fonts` are under the SIL Open Font License. No blood smear photos are stored here.
