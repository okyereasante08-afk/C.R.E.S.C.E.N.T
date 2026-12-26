# C.R.E.S.C.E.N.T.

Cellular Recognition Engine for Smartphone-Captured Erythrocyte Network Testing: a research
prototype that flags blood smear photos containing sickled red cells. It is a triage aid under
development, not a diagnostic device.

## Step 1: baseline model

Get the [Uganda smartphone smear images](https://www.kaggle.com/datasets/florencetushabe/sickle-cell-disease-dataset)
(Tushabe et al.) and unzip them to `data/uganda`, then:

```
pip install -r requirements.txt
python -m crescent.data data/uganda     # crop to the field of view, equalise size and compression
python -m crescent.boxes data/uganda    # list images that have annotation boxes drawn on them
python -m crescent.dedupe               # group images that show the same slide area
python -m crescent.train                # 5-fold training and testing, results in runs/
python -m pytest
```

`cache/index.csv` holds one row per image. Before training, a person reviews it: correct `group`
where the program is wrong, and add a `keep` column (1 or 0) to leave images out.

No model has been trained yet, so there are no accuracy figures.

## Smear school: learn by building it

[Smear school](smear_school/README.md) is an interactive course, built for this project, that teaches
model training on the same images. A person uses it to judge the duplicates and boxed images, and
its export feeds `crescent.train`.

## Known limits of the data

- No patient IDs. Grouping repeated views reduces leakage between training and testing, but two
  different views from one patient can still land on both sides.
- Labels are per image, not per cell.
- Dataset images and trained weights are not stored in this repository.
