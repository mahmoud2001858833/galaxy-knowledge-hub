"""Reader for recorded takes ("SGN1"); writer: src/features/sign-language/recorder/sampleFormat.ts."""
from __future__ import annotations

import gzip
import struct
from dataclasses import dataclass
from pathlib import Path

import numpy as np

MAGIC = b"SGN1"
HEADER = 16


@dataclass
class Sample:
    spec_version: int
    frame_dim: int
    aspect: float
    timestamps: np.ndarray  # (T,) float32, ms from the first frame
    frames: np.ndarray  # (T, frame_dim) float32, NaN = missing


def read_sample(src: bytes | str | Path) -> Sample:
    data = Path(src).read_bytes() if isinstance(src, (str, Path)) else src
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    if data[:4] != MAGIC:
        raise ValueError(f"not a sign sample (magic {data[:4]!r})")
    spec_version, frame_dim, n, aspect = struct.unpack_from("<HHIf", data, 4)
    if len(data) != HEADER + 4 * n * (1 + frame_dim):
        raise ValueError("truncated sign sample")
    body = np.frombuffer(data, dtype="<f4", offset=HEADER)
    return Sample(spec_version, frame_dim, float(aspect), body[:n].copy(), body[n:].reshape(n, frame_dim).copy())
