import os
from pathlib import Path

# Project root is grainvision/
PROJECT_ROOT = Path(__file__).parent.parent.parent
MODELS_DIR = PROJECT_ROOT / "models"
UPLOADS_DIR = PROJECT_ROOT / "backend" / "uploads"

SAM_CHECKPOINT = str(MODELS_DIR / "sam2.1_hiera_large.pt")
SAM_CONFIG = "configs/sam2.1/sam2.1_hiera_l.yaml"
UNET_MODEL = str(MODELS_DIR / "seg_model.keras")

UPLOADS_DIR.mkdir(exist_ok=True)


def get_device() -> str:
    import torch
    if torch.cuda.is_available():
        return "cuda"
    elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"
