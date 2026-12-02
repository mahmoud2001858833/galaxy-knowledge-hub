"""Landmark features for sign recognition.

Must stay numerically identical to src/features/sign-language/landmarks/features.ts
(checked by scripts/sign/parity.test.ts against tests/parity_fixture.json).
Both read the same featureSpec.json.

Frame layout, 3 values (x, y, z) per point:
    [left hand 21][right hand 21][pose subset][face subset]
Missing points are NaN; x and z are multiplied by the frame aspect ratio (width / height).
Pose depth is 0 when SPEC["poseDepth"] is false (MediaPipe pose z is coarse).
A raw frame is a dict with optional "leftHand", "rightHand", "pose", "face" lists of
{"x", "y", "z"} points (or objects with .x/.y/.z, e.g. MediaPipe landmarks).
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np

SPEC_PATH = Path(__file__).resolve().parents[3] / "src/features/sign-language/landmarks/featureSpec.json"
SPEC = json.loads(SPEC_PATH.read_text())

FEATURE_SPEC_VERSION: int = SPEC["version"]
HAND = SPEC["handPoints"]
POSE_AT = HAND * 2
FACE_AT = POSE_AT + len(SPEC["pose"])
NUM_POINTS = FACE_AT + len(SPEC["face"])
FRAME_DIM = NUM_POINTS * 3


def _xyz(p):
    if isinstance(p, dict):
        return p["x"], p["y"], p.get("z") or 0.0
    return p.x, p.y, getattr(p, "z", 0.0) or 0.0


def pack_frame(raw: dict, aspect: float) -> np.ndarray:
    """One detection → (NUM_POINTS, 3) float32 array, NaN where a part was not detected."""
    out = np.full((NUM_POINTS, 3), np.nan, dtype=np.float32)

    def put(point: int, p) -> None:
        if p is None:
            return
        x, y, z = _xyz(p)
        # float64 math, one rounding to float32 on store (same as the TypeScript Float32Array).
        out[point] = (float(x) * aspect, float(y), float(z) * aspect)

    for key, at in (("leftHand", 0), ("rightHand", HAND)):
        pts = raw.get(key)
        if pts is not None and len(pts) == HAND:
            for i in range(HAND):
                put(at + i, pts[i])
    if raw.get("pose"):
        for i, idx in enumerate(SPEC["pose"]):
            put(POSE_AT + i, raw["pose"][idx])
        if not SPEC["poseDepth"]:
            out[POSE_AT:FACE_AT, 2] = 0.0
    if raw.get("face"):
        for i, idx in enumerate(SPEC["face"]):
            put(FACE_AT + i, raw["face"][idx])
    return out


def sequence_anchor(frames: np.ndarray) -> tuple[float, float, float]:
    """(cx, cy, scale) for a (T, NUM_POINTS, 3) window: median shoulder midpoint and width.

    Falls back to the mean of visible points and SPEC["defaultScale"].
    """
    ls, rs = (POSE_AT + SPEC["pose"].index(i) for i in SPEC["shoulders"])
    a, b = frames[:, ls, :2].astype(np.float64), frames[:, rs, :2].astype(np.float64)
    ok = ~(np.isnan(a).any(1) | np.isnan(b).any(1))
    w = np.hypot(a[:, 0] - b[:, 0], a[:, 1] - b[:, 1])
    ok &= np.nan_to_num(w, nan=0.0) >= SPEC["minScale"]
    if ok.any():
        mid = (a[ok] + b[ok]) / 2
        return float(np.median(mid[:, 0])), float(np.median(mid[:, 1])), float(np.median(w[ok]))
    xy = frames[..., :2].reshape(-1, 2).astype(np.float64)
    xy = xy[~np.isnan(xy).any(1)]
    if len(xy):
        return float(xy[:, 0].mean()), float(xy[:, 1].mean()), SPEC["defaultScale"]
    return 0.0, 0.0, SPEC["defaultScale"]


def normalize_sequence(frames: np.ndarray, anchor: tuple[float, float, float] | None = None) -> np.ndarray:
    """Centers on the shoulders and divides by shoulder width. NaN stays NaN."""
    cx, cy, scale = anchor or sequence_anchor(frames)
    f = frames.astype(np.float64)
    out = np.empty_like(f)
    out[..., 0] = (f[..., 0] - cx) / scale
    out[..., 1] = (f[..., 1] - cy) / scale
    out[..., 2] = f[..., 2] / scale
    return out.astype(np.float32)


def normalize_hand_shape(frame: np.ndarray, hand: str) -> np.ndarray | None:
    """One hand alone (fingerspelling): wrist at origin, scaled by wrist→middle-finger-base."""
    at = 0 if hand == "left" else HAND
    a, b = SPEC["handScale"]
    pts = frame[at:at + HAND].astype(np.float64)
    w, m = pts[a], pts[b]
    if np.isnan(w).any() or np.isnan(m[:2]).any():
        return None
    s = float(np.hypot(m[0] - w[0], m[1] - w[1]))
    if s < SPEC["minScale"]:
        return None
    return ((pts - w) / s).astype(np.float32)


def _mirror_perm() -> np.ndarray:
    perm = np.arange(NUM_POINTS)
    perm[:HAND], perm[HAND:2 * HAND] = np.arange(HAND, 2 * HAND), np.arange(HAND)
    for base, lst, pairs in ((POSE_AT, SPEC["pose"], SPEC["posePairs"]), (FACE_AT, SPEC["face"], SPEC["facePairs"])):
        for x, y in pairs:
            if x in lst and y in lst:
                ia, ib = lst.index(x), lst.index(y)
                perm[base + ia], perm[base + ib] = base + ib, base + ia
    return perm


MIRROR_PERM = _mirror_perm()


def mirror_frame(frame: np.ndarray) -> np.ndarray:
    """Mirrors normalized frame(s) (..., NUM_POINTS, 3): negate x and swap body sides."""
    out = frame[..., MIRROR_PERM, :].copy()
    out[..., 0] = -out[..., 0]
    return out


def fill_missing(frame: np.ndarray, value: float = 0.0) -> np.ndarray:
    return np.nan_to_num(frame, nan=value)
