"""One repair hub for rented scooters, and four ways to run it. web/model.js is the same model."""
import heapq
import math

import numpy as np

RULES = ["order", "quick", "spare", "early"]


class Rng:
    """mulberry32, one stream per scooter and day, so that every rule meets the same luck."""

    def __init__(self, seed):
        self.s = seed * 2654435761 & 0xFFFFFFFF

    def u(self):
        self.s = self.s + 0x6D2B79F5 & 0xFFFFFFFF
        t = (self.s ^ self.s >> 15) * (self.s | 1) & 0xFFFFFFFF
        t ^= t + ((t ^ t >> 7) * (t | 61) & 0xFFFFFFFF) & 0xFFFFFFFF
        return (t ^ t >> 14) / 4294967296

    def n(self):
        a, b = self.u(), self.u()
        return math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b)


def lost(c, a, b):
    """Earning hours between two times, in hours since day 0."""
    s, e = c["ride"]
    return sum(max(0.0, min(b, d * 24 + e) - max(a, d * 24 + s)) for d in range(int(a // 24), int(b // 24) + 1))


def open_from(c, t):
    """The first moment from t when the hub is open."""
    d, h = t // 24, t % 24
    return d * 24 + c["open"][0] if h < c["open"][0] else (d + 1) * 24 + c["open"][0] if h >= c["open"][1] else t


def play(c, rule, seed=1, w=None, watch=None):
    """Run the hub. Returns one record per stopped scooter or early call-in. watch collects the training rows."""
    spare = c["standby"] if rule in ("spare", "early") else 0
    n = c["riders"] + spare
    pace = [c["wear"][0] * math.exp(c["wear"][1] * Rng(seed * 1000003 + i).n()) for i in range(n)]
    wear = [pace[i] * 25 * Rng(seed * 2000003 + i).u() for i in range(n)]
    using, pool = set(range(c["riders"])), list(range(c["riders"], n))
    free = [0.0] * c["technicians"]
    todo, waiting, jobs, heap, k = [], [], [], [], 0
    rp = c["repair"]

    def push(t, kind, j):
        nonlocal k
        k += 1
        heapq.heappush(heap, (t, k, kind, j))

    def staff(t):
        """Give free technicians the next job."""
        while todo:
            m = min(range(len(free)), key=lambda x: (free[x], x))
            if free[m] > t or open_from(c, t) != t:
                return
            j = min(todo, key=lambda j: ((j["hours"] if rule == "quick" else 0), j["kind"] == "early", j["ready"], j["id"]))
            todo.remove(j)
            j.update(start=t, tech=m, done=t + j["hours"])
            free[m] = j["done"]
            push(j["done"], "done", j)

    def hand(t):
        """Give spare scooters to waiting riders."""
        while waiting and pool and open_from(c, t) == t:
            j, i = waiting.pop(0), pool.pop(0)
            j["back"] = t + c["handover"]
            using.add(i)

    for d in range(c["days"]):
        push(d * 24 + c["open"][0], "open", None)
        score = []
        for i in sorted(using):
            r = Rng(seed * 7919 + d * 4001 + i * 104729)
            wear[i] += pace[i]
            a, b = r.u(), r.u()
            p = min(0.6, c["fault"]["base"] * math.exp(c["fault"]["wear"] * wear[i]))
            kind = "puncture" if a < c["puncture"] else "fault" if a < c["puncture"] + p else None
            s = (wear[i] + c["signal_noise"][0] * r.n(), wear[i] + c["signal_noise"][1] * r.n())
            if watch is not None:
                watch.append((i, d, s[0], s[1], kind == "fault"))
            if kind:
                t = d * 24 + c["ride"][0] + b * (c["ride"][1] - c["ride"][0])
                far = c["rescue"][0] + r.u() * (c["rescue"][1] - c["rescue"][0])
                j = {"id": len(jobs), "i": i, "kind": kind, "stop": t, "ready": open_from(c, t + far), "hours": rp[kind] * math.exp(rp["spread"] * r.n()), "part": kind == "fault" and r.u() < c["no_part"]}
                jobs.append(j)
                push(t, "stop", j)
            elif rule == "early" and w is not None:
                score.append((w[0] + w[1] * s[0] + w[2] * s[1], i, b))
        for q, i, b in sorted(score, reverse=True)[:c["call_in"]]:
            if q > w[3]:
                t = d * 24 + 10 + b * 7
                push(t, "call", {"i": i, "kind": "early", "stop": t, "ready": t, "hours": rp["early"] * math.exp(rp["spread"] * (b - 0.5)), "part": False})
        while heap and heap[0][0] < (d + 1) * 24:
            t, _, what, j = heapq.heappop(heap)
            if what == "stop":
                using.discard(j["i"])
                push(j["ready"], "in", j)
            elif what == "call":
                if not pool or j["i"] not in using:
                    continue
                j["id"] = len(jobs)
                jobs.append(j)
                using.discard(j["i"])
                using.add(pool.pop(0))
                j["back"] = t + c["handover"]
                todo.append(j)
            elif what == "in":
                if spare:
                    waiting.append(j)
                if j["part"]:
                    j["shelf"] = t + 24 * c["part_days"]
                    push(open_from(c, j["shelf"]), "part", j)
                else:
                    todo.append(j)
            elif what == "part":
                todo.append(j)
            elif what == "done":
                wear[j["i"]] = wear[j["i"]] if j["kind"] == "puncture" else 0.0
                if spare:
                    pool.append(j["i"])
                else:
                    j["back"] = open_from(c, t)
                    using.add(j["i"])
            hand(t)
            staff(t)
    end = c["days"] * 24
    for j in jobs:
        j["lost"] = lost(c, j["stop"], min(j.get("back", end), end))
    return jobs


def summary(c, jobs):
    n = c["days"] - c["warm_up"]
    js = [j for j in jobs if j["stop"] >= c["warm_up"] * 24]
    road = [j for j in js if j["kind"] != "early"]
    return {"stopped": len(road) / n, "early": (len(js) - len(road)) / n, "lost": sum(j["lost"] for j in js) / n, "each": sum(j["lost"] for j in road) / len(road), "day": 100 * sum(j["lost"] > 6 for j in road) / len(road)}


def learn(c):
    """Logistic regression on a different run: which scooters stop with a fault in the next few days?"""
    rows = []
    play(c, "order", 101, watch=rows)
    bad = {}
    for i, d, _, _, f in rows:
        if f:
            bad.setdefault(i, []).append(d)
    X = np.array([[1, a, b] for _, _, a, b, _ in rows])
    y = np.array([any(d <= x < d + c["look_ahead"] for x in bad.get(i, ())) for i, d, _, _, _ in rows], float)
    w = np.zeros(3)
    for _ in range(30):
        p = 1 / (1 + np.exp(-X @ w))
        w += np.linalg.solve((X * (p * (1 - p))[:, None]).T @ X + 1e-3 * np.eye(3), X.T @ (y - p) - 1e-3 * w)
    return [*w.tolist(), float(np.quantile(X @ w, 0.945))]


def compare(c, w, seeds=None):
    out = {}
    for r in RULES:
        rs = [summary(c, play(c, r, s, w)) for s in range(1, (seeds or c["seeds"]) + 1)]
        out[r] = {k: sum(x[k] for x in rs) / len(rs) for k in rs[0]}
    return out
