# Smear school

A hands-on course that teaches machine learning by building a real image classifier in the
browser. You clean a public set of blood smear photos, split them fairly, train a model to flag
sickled cells, then study its mistakes. It needs no GPU, account or server-side code.

![Lesson 2: a line separating two groups of made-up dots, with the loss falling after each step](lesson-2.png)

## Why it exists

C.R.E.S.C.E.N.T. depends on human decisions about its data: which photos are duplicates, which
have the answer drawn on them, and which labels contradict each other. Smear school is the tool for
making those decisions, and it explains why each one matters. The reviewed list it exports is what
the project's training code uses.

## What it covers

| Lesson | You do | Idea |
|---|---|---|
| 1 and 2 | Move a model's weights by hand, then let gradient descent do it | Weights, loss, learning rate |
| 3 | Label 24 photos yourself | Label quality |
| 4 | Find photos with annotation boxes drawn on them | Label leakage |
| 5 | Lay suspected duplicates over each other and judge them | Duplicates |
| 6 | Compare a random split with a grouped one | Train/test leakage |
| 7 | Train the last layer and compare runs | Transfer learning, overfitting |
| 8 | Open the sealed test, move the threshold, run cross-validation | Sensitivity, specificity, AUC |
| 9 | Export the reviewed list and read the training code | Fine-tuning |

## How it works

- **Lessons.** Each one defines its new words before using them, then gives a worked example, an
  activity and three questions that explain every answer. The text is in `site/lessons.js`. It was
  drafted with Gemini from a written brief, then checked against the site and corrected.
- **Duplicates.** `crescent.dedupe` matches ORB keypoints and fits a shift, turn and scale with
  RANSAC. The site uses that fit to line the two photos up, so a person can fade between them.
  Judging one pair answers any others that follow from it.
- **Training.** A pretrained MobileNetV2 turns each photo into 1,280 numbers ahead of time. The
  browser trains a logistic regression on them in plain JavaScript, with mini-batches, weight decay
  and class balancing.
- **Leakage check.** Lesson 8 runs five-fold cross-validation three ways: with duplicates kept
  together, with photos shuffled freely, and with only average colours as input. The last shows how
  much the model could score without looking at cell shape.

## Run it

**Online:** https://okyereasante08-afk.github.io/C.R.E.S.C.E.N.T/

The website includes the photos. `.github/workflows/pages.yml` fetches the dataset from Kaggle,
prepares it and publishes the result, so the photos are not stored in this repository.

**On your computer:** without the photos, lessons 1 and 2 still work:

```
python -m http.server -d smear_school/site
```

To build the photo files for the other lessons, unzip the
[Sickle Cell Disease Dataset](https://www.kaggle.com/datasets/florencetushabe/sickle-cell-disease-dataset)
(Florence Tushabe and colleagues, Uganda; Open Database License) to `data/uganda`, then run these
from the repository root:

```
pip install -r requirements.txt
python -m crescent.data data/uganda
python -m crescent.dedupe
python -m smear_school.build data/uganda
```

After you export `reviewed_images.csv` from lesson 9:

```
python -m smear_school.apply_review reviewed_images.csv
python -m crescent.train
```

## Limits

- Browser scores come from the last layer only. They are not the project's baseline result, which
  has not been measured yet.
- The dataset has no patient IDs, so photos of one patient may fall on both sides of a split.
  Scores are likely to be optimistic.
- This is a learning tool. It must not be used for diagnosis.
