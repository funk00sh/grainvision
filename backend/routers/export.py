from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import io

from backend.core.session import get_session
from backend.services.export_service import generate_csv, generate_mask, generate_overlay

router = APIRouter()


@router.get("/export/{image_id}/csv")
async def export_csv(image_id: str):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    grains = session.get("grains", [])
    csv_str = generate_csv(grains, session.get("px_per_unit", 1.0))

    return StreamingResponse(
        io.StringIO(csv_str),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=grains_{image_id}.csv"},
    )


@router.get("/export/{image_id}/mask")
async def export_mask(image_id: str):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    grains = session.get("grains", [])
    image = session["image"]
    mask_bytes = generate_mask(grains, image.shape)

    return StreamingResponse(
        io.BytesIO(mask_bytes),
        media_type="image/png",
        headers={"Content-Disposition": f"attachment; filename=mask_{image_id}.png"},
    )


@router.get("/export/{image_id}/overlay")
async def export_overlay(image_id: str):
    session = get_session(image_id)
    if not session:
        raise HTTPException(404, "Image not found")

    grains = session.get("grains", [])
    image = session["image"]
    overlay_bytes = generate_overlay(image, grains, session.get("px_per_unit", 1.0))

    return StreamingResponse(
        io.BytesIO(overlay_bytes),
        media_type="image/png",
        headers={"Content-Disposition": f"attachment; filename=overlay_{image_id}.png"},
    )
