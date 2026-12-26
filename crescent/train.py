"""Train MobileNetV2 to flag smear images that contain sickled cells, and test it on held-out folds."""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from sklearn.metrics import balanced_accuracy_score, confusion_matrix, f1_score, roc_auc_score
from torch import nn
from torchvision.models import MobileNet_V2_Weights, mobilenet_v2

from .splits import folds

MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)


def to_tensor(batch, size):
    """uint8 BGR images to normalised RGB tensors."""
    x = torch.from_numpy(np.ascontiguousarray(batch[..., ::-1])).permute(0, 3, 1, 2).float() / 255
    x = nn.functional.interpolate(x, size=(size, size), mode="area")
    return (x - MEAN) / STD


def augment(x):
    """Flips, quarter turns, and brightness, contrast and colour-cast changes."""
    x = torch.rot90(x, int(torch.randint(4, ())), (2, 3))
    if torch.rand(()) < 0.5:
        x = x.flip(3)
    n = len(x)
    gain = 1 + 0.4 * (torch.rand(n, 1, 1, 1) - 0.5)
    cast = 0.6 * (torch.rand(n, 3, 1, 1) - 0.5)
    return x * gain + cast


def build(pretrained=True):
    model = mobilenet_v2(weights=MobileNet_V2_Weights.IMAGENET1K_V1 if pretrained else None)
    model.classifier[1] = nn.Linear(model.last_channel, 1)
    return model


@torch.no_grad()
def predict(model, images, rows, size, batch=16):
    model.eval()
    out = [torch.sigmoid(model(to_tensor(images[rows[i:i + batch]], size))[:, 0])
           for i in range(0, len(rows), batch)]
    return torch.cat(out).numpy()


def scores(y, p, threshold=0.5):
    hit = (p >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, hit, labels=[0, 1]).ravel()
    return dict(auc=roc_auc_score(y, p), balanced_accuracy=balanced_accuracy_score(y, hit),
                macro_f1=f1_score(y, hit, average="macro"), sensitivity=tp / (tp + fn),
                specificity=tn / (tn + fp), tn=int(tn), fp=int(fp), fn=int(fn), tp=int(tp))


def fit(images, y, train, val, size, epochs, lr, batch=16, pretrained=True):
    """Train on one fold and keep the weights from the epoch with the best validation AUC."""
    model = build(pretrained)
    weight = torch.tensor((y[train] == 0).sum() / (y[train] == 1).sum(), dtype=torch.float32)
    loss_fn = nn.BCEWithLogitsLoss(pos_weight=weight)  # balances the classes in training only
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-2)
    steps = epochs * -(-len(train) // batch)
    schedule = torch.optim.lr_scheduler.OneCycleLR(opt, lr, total_steps=steps)
    best, state, history = -1.0, None, []
    for epoch in range(epochs):
        model.train()
        order, total = np.random.permutation(train), 0.0
        for i in range(0, len(order), batch):
            rows = order[i:i + batch]
            x = augment(to_tensor(images[rows], size))
            loss = loss_fn(model(x)[:, 0], torch.tensor(y[rows], dtype=torch.float32))
            opt.zero_grad()
            loss.backward()
            opt.step()
            schedule.step()
            total += loss.item() * len(rows)
        auc = roc_auc_score(y[val], predict(model, images, val, size))
        history.append(dict(epoch=epoch + 1, train_loss=total / len(train), val_auc=auc))
        print(f"  epoch {epoch + 1}: loss {total / len(train):.3f}, validation AUC {auc:.3f}",
              flush=True)
        if auc > best:
            best = auc
            state = {k: v.clone() for k, v in model.state_dict().items()}
    model.load_state_dict(state)
    return model, history


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache", default="cache")
    ap.add_argument("--out", default="runs/baseline")
    ap.add_argument("--size", type=int, default=448)
    ap.add_argument("--epochs", type=int, default=8)
    ap.add_argument("--lr", type=float, default=5e-4)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(f"{a.cache}/index.csv")
    if "keep" in df:  # filled in when a person has reviewed the duplicates
        df = df[df.keep == 1]
    images = np.load(f"{a.cache}/discs.npy", mmap_mode="r")
    row_ids = df.index.to_numpy()
    y = np.zeros(len(images), int)
    y[row_ids] = df.label
    results = []
    for k, (train, val, test) in enumerate(folds(df, seed=a.seed)):
        torch.manual_seed(a.seed + k)
        np.random.seed(a.seed + k)
        print(f"fold {k + 1}: {len(train)} train, {len(val)} validation, {len(test)} test")
        train, val, test = row_ids[train], row_ids[val], row_ids[test]
        model, history = fit(images, y, train, val, a.size, a.epochs, a.lr)
        p = predict(model, images, test, a.size)
        torch.save(model.state_dict(), out / f"fold{k + 1}.pt")
        pd.DataFrame(dict(row=test, path=df.path[test], label=y[test], score=p)).to_csv(
            out / f"fold{k + 1}_predictions.csv", index=False)
        results.append(dict(scores(y[test], p), history=history))
    (out / "results.json").write_text(json.dumps(results, indent=2))
    table = pd.DataFrame(results).drop(columns="history")
    print(table.agg(["mean", "std"]).T.round(3).to_string())


if __name__ == "__main__":
    main()
