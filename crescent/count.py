"""Sort cells into sickled or not, and work out the percentage of sickled cells per photo."""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from .splits import folds
from .train import fit, predict, scores

SICKLED = "elongated"  # the dataset's name for sickled cells
MIN_CELLS = 20         # too few cells to state a percentage


def percent(sickled, photo, draws=2000, seed=0):
    """Percentage of sickled cells with a 95% range, or None when there are too few cells.

    Cells in one photo resemble each other, so the range comes from redrawing whole photos.
    One photo cannot show how much photos differ, so it falls back to the Wilson formula,
    which only covers the luck of which cells were in view.
    """
    sickled, photo = np.asarray(sickled, float), np.asarray(photo)
    n = len(sickled)
    if n < MIN_CELLS:
        return None
    p = sickled.mean()
    _, where = np.unique(photo, return_inverse=True)
    hits, sizes = np.bincount(where, sickled), np.bincount(where)
    if len(sizes) > 1:
        pick = np.random.default_rng(seed).integers(0, len(sizes), (draws, len(sizes)))
        low, high = np.percentile(hits[pick].sum(1) / sizes[pick].sum(1), [2.5, 97.5])
    else:
        z = 1.96
        mid = (p + z * z / (2 * n)) / (1 + z * z / n)
        half = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
        low, high = mid - half, mid + half
    return dict(percent=100 * p, low=100 * low, high=100 * high, cells=n)


def usable(cells):
    """Whole cells that the expert labelled and that nobody has reviewed out."""
    keep = (cells.whole == 1) & cells.label.fillna("").ne("")
    if "keep" in cells:
        keep &= cells.keep == 1
    return cells[keep]


def per_photo(df):
    """Expert and model percentages for each photo, side by side."""
    rows = []
    for photo, part in df.groupby("photo"):
        expert, model = percent(part.truth, part.photo), percent(part.score >= 0.5, part.photo)
        if expert:
            rows.append(dict(photo=photo, cells=len(part), expert=expert["percent"],
                             model=model["percent"]))
    return pd.DataFrame(rows, columns=["photo", "cells", "expert", "model"])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache", default="cache")
    ap.add_argument("--out", default="runs/cells")
    ap.add_argument("--size", type=int, default=96)
    ap.add_argument("--epochs", type=int, default=8)
    ap.add_argument("--lr", type=float, default=5e-4)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--from-scratch", action="store_true", help="skip the pretrained weights")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    crops = np.load(f"{a.cache}/cells.npy")
    cells = usable(pd.read_csv(f"{a.cache}/cells.csv"))
    row_ids = cells.index.to_numpy()
    y = np.zeros(len(crops), int)
    y[row_ids] = cells.label == SICKLED
    split = pd.DataFrame(dict(label=y[row_ids], group=cells.group.to_numpy()))
    results, tested = [], []
    for k, parts in enumerate(folds(split, seed=a.seed)):
        train, val, test = (row_ids[p] for p in parts)
        torch.manual_seed(a.seed + k)
        np.random.seed(a.seed + k)
        print(f"fold {k + 1}: {len(train)} train, {len(val)} validation, {len(test)} test")
        model, history = fit(crops, y, train, val, a.size, a.epochs, a.lr,
                             pretrained=not a.from_scratch)
        p = predict(model, crops, test, a.size)
        torch.save(model.state_dict(), out / f"fold{k + 1}.pt")
        results.append(dict(scores(y[test], p), history=history))
        tested.append(cells.loc[test, ["photo", "cell", "x", "y", "label"]].assign(
            fold=k + 1, truth=y[test], score=p))
    tested = pd.concat(tested)
    tested.to_csv(out / "cell_predictions.csv", index=False)
    photos = per_photo(tested)
    photos.to_csv(out / "percent_per_photo.csv", index=False)
    (out / "results.json").write_text(json.dumps(results, indent=2))
    print(pd.DataFrame(results).drop(columns="history").agg(["mean", "std"]).T.round(3).to_string())
    print(photos.round(1).to_string(index=False))
    gap = photos.model - photos.expert
    print(f"model minus expert: average {gap.mean():+.1f} points, typical size {gap.abs().mean():.1f}")


if __name__ == "__main__":
    main()
