import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Optional

import numpy as np
import segmenteverygrain as seg
import segmenteverygrain.interactions as si
from sam2.sam2_image_predictor import SAM2ImagePredictor

from backend.core.session import get_session, update_session
from backend.services import model_service
from backend.utils.polygon_utils import masks_to_grains

logger = logging.getLogger(__name__)
_executor = ThreadPoolExecutor(max_workers=1)


def _run_segmentation(image_id: str, min_area: float, patch_size: int, overlap: int, remove_edge_grains: bool):
    session = get_session(image_id)
    if not session:
        return

    try:
        image_path = session["image_path"]
        image = session["image"]

        update_session(image_id, {
            "progress": {"stage": "unet", "current": 0, "total": 0, "message": "Running U-Net first pass..."}
        })

        unet = model_service.get_unet()
        sam = model_service.get_sam()

        # Run full segmentation pipeline
        update_session(image_id, {
            "progress": {"stage": "segmenting", "current": 0, "total": 0, "message": "Segmenting grains (U-Net + SAM)..."}
        })

        all_grains, image_pred, all_coords = seg.predict_large_image(
            image_path, unet, sam,
            min_area=min_area,
            patch_size=patch_size,
            overlap=overlap,
            remove_edge_grains=remove_edge_grains,
        )

        grain_count = len(all_grains)
        logger.info(f"Found {grain_count} grains for image {image_id}")

        update_session(image_id, {
            "progress": {"stage": "measuring", "current": 0, "total": grain_count, "message": "Converting to grain objects..."}
        })

        # Convert Shapely polygons to Grain objects
        grains = si.polygons_to_grains(all_grains, image=image)

        update_session(image_id, {
            "progress": {"stage": "measuring", "current": 0, "total": grain_count, "message": "Measuring grain properties..."}
        })

        for i, g in enumerate(grains):
            try:
                g.measure()
            except Exception as e:
                logger.warning(f"Failed to measure grain {i}: {e}")
            if i % 10 == 0:
                update_session(image_id, {
                    "progress": {"stage": "measuring", "current": i + 1, "total": grain_count, "message": f"Measuring grain {i + 1}/{grain_count}..."}
                })

        # Set up SAM predictor for interactive editing
        update_session(image_id, {
            "progress": {"stage": "finalizing", "current": 0, "total": 0, "message": "Preparing interactive editor..."}
        })

        predictor = SAM2ImagePredictor(model_service.get_sam())
        predictor.set_image(image)

        update_session(image_id, {
            "all_grains": all_grains,
            "grains": grains,
            "image_pred": image_pred,
            "predictor": predictor,
            "progress": {"stage": "complete", "current": grain_count, "total": grain_count, "message": f"Segmentation complete. Found {grain_count} grains."},
        })

    except Exception as e:
        logger.exception(f"Segmentation failed for {image_id}")
        update_session(image_id, {
            "progress": {"stage": "error", "current": 0, "total": 0, "message": str(e)}
        })


def _run_cellpose_segmentation(
    image_id: str,
    min_area: float,
    cellpose_diameter: Optional[float],
    remove_edge_grains: bool,
):
    """Run Cellpose segmentation pipeline for grayscale CT images."""
    session = get_session(image_id)
    if not session:
        return

    try:
        image = session["image"]

        # Stage 1: Load Cellpose model
        update_session(image_id, {
            "progress": {"stage": "loading_model", "current": 0, "total": 0, "message": "Loading Cellpose model..."}
        })

        device_name = model_service.get_device_name()
        use_gpu = "cuda" in device_name
        cellpose_model = model_service.get_cellpose(gpu=use_gpu)

        # Stage 2: Run Cellpose
        update_session(image_id, {
            "progress": {"stage": "cellpose", "current": 0, "total": 0, "message": "Running Cellpose segmentation..."}
        })

        # Convert to grayscale if needed
        if image.ndim == 3:
            gray = np.mean(image, axis=2).astype(np.uint8)
        else:
            gray = image

        masks, flows, styles = cellpose_model.eval(
            gray,
            diameter=cellpose_diameter,
            channels=[0, 0],  # grayscale
            min_size=max(int(min_area ** 0.5), 15),  # min_size is in pixels (side length)
        )

        num_labels = len(np.unique(masks)) - 1  # subtract background
        logger.info(f"Cellpose found {num_labels} masks for image {image_id}")

        # Stage 3: Convert masks to Grain objects
        update_session(image_id, {
            "progress": {"stage": "converting", "current": 0, "total": num_labels, "message": "Converting masks to grain objects..."}
        })

        grains = masks_to_grains(
            masks, image,
            min_area=min_area,
            remove_edge_grains=remove_edge_grains,
        )

        grain_count = len(grains)
        logger.info(f"Converted to {grain_count} grains for image {image_id}")

        # Stage 4: Measure grain properties
        update_session(image_id, {
            "progress": {"stage": "measuring", "current": 0, "total": grain_count, "message": "Measuring grain properties..."}
        })

        for i, g in enumerate(grains):
            try:
                g.measure()
            except Exception as e:
                logger.warning(f"Failed to measure grain {i}: {e}")
            if i % 10 == 0:
                update_session(image_id, {
                    "progress": {"stage": "measuring", "current": i + 1, "total": grain_count, "message": f"Measuring grain {i + 1}/{grain_count}..."}
                })

        # Stage 5: Set up SAM predictor for interactive editing
        update_session(image_id, {
            "progress": {"stage": "finalizing", "current": 0, "total": 0, "message": "Preparing interactive editor..."}
        })

        predictor = SAM2ImagePredictor(model_service.get_sam())
        # SAM needs RGB image
        if image.ndim == 2:
            sam_image = np.stack([image] * 3, axis=-1)
        else:
            sam_image = image
        predictor.set_image(sam_image)

        update_session(image_id, {
            "grains": grains,
            "predictor": predictor,
            "progress": {"stage": "complete", "current": grain_count, "total": grain_count, "message": f"Segmentation complete. Found {grain_count} grains."},
        })

    except Exception as e:
        logger.exception(f"Cellpose segmentation failed for {image_id}")
        update_session(image_id, {
            "progress": {"stage": "error", "current": 0, "total": 0, "message": str(e)}
        })


def start_segmentation(
    image_id: str,
    method: str = "seg",
    min_area: float = 400.0,
    patch_size: int = 2000,
    overlap: int = 200,
    remove_edge_grains: bool = False,
    cellpose_diameter: Optional[float] = None,
):
    if method == "cellpose":
        _executor.submit(
            _run_cellpose_segmentation,
            image_id, min_area, cellpose_diameter, remove_edge_grains,
        )
    else:
        _executor.submit(
            _run_segmentation,
            image_id, min_area, patch_size, overlap, remove_edge_grains,
        )
