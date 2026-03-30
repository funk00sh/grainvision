from fastapi import APIRouter, HTTPException

from backend.core.session import get_session, update_session
from backend.models.schemas import ScaleRequest, GrainFeature, GrainProperties
from backend.utils.polygon_utils import grains_to_features

router = APIRouter()


@router.post("/scale/{image_id}")
async def set_scale(image_id: str, body: ScaleRequest):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    # Store pixels-per-unit directly (e.g. 375px / 5cm = 75 px/cm)
    # This keeps measurements in the user's chosen unit (cm, mm, etc.)
    px_per_unit = body.pixel_length / body.real_length if body.real_length > 0 else 1.0

    update_session(image_id, {"px_per_unit": px_per_unit, "scale_unit": body.unit})

    grains = session.get("grains", [])
    features = grains_to_features(grains, px_per_unit)

    grain_features = [
        GrainFeature(
            id=f["id"],
            coordinates=f["coordinates"],
            properties=GrainProperties(**f["properties"]),
        )
        for f in features
    ]

    return {
        "px_per_unit": px_per_unit,
        "unit": body.unit,
        "grain_count": len(grain_features),
        "grains": grain_features,
    }
