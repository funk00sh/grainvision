import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, HTTPException

from backend.core.config import UPLOADS_DIR
from backend.core.session import create_session
from backend.models.schemas import UploadResponse
from backend.utils.image_utils import load_image_as_array

router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload_image(file: UploadFile):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(400, "File must be an image (JPG, PNG, or TIFF)")

    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(400, "Empty file")

    image_id = str(uuid.uuid4())
    filename = f"{image_id}_{file.filename}"
    save_path = UPLOADS_DIR / filename

    with open(save_path, "wb") as f:
        f.write(contents)

    image = load_image_as_array(contents)

    create_session(image_id, {
        "image": image,
        "image_path": str(save_path),
        "all_grains": [],
        "grains": [],
        "predictor": None,
        "image_pred": None,
        "px_per_unit": 1.0,
        "scale_unit": "px",
        "progress": {"stage": "idle", "current": 0, "total": 0, "message": ""},
    })

    return UploadResponse(
        image_id=image_id,
        width=image.shape[1],
        height=image.shape[0],
        image_url=f"/api/images/{image_id}",
    )
