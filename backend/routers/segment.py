import asyncio
import json

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from backend.core.session import get_session
from backend.models.schemas import SegmentRequest, SegmentationResult, GrainFeature, GrainProperties
from backend.services.segmentation_service import start_segmentation
from backend.utils.polygon_utils import grains_to_features

router = APIRouter()


@router.post("/segment/{image_id}")
async def run_segmentation(image_id: str, params: SegmentRequest = SegmentRequest()):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    in_progress_stages = (
        "segmenting", "unet", "measuring", "finalizing",
        "loading_model", "cellpose", "converting",
    )
    if session.get("progress", {}).get("stage") in in_progress_stages:
        raise HTTPException(409, "Segmentation already in progress")

    start_segmentation(
        image_id,
        method=params.method,
        min_area=params.min_area,
        patch_size=params.patch_size,
        overlap=params.overlap,
        remove_edge_grains=params.remove_edge_grains,
        cellpose_diameter=params.cellpose_diameter,
    )

    return {"status": "started", "image_id": image_id}


@router.get("/segment/{image_id}/progress")
async def segmentation_progress(image_id: str):
    async def event_generator():
        while True:
            session = get_session(image_id)
            if not session:
                yield {"event": "error", "data": json.dumps({"stage": "error", "message": "Session not found"})}
                break

            progress = session.get("progress", {})
            yield {"event": "progress", "data": json.dumps(progress)}

            if progress.get("stage") in ("complete", "error"):
                break

            await asyncio.sleep(0.5)

    return EventSourceResponse(event_generator())


@router.get("/segment/{image_id}/result", response_model=SegmentationResult)
async def get_result(image_id: str):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    if session.get("progress", {}).get("stage") != "complete":
        raise HTTPException(400, "Segmentation not complete")

    grains = session.get("grains", [])
    features = grains_to_features(grains, session.get("px_per_unit", 1.0))

    grain_features = []
    for f in features:
        grain_features.append(GrainFeature(
            id=f["id"],
            coordinates=f["coordinates"],
            properties=GrainProperties(**f["properties"]),
        ))

    return SegmentationResult(
        image_id=image_id,
        grain_count=len(grain_features),
        grains=grain_features,
    )
