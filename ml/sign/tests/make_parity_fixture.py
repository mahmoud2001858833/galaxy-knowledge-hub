"""Writes tests/parity_fixture.json: deterministic raw frames plus the Python outputs.

scripts/sign/parity.test.ts runs the TypeScript code on the same inputs and compares.
Run from ml/sign:  python3 -m tests.make_parity_fixture
"""
import json
from pathlib import Path

import numpy as np

from sign_ml import features as F

rng = np.random.default_rng(7)


def pts(n, cx, cy, spread):
    return [{"x": round(float(cx + rng.normal(0, spread)), 4), "y": round(float(cy + rng.normal(0, spread)), 4),
             "z": round(float(rng.normal(0, 0.05)), 4)} for _ in range(n)]


def frame(**drop):
    raw = {
        "leftHand": pts(21, 0.65, 0.6, 0.04),
        "rightHand": pts(21, 0.35, 0.6, 0.04),
        "pose": pts(33, 0.5, 0.55, 0.15),
        "face": pts(478, 0.5, 0.3, 0.05),
    }
    raw["pose"][11] = {"x": 0.62, "y": 0.5, "z": 0.0}
    raw["pose"][12] = {"x": 0.38, "y": 0.5, "z": 0.0}
    for k, v in drop.items():
        if v:
            raw[k] = None
    return raw


cases = [
    {"name": "full", "aspect": 4 / 3, "raws": [frame() for _ in range(4)]},
    {"name": "missing-parts", "aspect": 16 / 9,
     "raws": [frame(leftHand=True), frame(face=True), frame(pose=True), frame(rightHand=True)]},
    {"name": "no-pose", "aspect": 1.0, "raws": [frame(pose=True), frame(pose=True, face=True)]},
]


def enc(a):
    return None if a is None else [None if np.isnan(v) else float(v) for v in np.asarray(a, dtype=np.float32).ravel()]


for c in cases:
    packed = np.stack([F.pack_frame(r, c["aspect"]) for r in c["raws"]])
    norm = F.normalize_sequence(packed)
    c["expected"] = {
        "packed": [enc(f) for f in packed],
        "anchor": list(F.sequence_anchor(packed)),
        "normalized": [enc(f) for f in norm],
        "mirrored": [enc(F.mirror_frame(f)) for f in norm],
        "handLeft": [enc(F.normalize_hand_shape(f, "left")) for f in packed],
        "handRight": [enc(F.normalize_hand_shape(f, "right")) for f in packed],
    }

out = Path(__file__).with_name("parity_fixture.json")
out.write_text(json.dumps({"specVersion": F.FEATURE_SPEC_VERSION, "frameDim": F.FRAME_DIM, "cases": cases}))
print(f"wrote {out} ({out.stat().st_size // 1024} KB)")
