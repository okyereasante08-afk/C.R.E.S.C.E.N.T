import cv2
import numpy as np
import pandas as pd

from crescent import boxes, data, dedupe, train
from crescent.splits import folds


def smear(width, seed=0, shift=0):
    """A synthetic field of view: random dark cells in a bright disc on black."""
    rng = np.random.default_rng(seed)
    img = np.zeros((1000, 1000, 3), np.uint8)
    cv2.circle(img, (500, 500), 470, (225, 225, 225), -1)
    for x, y, a, b, angle, tone in rng.integers([80, 80, 8, 5, 0, 60], [920, 920, 22, 14, 180, 190],
                                                (350, 6)):
        cv2.ellipse(img, (int(x + shift), int(y)), (int(a), int(b)), int(angle), 0, 360,
                    (int(tone), 90, int(tone)), -1)
    yy, xx = np.mgrid[:1000, :1000]
    img[(xx - 500) ** 2 + (yy - 500) ** 2 > 470 ** 2] = 0
    return cv2.resize(img, (width, width), interpolation=cv2.INTER_AREA)


def test_normalise_gives_same_view_at_any_resolution():
    small, large = data.normalise(smear(1000)), data.normalise(smear(3000))
    assert small.shape == (data.DISC, data.DISC, 3)
    assert (small[0, 0] == data.FILL).all()
    assert np.abs(small.astype(int) - large).mean() < 6


def test_overlapping_views_link_and_different_slides_do_not():
    a, b, c = (dedupe.features(data.normalise(s)) for s in
               (smear(1000), smear(1000, shift=60), smear(1000, seed=1)))
    found, patches = dedupe.compare(a, b)
    assert found >= dedupe.MIN_INLIERS and patches >= dedupe.MIN_PATCHES
    assert dedupe.compare(a, c)[1] < dedupe.MIN_PATCHES


def test_box_finder_sees_drawn_boxes_only():
    img = smear(1000)
    assert boxes.count_boxes(img) == 0
    cv2.rectangle(img, (300, 300), (380, 350), (0, 0, 0), 2)
    cv2.rectangle(img, (600, 500), (650, 580), (0, 0, 0), 2)
    assert boxes.count_boxes(img) == 2


def test_groups_chain_through_shared_images():
    g = dedupe.groups_from_pairs([(0, 1), (1, 2)], 4)
    assert g[0] == g[1] == g[2] != g[3]


def test_folds_never_split_a_group_and_test_everything_once():
    rng = np.random.default_rng(0)
    group = rng.integers(0, 60, 200)
    df = pd.DataFrame(dict(group=group, label=group % 3 == 0)).astype(int)
    seen = []
    for parts in folds(df):
        sets = [set(df.group.iloc[p]) for p in parts]
        assert not (sets[0] & sets[1] or sets[0] & sets[2] or sets[1] & sets[2])
        assert sum(map(len, parts)) == len(df)
        seen += list(parts[2])
    assert sorted(seen) == list(range(len(df)))


def test_training_runs_end_to_end():
    rng = np.random.default_rng(0)
    y = np.array([0, 1] * 8)
    images = rng.integers(0, 60, (16, 64, 64, 3), dtype=np.uint8) + (y * 150).astype(np.uint8)[:, None, None, None]
    model, history = train.fit(images, y, np.arange(8), np.arange(8, 12), 64, 1, 1e-3, 4, False)
    p = train.predict(model, images, np.arange(12, 16), 64)
    assert len(history) == 1 and p.shape == (4,) and ((p >= 0) & (p <= 1)).all()
    assert set(train.scores(y[12:], p)) >= {"auc", "sensitivity", "specificity"}
