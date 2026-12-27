import sys

import cv2
import numpy as np
import pandas as pd
import pytest

from crescent import cells, count
from crescent.splits import folds

ROUND, SICKLE = (17, 16), (24, 7)


def write_photo(folder, n_round, n_sickle, seed):
    """A made-up photo on a grid, saved in the erythrocytesIDB2 layout with its expert masks."""
    rng = np.random.default_rng(seed)
    img = np.full((588, 784, 3), (200, 205, 210), np.uint8)
    masks = {k: np.zeros((588, 784), np.uint8) for k in cells.CLASSES}
    spots = rng.permutation([(x, y) for x in range(60, 740, 70) for y in range(60, 540, 70)])
    for i, (x, y) in enumerate(spots[:n_round + n_sickle]):
        size, kind = (ROUND, "circular") if i < n_round else (SICKLE, "elongated")
        angle = int(rng.integers(180))
        cv2.ellipse(img, (int(x), int(y)), size, angle, 0, 360, (130, 80, 140), -1)
        cv2.ellipse(masks[kind], (int(x), int(y)), size, angle, 0, 360, 255, -1)
    img = np.clip(img + rng.normal(0, 3, img.shape), 0, 255).astype(np.uint8)
    folder.mkdir(parents=True)
    cv2.imwrite(str(folder / "source.jpg"), img)
    for k, m in masks.items():
        cv2.imwrite(str(folder / f"mask-{k}.jpg"), m)


def test_finds_every_cell_and_pairs_it_with_the_expert_label(tmp_path):
    write_photo(tmp_path / "01x", 20, 10, 0)
    df, crops, missed = cells.load_photo(tmp_path / "01x")
    assert df.label.value_counts().to_dict() == {"circular": 20, "elongated": 10}
    assert not missed and df.whole.all() and crops.shape == (30, cells.CROP, cells.CROP, 3)


def test_touching_cells_are_separated_and_edge_cells_are_left_out():
    img = np.full((588, 784, 3), 205, np.uint8)
    for x, y in [(200, 200), (234, 200), (400, 300), (550, 400), (0, 300)]:
        cv2.circle(img, (x, y), 18, (130, 80, 140), -1)
    df, _, _ = cells.find(img)
    assert len(df) == 5 and df.whole.sum() == 4 and df[df.edge == 1].x.item() < 20


def test_curved_cells_are_not_mistaken_for_clumps():
    img = np.full((588, 784, 3), 205, np.uint8)
    for x in range(100, 700, 100):
        cv2.circle(img, (x, 150), 18, (130, 80, 140), -1)
    cv2.ellipse(img, (300, 400), (26, 26), 0, 200, 340, (130, 80, 140), 12)
    df, _, _ = cells.find(img)
    assert df.whole.all() and df.solidity.min() < 0.92


def test_empty_photo_gives_no_cells():
    df, crops, _ = cells.find(np.full((588, 784, 3), 205, np.uint8))
    assert len(df) == len(crops) == 0


def test_percent():
    assert count.percent([1] * 5, [1] * 5) is None
    one = count.percent([1] * 10 + [0] * 30, [1] * 40)
    assert one["percent"] == 25 and one["low"] < 25 < one["high"]
    # the same cells spread over photos that disagree must give a wider range
    alike = count.percent([1, 0, 0, 0] * 40, np.repeat(np.arange(8), 20))
    mixed = count.percent([1] * 40 + [0] * 120, np.repeat(np.arange(8), 20))
    assert alike["percent"] == mixed["percent"] == 25
    assert mixed["high"] - mixed["low"] > alike["high"] - alike["low"]


def test_usable_drops_unlabelled_cut_off_and_reviewed_out_cells():
    df = pd.DataFrame(dict(whole=[1, 1, 0, 1], label=["circular", None, "circular", "other"],
                           keep=[1, 1, 1, 0]))
    assert count.usable(df).index.tolist() == [0]


def test_whole_pipeline_on_made_up_photos(tmp_path, monkeypatch, capsys):
    """Checks that the steps connect. The model starts untrained, so its score means nothing."""
    for n in range(1, 41):
        write_photo(tmp_path / "raw" / f"{n:02d}x", 15, 4 + n % 5, n)
    cache, out = str(tmp_path / "cache"), tmp_path / "runs"
    monkeypatch.setattr(sys, "argv", ["cells", str(tmp_path / "raw"), "--cache", cache])
    cells.main()
    df = pd.read_csv(f"{cache}/cells.csv")
    assert df.groupby("photo").group.nunique().max() == 1
    split = pd.DataFrame(dict(label=(df.label == count.SICKLED).astype(int), group=df.group))
    for parts in folds(split):
        photos = [set(df.photo.iloc[p]) for p in parts]
        assert not (photos[0] & photos[1] or photos[0] & photos[2] or photos[1] & photos[2])
    monkeypatch.setattr(sys, "argv", ["count", "--cache", cache, "--out", str(out), "--size", "32",
                                      "--epochs", "1", "--from-scratch"])
    count.main()
    result = pd.read_csv(out / "percent_per_photo.csv")
    truth = [100 * (4 + n % 5) / (19 + n % 5) for n in result.photo]
    assert result.expert.tolist() == pytest.approx(truth) and result.model.between(0, 100).all()
    # every usable cell is tested exactly once
    tested = pd.read_csv(out / "cell_predictions.csv")
    assert len(tested) == len(df) and not tested.duplicated(["photo", "cell"]).any()
