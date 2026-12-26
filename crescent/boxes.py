"""Find annotation boxes drawn on an image. A model trained on them would learn the boxes, not the cells."""
import argparse
from pathlib import Path

import cv2
import numpy as np

SIDE = 28  # shortest box side to look for, in pixels on a 1000 px wide image


def count_boxes(img):
    grey = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if grey.shape[1] > 1100:
        s = 1000 / grey.shape[1]
        grey = cv2.resize(grey, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    # thin dark strokes, then only those that run straight across or straight down
    thin = cv2.morphologyEx(grey, cv2.MORPH_BLACKHAT, np.ones((7, 7), np.uint8))
    thin = (thin > 50).astype(np.uint8)
    across = cv2.morphologyEx(thin, cv2.MORPH_OPEN, np.ones((1, 30), np.uint8))
    down = cv2.morphologyEx(thin, cv2.MORPH_OPEN, np.ones((30, 1), np.uint8))
    strokes = cv2.dilate(across | down, np.ones((3, 3), np.uint8))
    n = 0
    for contour in cv2.findContours(strokes, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(contour)
        if min(w, h) > SIDE:
            top_bottom = across[y:y + h, x:x + w].any(axis=0).mean()
            sides = down[y:y + h, x:x + w].any(axis=1).mean()
            n += top_bottom > 0.7 and sides > 0.7
    return int(n)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("raw", help="folder that holds Positive/ and Negative/")
    a = ap.parse_args()
    for folder in ("Negative/Clear", "Positive/Unlabelled", "Positive/Labelled"):
        files = sorted((Path(a.raw) / folder).iterdir(), key=lambda p: int(p.stem))
        hits = [p.name for p in files if count_boxes(cv2.imread(str(p)))]
        print(f"{folder}: boxes on {len(hits)} of {len(files)}", hits if len(hits) < 20 else "")


if __name__ == "__main__":
    main()
