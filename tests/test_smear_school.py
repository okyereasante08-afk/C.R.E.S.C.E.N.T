import pandas as pd
import pytest

from smear_school.apply_review import apply_review
from smear_school.build import suggestion


def test_review_sets_group_and_keep_by_photo_not_by_order():
    index = pd.DataFrame(dict(path=["n/1.jpg", "p/1.jpg"], label=[0, 1], number=[1, 1], group=[0, 1]))
    review = pd.DataFrame(dict(original=["p/1.jpg", "n/1.jpg"], suggested_group=[7, 3], keep=[0, 1]))
    out = apply_review(index, review)
    assert out.group.tolist() == [3, 7] and out.keep.tolist() == [1, 0]
    with pytest.raises(ValueError):
        apply_review(index, review[:1])


@pytest.mark.parametrize("inliers, patches, expected", [
    (60, 10, "same"), (59, 10, "maybe"), (60, 9, "unlikely"), (15, 1, "unlikely"), (14, 1, None)])
def test_suggestion_bands(inliers, patches, expected):
    pair = pd.Series(dict(inliers=inliers, patches=patches))
    assert suggestion(pair) == expected
