"""Find single red cells in stained smear photos and pair each with the expert's label.

Written for erythrocytesIDB2: 50 photos in which a specialist marked cells as circular,
elongated (sickled) or other. The labels come as one black-and-white mask per class.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import pandas as pd

from .data import FILL

WIDTH = 784     # photos are shrunk to the width of the expert masks; a cell is then about 40 px across
CROP = 80       # side of the square cut out around each cell
MIN_AREA = 250  # smaller blobs are platelets or dirt
BLOCK = 5       # neighbouring photos kept together when splitting
CLASSES = ("circular", "elongated", "other")


def shrink(img):
    h, w = img.shape[:2]
    return cv2.resize(img, (WIDTH, round(h * WIDTH / w)), interpolation=cv2.INTER_AREA)


def segment(img):
    """Number every blob of cells: 0 is background, 1, 2, 3... are cells."""
    green = cv2.GaussianBlur(img[..., 1], (3, 3), 0)  # red cells absorb green light
    small = cv2.resize(green, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    background = cv2.resize(cv2.morphologyEx(small, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)),
                            green.shape[::-1])
    depth = cv2.subtract(cv2.GaussianBlur(background, (0, 0), 10), green)
    _, mask = cv2.threshold(depth, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    outlines, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    mask = cv2.drawContours(np.zeros_like(mask), outlines, -1, 255, -1)  # fills pale centres
    # Cells that touch are joined by a narrow neck. Start one seed in the thick part of each
    # cell and let the seeds grow back until they meet.
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    _, blobs = cv2.connectedComponents(mask)
    thickest = np.zeros(blobs.max() + 1, np.float32)
    np.maximum.at(thickest, blobs.ravel(), dist.ravel())
    core = ((dist > 0.6 * thickest[blobs]) & (mask > 0)).astype(np.uint8)
    _, seeds = cv2.connectedComponents(core)
    markers = np.where(mask == 0, 1, np.where(seeds > 0, seeds + 1, 0)).astype(np.int32)
    markers = cv2.watershed(cv2.merge([255 - cv2.normalize(dist, None, 0, 255, cv2.NORM_MINMAX,
                                                         cv2.CV_8U)] * 3), markers)
    return np.where(markers > 1, markers - 1, 0)


def find(img):
    """One row per cell found, and a crop of each with its neighbours blanked out.

    `whole` is 0 for cells cut by the photo edge and for clumps that could not be separated.
    Those cannot be judged by shape, so they are left out of the count.
    """
    labels = segment(img)
    height, width = labels.shape
    pad = CROP // 2
    padded = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(FILL,) * 3)
    padded_labels = cv2.copyMakeBorder(labels.astype(np.int32), pad, pad, pad, pad,
                                       cv2.BORDER_CONSTANT, value=0)
    rows, crops = [], []
    for i in np.unique(labels[labels > 0]):
        ys, xs = np.nonzero(labels == i)
        if len(xs) < MIN_AREA:
            continue
        hull = cv2.contourArea(cv2.convexHull(np.column_stack([xs, ys]).astype(np.int32)))
        x, y = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2
        crop = padded[y:y + CROP, x:x + CROP].copy()
        own = (padded_labels[y:y + CROP, x:x + CROP] == i).astype(np.uint8)
        crop[cv2.dilate(own, np.ones((7, 7), np.uint8)) == 0] = FILL
        edge = xs.min() <= 1 or ys.min() <= 1 or xs.max() >= width - 2 or ys.max() >= height - 2
        rows.append(dict(cell=int(i), x=int(x), y=int(y), area=len(xs), solidity=len(xs) / max(hull, 1),
                         edge=int(edge)))
        crops.append(crop)
    df = pd.DataFrame(rows, columns=["cell", "x", "y", "area", "solidity", "edge"])
    # Size and dents together mark a clump. Dents alone would throw out curved, sickled cells.
    clump = (df.area > 1.7 * df.area.median()) & (df.solidity < 0.92)
    df["whole"] = ((df.edge == 0) & ~clump).astype(int)
    return df, np.array(crops, np.uint8).reshape(-1, CROP, CROP, 3), labels


def read_expert(folder):
    """The specialist's cells in one photo: a numbered mask, and the class of each number."""
    files = {p.stem.lower(): p for p in Path(folder).iterdir()}
    masks = {k: shrink(cv2.imread(str(files[f"mask-{k}"]), 0)) > 127
             for k in CLASSES if f"mask-{k}" in files}
    if "circular" not in masks:  # photo 37 lacks this file; it is what the other two leave over
        rest = shrink(cv2.imread(str(files["mask"]), 0)) > 127
        taken = np.any(list(masks.values()), axis=0).astype(np.uint8)
        rest &= cv2.dilate(taken, np.ones((5, 5), np.uint8)) == 0
        masks["circular"] = cv2.morphologyEx(rest.astype(np.uint8), cv2.MORPH_OPEN,
                                             np.ones((5, 5), np.uint8)) > 0
    numbered, names = None, [None]
    for k in CLASSES:
        n, part, stats, _ = cv2.connectedComponentsWithStats(masks[k].astype(np.uint8))
        if numbered is None:
            numbered = np.zeros_like(part)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] >= 100:
                numbered[part == i] = len(names)
                names.append(k)
    return numbered, names


def match(labels, df, expert, names, overlap=0.5):
    """Label each found cell with the expert cell it covers, or "" where they do not agree."""
    out, used = [], set()
    for i in df.cell:
        mine = labels == i
        inside = np.bincount(expert[mine], minlength=len(names))
        inside[0] = 0
        j = int(inside.argmax())
        shared = inside[j]
        good = shared and shared / (mine.sum() + (expert == j).sum() - shared) >= overlap
        out.append(names[j] if good and j not in used else "")
        if good:
            used.add(j)
    return out, [n for j, n in enumerate(names) if j and j not in used]


def load_photo(folder):
    folder = Path(folder)
    img = shrink(cv2.imread(str(folder / "source.jpg")))
    df, crops, labels = find(img)
    df["label"], missed = match(labels, df, *read_expert(folder))
    df.insert(0, "photo", int(folder.name[:2]))
    return df, crops, missed


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("root", help="the erythrocytesIDB2 folder")
    ap.add_argument("--cache", default="cache")
    a = ap.parse_args()
    folders = sorted(p for p in Path(a.root).iterdir() if (p / "source.jpg").exists())
    if not folders:
        raise FileNotFoundError(f"no photos under {a.root}")
    with ThreadPoolExecutor() as pool:
        photos = list(pool.map(load_photo, folders))
    df = pd.concat([p[0] for p in photos], ignore_index=True)
    # There are no patient IDs, and neighbouring photos look like the same slide.
    # A person should correct `group` wherever they can tell which photos belong together.
    df["group"] = (df.photo - 1) // BLOCK
    Path(a.cache).mkdir(exist_ok=True)
    np.save(f"{a.cache}/cells.npy", np.concatenate([p[1] for p in photos]))
    df.to_csv(f"{a.cache}/cells.csv", index=False)
    missed = pd.Series([m for p in photos for m in p[2]])
    print(f"{len(df)} cells found in {len(photos)} photos, {df.whole.sum()} whole")
    for k in CLASSES:
        found, usable = (df.label == k).sum(), ((df.label == k) & (df.whole == 1)).sum()
        total = found + (missed == k).sum()
        print(f"  {k}: matched {found} of {total} expert cells, {usable} usable")


if __name__ == "__main__":
    main()
