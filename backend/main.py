import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from backend.core.config import UPLOADS_DIR
from backend.core.session import get_session
from backend.routers import upload, segment, grains, scale, export

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load models at startup
    logger.info("Loading models...")
    try:
        from backend.services.model_service import load_models
        load_models()
        logger.info("Models loaded successfully.")
    except Exception as e:
        logger.warning(f"Model loading failed (app will run but segmentation won't work): {e}")
    yield
    logger.info("Shutting down.")


app = FastAPI(
    title="GrainVision API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(upload.router, prefix="/api")
app.include_router(segment.router, prefix="/api")
app.include_router(grains.router, prefix="/api")
app.include_router(scale.router, prefix="/api")
app.include_router(export.router, prefix="/api")


@app.get("/api/health")
async def health():
    from backend.services import model_service
    return {
        "status": "ok",
        "models_loaded": model_service.get_unet() is not None and model_service.get_sam() is not None,
        "device": model_service.get_device_name(),
        "cellpose_available": model_service.is_cellpose_available(),
    }


@app.get("/api/images/{image_id}")
async def get_image(image_id: str):
    session = get_session(image_id)
    if not session:
        raise HTTPException(status_code=404, detail="Image not found")
    image_path = Path(session["image_path"])
    if not image_path.exists():
        raise HTTPException(status_code=404, detail="Image file not found on disk")

    suffix = image_path.suffix.lower()
    media_types = {
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".tiff": "image/tiff", ".tif": "image/tiff",
    }
    media_type = media_types.get(suffix, "image/png")

    return FileResponse(str(image_path), media_type=media_type)
