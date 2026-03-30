from fastapi import APIRouter, HTTPException

from backend.core.session import get_session
from backend.models.schemas import DeleteRequest, AddGrainRequest, MergeRequest, GrainFeature, GrainProperties
from backend.services.grain_service import add_grain_with_points, delete_grains_by_ids, merge_grains_by_ids

router = APIRouter()


def _features_to_response(features: list[dict]) -> list[GrainFeature]:
    return [
        GrainFeature(
            id=f["id"],
            coordinates=f["coordinates"],
            properties=GrainProperties(**f["properties"]),
        )
        for f in features
    ]


@router.delete("/grains/{image_id}")
async def delete_grains(image_id: str, body: DeleteRequest):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    features = delete_grains_by_ids(session, body.grain_ids)
    return {"grain_count": len(features), "grains": _features_to_response(features)}


@router.post("/grains/{image_id}/add")
async def add_grain(image_id: str, body: AddGrainRequest):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    feature = add_grain_with_points(session, body.points, body.negative_points or [])
    if feature is None:
        raise HTTPException(400, "No grain detected at this location")

    return GrainFeature(
        id=feature["id"],
        coordinates=feature["coordinates"],
        properties=GrainProperties(**feature["properties"]),
    )


@router.post("/grains/{image_id}/merge")
async def merge_grains(image_id: str, body: MergeRequest):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    if len(body.grain_ids) < 2:
        raise HTTPException(400, "Need at least 2 grains to merge")

    features = merge_grains_by_ids(session, body.grain_ids)
    return {"grain_count": len(features), "grains": _features_to_response(features)}
