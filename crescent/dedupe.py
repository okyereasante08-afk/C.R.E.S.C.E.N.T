"""Group images that show the same or an overlapping piece of a slide.

Every pair is compared with ORB keypoints and a RANSAC shift/rotation/scale fit. Pairs with
enough consistent matches are linked, and linked images form one group.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from itertools import repeat
from multiprocessing import get_context

import cv2
import numpy as np
import pandas as pd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

MIN_INLIERS = 20
MIN_PATCHES = 10
PATCH = 45  # pixels, about two red cells


def features(img, n=600):
    grey = cv2.createCLAHE(2.0, (8, 8)).apply(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    mask = np.zeros(grey.shape, np.uint8)
    c = grey.shape[0] // 2
    cv2.circle(mask, (c, c), int(c * 0.88), 255, -1)  # ignore the rim, which all images share
    kp, des = cv2.ORB_create(n).detectAndCompute(grey, mask)
    return np.float32([k.pt for k in kp]), des


def compare(a, b):
    """Count keypoints that agree on one plausible transform, and the patches they cover.

    Dust on a lens stays in place from slide to slide and can give dozens of agreeing keypoints,
    but only in a few spots. A real match agrees all over the field of view.
    """
    matches = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(a[1], b[1])
    matches = [m for m in matches if m.distance < 64]
    if len(matches) < MIN_INLIERS:
        return 0, 0
    src = a[0][[m.queryIdx for m in matches]]
    dst = b[0][[m.trainIdx for m in matches]]
    cv2.setRNGSeed(0)
    matrix, ok = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=5, maxIters=1000)
    if matrix is None or not 0.7 < np.hypot(*matrix[:, 0]) < 1.4:
        return 0, 0
    patches = np.unique(src[ok[:, 0] == 1] // PATCH, axis=0)
    return int(ok.sum()), len(patches)


def _row(i, feats):
    cv2.setNumThreads(1)
    return [(i, j, *found) for j in range(i + 1, len(feats))
            if (found := compare(feats[i], feats[j]))[0] >= 8]


def groups_from_pairs(pairs, n):
    pairs = np.asarray(pairs, int).reshape(-1, 2)
    graph = coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(n, n))
    return connected_components(graph, directed=False)[1]


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache", default="cache")
    a = ap.parse_args()
    feats = [features(x) for x in np.load(f"{a.cache}/discs.npy")]
    # OpenCV's threads deadlock in forked workers, so start clean processes
    with ProcessPoolExecutor(mp_context=get_context("spawn")) as pool:
        rows = pool.map(_row, range(len(feats)), repeat(feats), chunksize=8)
        pairs = pd.DataFrame([r for row in rows for r in row],
                             columns=["a", "b", "inliers", "patches"])
    df = pd.read_csv(f"{a.cache}/index.csv")
    pairs["linked"] = (pairs.inliers >= MIN_INLIERS) & (pairs.patches >= MIN_PATCHES)
    pairs.to_csv(f"{a.cache}/pairs.csv", index=False)
    linked = pairs[pairs.linked]
    df["group"] = groups_from_pairs(linked[["a", "b"]], len(df))
    df.to_csv(f"{a.cache}/index.csv", index=False)
    sizes = df.group.value_counts()
    print(f"{len(df)} images, {len(sizes)} groups, {(sizes > 1).sum()} with more than one image, "
          f"largest {sizes.max()}")


if __name__ == "__main__":
    main()
