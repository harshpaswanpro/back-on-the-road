import json
import subprocess
from pathlib import Path

import pytest
import yaml

from hub.model import RULES, compare, learn, lost, play

ROOT = Path(__file__).resolve().parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())


@pytest.fixture(scope="module")
def w():
    return learn(C)


@pytest.fixture(scope="module")
def r(w):
    return compare(C, w, 2)


def test_only_earning_hours_are_counted():
    assert lost(C, 9, 23) == 14 and lost(C, 22, 34) == 2 and lost(C, 0, 8) == 0


def test_each_step_loses_fewer_hours(r):
    assert r["early"]["lost"] < r["spare"]["lost"] < r["quick"]["lost"] <= r["order"]["lost"]


def test_early_call_in_means_fewer_stops_on_the_road(r):
    assert r["early"]["stopped"] < 0.85 * r["spare"]["stopped"]


def test_no_technician_does_two_jobs_at_once(w):
    for rule in RULES:
        by = {}
        for j in play(C, rule, 3, w):
            if "start" in j:
                by.setdefault(j["tech"], []).append((j["start"], j["done"]))
        assert len(by) == C["technicians"]
        for v in by.values():
            v.sort()
            assert all(a[1] <= b[0] + 1e-9 for a, b in zip(v, v[1:]))


def test_nobody_gets_a_scooter_before_reaching_the_hub(w):
    for rule in RULES:
        assert all(j["back"] >= j["ready"] for j in play(C, rule, 3, w) if "back" in j)


def test_web_page_plays_the_same_days(w):
    js = """import{play}from'./web/model.js';const[c,w]=JSON.parse(process.argv[1]);
    console.log(JSON.stringify(['order','quick','spare','early'].map(r=>play(c,r,2,w).jobs.map(j=>[j.kind,j.stop,j.back??-1,j.lost]))))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps([C, w])], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for rule, g in zip(RULES, got):
        p = play(C, rule, 2, w)
        assert len(p) == len(g)
        for a, b in zip(p, g):
            assert a["kind"] == b[0] and [a["stop"], a.get("back", -1), a["lost"]] == pytest.approx(b[1:], abs=1e-6)
