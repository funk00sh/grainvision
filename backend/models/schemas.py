from pydantic import BaseModel
from typing import Literal, Optional


class UploadResponse(BaseModel):
    image_id: str
    width: int
    height: int
    image_url: str


class SegmentRequest(BaseModel):
    method: Literal["seg", "cellpose"] = "seg"
    min_area: float = 400.0
    patch_size: int = 2000
    overlap: int = 200
    remove_edge_grains: bool = False
    # Cellpose-specific params
    cellpose_diameter: Optional[float] = None  # None = auto-detect


class GrainProperties(BaseModel):
    area: float = 0.0
    centroid_x: float = 0.0
    centroid_y: float = 0.0
    major_axis_length: float = 0.0
    minor_axis_length: float = 0.0
    orientation: float = 0.0
    perimeter: float = 0.0
    aspect_ratio: float = 0.0
    circularity: float = 0.0


class GrainFeature(BaseModel):
    id: int
    coordinates: list[list[float]]
    properties: GrainProperties


class SegmentationResult(BaseModel):
    image_id: str
    grain_count: int
    grains: list[GrainFeature]


class ProgressEvent(BaseModel):
    stage: str
    current: int = 0
    total: int = 0
    message: str = ""


class DeleteRequest(BaseModel):
    grain_ids: list[int]


class AddGrainRequest(BaseModel):
    points: list[list[float]]  # [[x1,y1], [x2,y2], ...] positive points
    negative_points: list[list[float]] = []  # optional negative points


class MergeRequest(BaseModel):
    grain_ids: list[int]


class ScaleRequest(BaseModel):
    pixel_length: float
    real_length: float
    unit: str = "mm"
