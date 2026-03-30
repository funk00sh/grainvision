import logging
from backend.core.config import UNET_MODEL, SAM_CHECKPOINT, SAM_CONFIG, get_device

logger = logging.getLogger(__name__)

_unet = None
_sam = None
_device = None
_cellpose_model = None


def load_models():
    global _unet, _sam, _device
    _device = get_device()
    logger.info(f"Using device: {_device}")

    # Load U-Net
    logger.info("Loading U-Net model...")
    import keras
    import segmenteverygrain as seg
    _unet = keras.saving.load_model(
        UNET_MODEL,
        custom_objects={"weighted_crossentropy": seg.weighted_crossentropy},
    )
    logger.info("U-Net loaded.")

    # Load SAM 2.1
    logger.info("Loading SAM 2.1 model...")
    from sam2.build_sam import build_sam2
    _sam = build_sam2(SAM_CONFIG, SAM_CHECKPOINT, device=_device)
    logger.info("SAM 2.1 loaded.")


def get_unet():
    return _unet


def get_sam():
    return _sam


def get_device_name() -> str:
    return _device or "cpu"


def get_cellpose(gpu: bool = True):
    """Lazy-load Cellpose model (CellposeModel with cpsam) on first call.
    Cellpose 4.x only supports the 'cpsam' pretrained model."""
    global _cellpose_model
    if _cellpose_model is not None:
        return _cellpose_model

    try:
        from cellpose.models import CellposeModel
    except ImportError as e:
        raise RuntimeError(
            "Cellpose is not installed. Install it with: pip install cellpose"
        ) from e

    logger.info("Loading Cellpose model (cpsam)...")
    _cellpose_model = CellposeModel(gpu=gpu, pretrained_model="cpsam")
    logger.info("Cellpose model loaded.")
    return _cellpose_model


def is_cellpose_available() -> bool:
    """Check if cellpose package is importable."""
    try:
        import cellpose  # noqa: F401
        return True
    except ImportError:
        return False
