"""Learn the score, compare the rules and write reports/, assets/ and web/data.json."""
import json
from multiprocessing import Pool
from pathlib import Path

import matplotlib
import yaml

from .model import RULES, learn, play, summary

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[2]
C = yaml.safe_load((ROOT / "config.yml").read_text())
STANDBY, TECHS = [0, 2, 5, 10, 15, 20], [2, 3, 4]


def one(a):
    w, r, k, t = a
    c = {**C, "standby": k, "technicians": t}
    rs = [summary(c, play(c, r, s, w)) for s in range(1, C["seeds"] + 1)]
    return {x: sum(y[x] for y in rs) / len(rs) for x in rs[0]}


def main():
    w = learn(C)
    todo = [(w, r, k, t) for t in TECHS for r in RULES for k in (STANDBY if r in ("spare", "early") else [0])]
    with Pool() as p:
        done = p.map(one, todo, chunksize=1)
    table = {f"{r}-{k}-{t}": v for (_, r, k, t), v in zip(todo, done)}
    (ROOT / "reports/results.json").write_text(json.dumps({"score": w, "table": table}, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": C, "score": w, "table": table, "standby": STANDBY, "techs": TECHS}))
    t = C["technicians"]
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=150)
    for r, name, col, i, dy in (("spare", "Hand over a spare", "#1f6f9c", 2, 7), ("early", "Spare, and call in early", "#b5481c", 3, -11)):
        y = [table[f"{r}-{k}-{t}"]["lost"] for k in STANDBY]
        ax.plot(STANDBY, y, color=col, lw=2.4, marker="o", ms=4)
        ax.text(STANDBY[i] + 0.4, y[i] + dy, name, color=col)
    base = table[f"order-0-{t}"]["lost"]
    ax.axhline(base, color="#777", lw=1.6, ls="--")
    ax.text(20, base + 4, "Repair in order, no spares", color="#555", ha="right")
    ax.set(ylim=(0, base * 1.2), xlabel="Spare scooters at the hub, for 1,000 riders", ylabel="Earning hours lost a day")
    ax.set_xticks(STANDBY)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(ROOT / "assets/spares.png")
    for k, v in table.items():
        print(k, {a: round(b, 1) for a, b in v.items()})


if __name__ == "__main__":
    main()
