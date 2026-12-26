"""Cross-validation folds that keep linked images on one side of the split."""
import numpy as np
from sklearn.model_selection import StratifiedGroupKFold


def folds(df, k=5, seed=0):
    """Yield (train, val, test) row indices. No group appears in more than one of the three."""
    outer = StratifiedGroupKFold(k, shuffle=True, random_state=seed)
    for rest, test in outer.split(df, df.label, df.group):
        inner = StratifiedGroupKFold(k, shuffle=True, random_state=seed)
        part = df.iloc[rest]
        train, val = next(inner.split(part, part.label, part.group))
        yield np.asarray(rest)[train], np.asarray(rest)[val], np.asarray(test)
