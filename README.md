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

## Step 2: percentage of sickled cells

Step 1 gives one yes or no per photo. Step 2 finds each cell, sorts it into sickled or not, and
reports `sickled cells / cells counted`.

Get [erythrocytesIDB](https://zenodo.org/records/18299474), unzip it under `data/`, then run these on
its `erythrocytesIDB2` folder:

```
python -m crescent.cells data/erythrocytesIDB2   # find the cells and pair them with the expert labels
python -m crescent.count                         # 5-fold training and testing, results in runs/cells/
```

- **Finding cells** uses image processing, not a trained model. On the 50 photos it matches 1,860
  of the 1,916 cells the specialist labelled: 97% of circular, 97% of elongated and 95% of other.
  It was developed on these same photos, so expect less on new ones.
- **What counts as sickled:** the dataset's `elongated` class. `circular` and `other` count as not
  sickled. Cells cut by the photo edge and clumps that will not separate are left out.
- **Splitting:** `cache/cells.csv` puts five neighbouring photos in each `group`, and a group never
  spans training and testing. A person should correct `group` before training, and can add a `keep`
  column (1 or 0) to leave cells out.
- **The range beside a percentage** comes from redrawing whole photos. For a single photo it covers
  only the luck of which cells were in view, not the model's mistakes.

### Datasets checked for step 2

| Dataset | Label on each cell | Patient grouping | Licence |
|---|---|---|---|
| [erythrocytesIDB](https://zenodo.org/records/18299474) (used) | circular, elongated, other | none given | CC BY-NC-ND 4.0 |
| [erythroSight](https://www.frdr-dfdr.ca/repo/dataset/ca7ef0f8-28c2-4c3c-9f7c-3a30a8aac5f2) | outlines and measurements only; the diagnosis is per participant. Unstained | 138 participants; the authors split by participant | CC BY 4.0 |
| [Elsafty et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11220077/) | 9 shapes, none sickled | 25 slides, one patient each | CC BY 4.0 |
| [Chula RBC-12](https://github.com/Chula-PIC-Lab/Chula-RBC-12-Dataset) | 13 types, none sickled | none given | none stated in its README |

## Smear school: learn by building it

[Smear school](smear_school/README.md) is an interactive course, built for this project, that teaches
model training on the same images. A person uses it to judge the duplicates and boxed images, and
its export feeds `crescent.train`.

## Known limits of the data

- No patient IDs. Grouping repeated views reduces leakage between training and testing, but two
  different views from one patient can still land on both sides.
- The Uganda labels are per image, not per cell.
- erythrocytesIDB is one hospital, one microscope and only patients with sickle cell disease. Its first
  19 photos look like one slide, so even the grouped split may put one patient on both sides.
- Dataset images and trained weights are not stored in this repository.
