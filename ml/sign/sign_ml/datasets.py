"""Registry of the datasets the plan uses, with the license decision for each.

Only entries with ``allowed_in_product=True`` may train a model that ships in the platform.
Check the license again before adding a dataset here; do not guess.
"""
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


@dataclass(frozen=True)
class Dataset:
    key: str
    task: str  # "fingerspell" | "isolated"
    language: str  # ISO 639-3 sign-language code
    license: str
    allowed_in_product: bool
    url: str
    note: str = ""

    @property
    def path(self) -> Path:
        return DATA / self.key


DATASETS = [
    Dataset("popsign_v1", "isolated", "ase", "CC BY 4.0", True,
            "https://signdata.cc.gatech.edu/view/datasets/popsign_v1_0/",
            "250 ASL signs, 47 signers, phone selfie videos. Attribution required."),
    Dataset("arasl2018", "fingerspell", "sdl", "unclear (HF mirror says CC BY 4.0)", False,
            "https://data.mendeley.com/datasets/y7pckrw6z2/1",
            "32 Arabic letters, 64x64 grayscale; confirm license and landmark detection rate first."),
    Dataset("aasl_rgb", "fingerspell", "sdl", "unverified", False,
            "https://arxiv.org/abs/2301.11932", "7,857 RGB letter images."),
    Dataset("karsl502", "isolated", "sdl", "free for researchers; ask maintainer", False,
            "https://hamzah-luqman.github.io/KArSL", "502 Saudi ArSL signs."),
    Dataset("kaggle_islr", "isolated", "ase", "Kaggle competition rules", False,
            "https://www.kaggle.com/competitions/asl-signs",
            "Same 250 signs as PopSign as MediaPipe landmarks; experiments only."),
    Dataset("jos_recorded", "isolated", "jos", "own recordings with written consent", True,
            "supabase:sign_samples", "Jordanian Sign Language, recorded in the platform tool."),
    # Excluded: WLASL (C-UDA, no commercial use), ASL Citizen (Microsoft research license).
]

BY_KEY = {d.key: d for d in DATASETS}
