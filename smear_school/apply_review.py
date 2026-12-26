"""Copy the decisions made in Smear school into cache/index.csv, which crescent.train reads."""
import argparse
from pathlib import Path

import pandas as pd


def apply_review(index, review):
    """Set each photo's duplicate group and keep flag from the exported review."""
    review = review.set_index("original")
    if set(review.index) != set(index.path):
        raise ValueError("the review and the index list different photos")
    index = index.copy()
    index["group"] = index.path.map(review.suggested_group)
    index["keep"] = index.path.map(review.keep)
    return index


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("review", help="reviewed_images.csv, exported from lesson 9")
    ap.add_argument("--cache", type=Path, default=Path("cache"))
    a = ap.parse_args()
    path = a.cache / "index.csv"
    index = apply_review(pd.read_csv(path), pd.read_csv(a.review))
    index.to_csv(path, index=False)
    print(f"keeping {index.keep.sum()} of {len(index)} photos in {index.group.nunique()} groups")


if __name__ == "__main__":
    main()
