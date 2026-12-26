"""Build the photo sheets and data files that the Smear school site loads.

The photos are not in this repository. Run crescent.data and crescent.dedupe first: this script
reads their cache and the raw dataset folder, and writes img/, images.json and pairs.json to site/.
"""
import argparse
import base64
import json
import random
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
import torch
from torchvision.models import MobileNet_V2_Weights, mobilenet_v2

from crescent.boxes import count_boxes
from crescent.data import DISC, normalise
from crescent.dedupe import MIN_INLIERS, MIN_PATCHES, features, groups_from_pairs
from crescent.train import to_tensor

SITE = Path(__file__).parent / "site"
CELL = 480  # pixels per photo in a sheet
SURE = 60  # matching points above which a linked pair needs no human check
DOUBTFUL = 15  # matching points above which an unlinked pair is still worth showing


def names(df):
    return [f"{'pos' if r.label else 'neg'}_{r.number:03d}" for r in df.itertuples()]


def suggestion(pair):
    """'same' and 'maybe' pairs are linked by the program; 'unlikely' ones are not."""
    if pair.inliers >= MIN_INLIERS and pair.patches >= MIN_PATCHES:
        return "same" if pair.inliers >= SURE else "maybe"
    return "unlikely" if pair.inliers >= DOUBTFUL else None


def transform(a, b):
    """Shift, turn and scale that lays photo b on photo a, as fractions of the photo's width."""
    matches = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(a[1], b[1])
    matches = [m for m in matches if m.distance < 64]
    cv2.setRNGSeed(0)
    m, _ = cv2.estimateAffinePartial2D(b[0][[m.trainIdx for m in matches]],
                                       a[0][[m.queryIdx for m in matches]],
                                       ransacReprojThreshold=5, maxIters=1000)
    return [round(float(v), 4) for v in
            (m[0, 0], m[1, 0], m[0, 1], m[1, 1], m[0, 2] / DISC, m[1, 2] / DISC)]


def sheet(photos, rows, cell, columns, path, quality):
    out = np.full((rows * cell, columns * cell, 3), 128, np.uint8)
    for k, photo in enumerate(photos):
        y, x = k // columns * cell, k % columns * cell
        out[y:y + cell, x:x + cell] = cv2.resize(photo, (cell, cell), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(path), out, [cv2.IMWRITE_WEBP_QUALITY, quality])


@torch.no_grad()
def picture_features(images, size=448, batch=16):
    """MobileNetV2's 1,280 numbers per photo, scaled to one byte each to keep the download small."""
    net = mobilenet_v2(weights=MobileNet_V2_Weights.IMAGENET1K_V1).eval()
    out = [net.features(to_tensor(images[i:i + batch], size)).mean((2, 3))
           for i in range(0, len(images), batch)]
    x = torch.cat(out).numpy()
    low, high = x.min(0), x.max(0)
    return np.round((x - low) / np.maximum(high - low, 1e-9) * 255).astype(np.uint8)


def colours(images):
    """Mean and spread of red, green and blue inside the field of view."""
    yy, xx = np.mgrid[:64, :64]
    inside = (yy - 31.5) ** 2 + (xx - 31.5) ** 2 < 29 ** 2
    small = [cv2.resize(x, (64, 64), interpolation=cv2.INTER_AREA)[..., ::-1][inside] / 255
             for x in images]
    return [[round(float(v), 3) for v in (*s.mean(0), *s.std(0))] for s in small]


def practice(df, skip, label, n=12, seed=4):
    """Photos for the 'train your eye' lesson, at most one from each duplicate group."""
    rows = [i for i in df.index[df.label == label] if i not in skip]
    random.Random(seed + label).shuffle(rows)
    return list({df.group[i]: i for i in reversed(rows)}.values())[-n:]


def one_per_line(records):
    lines = (json.dumps(r, separators=(",", ":")) for r in records)
    return "[\n" + ",\n".join(lines) + "\n]\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("raw", type=Path, help="folder that holds Positive/ and Negative/")
    ap.add_argument("--cache", type=Path, default=Path("cache"))
    ap.add_argument("--out", type=Path, default=SITE)
    a = ap.parse_args()
    (a.out / "img").mkdir(parents=True, exist_ok=True)
    images = np.load(a.cache / "discs.npy", mmap_mode="r")
    df, pairs = pd.read_csv(a.cache / "index.csv"), pd.read_csv(a.cache / "pairs.csv")
    name = names(df)
    pairs["suggestion"] = [suggestion(p) for p in pairs.itertuples()]
    pairs = pairs[pairs.suggestion.notna()].sort_values("inliers", ascending=False, kind="stable")
    # The program's own groups, not ones a person has corrected, so that a rebuild changes nothing
    linked = pairs[pairs.suggestion != "unlikely"]
    df["group"] = groups_from_pairs(linked[["a", "b"]], len(df))

    order = sorted(df.index, key=lambda i: (df.group[i], i))  # duplicates share a sheet
    place = {i: k for k, i in enumerate(order)}
    for s in range(0, len(order), 16):
        sheet([images[i] for i in order[s:s + 16]], 4, CELL, 4, a.out / f"img/s{s // 16}.webp", 76)
    sheet(images, 24, 64, 24, a.out / "img/thumbs.webp", 72)

    boxed = {i for i, p in enumerate(df.path) if count_boxes(cv2.imread(str(a.raw / p)))}
    mixed = set(df.index[df.groupby("group").label.transform("nunique") > 1])
    sick, well = (practice(df, boxed | mixed, label) for label in (1, 0))
    sheet([normalise(cv2.imread(str(a.raw / f"Positive/Labelled/{df.number[i]}.jpg"))) for i in sick],
          3, CELL, 4, a.out / "img/boxed.webp", 80)

    eye, colour, picture = {i: k for k, i in enumerate(sick + well)}, colours(images), picture_features(images)
    records = []
    for i, r in df.iterrows():
        record = dict(f=name[i], o=r.path, y=int(r.label), g=int(r.group), p=place[i], c=colour[i],
                      x=base64.b64encode(picture[i].tobytes()).decode())
        if i in boxed:
            record["box"] = 1
        if i in eye:
            record["eye"] = eye[i]
        records.append(record)
    (a.out / "images.json").write_text(one_per_line(records))
    points = {i: features(images[i]) for i in {*pairs.a, *pairs.b}}
    (a.out / "pairs.json").write_text(one_per_line(
        dict(a=name[p.a], b=name[p.b], n=p.inliers, s=p.suggestion, m=transform(points[p.a], points[p.b]))
        for p in pairs.itertuples()))
    print(f"{len(df)} photos, {len(pairs)} pairs to judge, {len(boxed)} photos with boxes, in {a.out}")


if __name__ == "__main__":
    main()
