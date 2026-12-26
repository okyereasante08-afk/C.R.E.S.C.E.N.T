"""Load the Uganda smartphone smear images and normalise them.

Two properties of the raw files would let a model cheat, so they are removed here:
  * the "Labelled" positives have boxes drawn on them, so only the unboxed copies are used;
  * many positives are about 3000 px wide while the negatives are about 1000 px, so every
    image goes through the same rescale and JPEG step.
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
import pandas as pd

DISC = 900  # width in pixels of the normalised field of view
FILL = 128  # value outside the circular field of view


def index(root):
    """One row per usable image: path, label (1 = sickled cells seen) and file number."""
    root = Path(root)
    rows = [
        dict(path=str(p), label=label, number=int(p.stem))
        for folder, label in (("Negative/Clear", 0), ("Positive/Unlabelled", 1))
        for p in (root / folder).iterdir()
    ]
    if not rows:
        raise FileNotFoundError(f"no images under {root}")
    return pd.DataFrame(rows).sort_values(["label", "number"]).reset_index(drop=True)


def find_disc(img):
    """Centre and radius of the bright circular field of view."""
    scale = 250 / max(img.shape[:2])
    small = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    grey = cv2.GaussianBlur(small.max(axis=2), (0, 0), 3)
    _, mask = cv2.threshold(grey, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    (x, y), r = cv2.minEnclosingCircle(max(contours, key=cv2.contourArea))
    return x / scale, y / scale, r / scale


def normalise(img):
    """Crop to the field of view, blank what is outside it, and equalise size and compression."""
    x, y, r = find_disc(img)
    s = DISC / (2 * r)
    matrix = np.float32([[s, 0, DISC / 2 - s * x], [0, s, DISC / 2 - s * y]])
    if s < 1:  # blur before shrinking, or large files alias and look different from small ones
        img = cv2.GaussianBlur(img, (0, 0), 0.5 / s)
    out = cv2.warpAffine(img, matrix, (DISC, DISC), flags=cv2.INTER_LINEAR,
                         borderValue=(FILL,) * 3)
    out = cv2.imdecode(cv2.imencode(".jpg", out, [cv2.IMWRITE_JPEG_QUALITY, 85])[1], 1)
    mask = np.zeros((DISC, DISC), np.uint8)
    cv2.circle(mask, (DISC // 2, DISC // 2), int(DISC / 2 * 0.95), 1, -1)
    out[mask == 0] = FILL
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("raw", help="folder that holds Positive/ and Negative/")
    ap.add_argument("--cache", default="cache")
    a = ap.parse_args()
    df = index(a.raw)
    images = np.stack([normalise(cv2.imread(p)) for p in df.path])
    Path(a.cache).mkdir(exist_ok=True)
    np.save(f"{a.cache}/discs.npy", images)
    df["path"] = [str(Path(p).relative_to(a.raw)) for p in df.path]
    df.to_csv(f"{a.cache}/index.csv", index=False)
    print(df.label.value_counts().to_string())


if __name__ == "__main__":
    main()
