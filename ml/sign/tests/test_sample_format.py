"""Checks the Python reader against the file written by scripts/sign/sampleFormat.test.ts.

Run: npm run test:sign, then from ml/sign: python3 -m tests.test_sample_format
"""
import json
from pathlib import Path

import numpy as np

from sign_ml.sample_format import read_sample

here = Path(__file__).parent
s = read_sample(here / "sample_fixture.sgn.gz")
exp = json.loads((here / "sample_fixture.json").read_text())
assert (s.spec_version, s.frame_dim) == (exp["specVersion"], exp["frameDim"])
assert abs(s.aspect - exp["aspect"]) < 1e-6
assert np.allclose(s.timestamps, np.array(exp["timestamps"], dtype=np.float32))
want = np.array([[np.nan if v is None else v for v in f] for f in exp["frames"]], dtype=np.float32)
assert s.frames.shape == want.shape
assert np.array_equal(np.isnan(s.frames), np.isnan(want))
assert np.array_equal(np.nan_to_num(s.frames), np.nan_to_num(want))
print(f"ok: {s.frames.shape[0]} frames × {s.frame_dim}, NaN={int(np.isnan(s.frames).sum())}")
