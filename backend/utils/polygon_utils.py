import logging
import math
import numpy as np
from shapely.geometry import Polygon

logger = logging.getLogger(__name__)


def shapely_to_coords(polygon: Polygon) -> list[list[float]]:
    coords = list(polygon.exterior.coords)
    return [[float(x), float(y)] for x, y in coords]


def coords_to_shapely(coords: list[list[float]]) -> Polygon:
    return Polygon(coords)


def compute_grain_properties(polygon: Polygon, px_per_unit: float = 1.0) -> dict:
    area_px = polygon.area
    perimeter_px = polygon.length
    centroid = polygon.centroid

    # Fit minimum rotated rectangle for axis lengths
    try:
        mrr = polygon.minimum_rotated_rectangle
        mrr_coords = list(mrr.exterior.coords)
        edge1 = math.dist(mrr_coords[0], mrr_coords[1])
        edge2 = math.dist(mrr_coords[1], mrr_coords[2])
        major = max(edge1, edge2)
        minor = min(edge1, edge2)
    except Exception:
        major = minor = 0.0

    # Orientation from minimum rotated rectangle
    try:
        mrr_coords = list(polygon.minimum_rotated_rectangle.exterior.coords)
        dx = mrr_coords[1][0] - mrr_coords[0][0]
        dy = mrr_coords[1][1] - mrr_coords[0][1]
        orientation = math.atan2(dy, dx)
    except Exception:
        orientation = 0.0

    aspect_ratio = major / minor if minor > 0 else 0.0
    circularity = (4 * math.pi * area_px) / (perimeter_px ** 2) if perimeter_px > 0 else 0.0

    # Scale conversion: px_per_unit = pixels per user-chosen unit (cm, mm, etc.)
    if px_per_unit != 1.0 and px_per_unit > 0:
        s = 1.0 / px_per_unit  # unit per pixel
        area = area_px * s * s
        perimeter = perimeter_px * s
        major_scaled = major * s
        minor_scaled = minor * s
    else:
        area = area_px
        perimeter = perimeter_px
        major_scaled = major
        minor_scaled = minor

    return {
        "area": round(area, 4),
        "centroid_x": round(float(centroid.x), 2),
        "centroid_y": round(float(centroid.y), 2),
        "major_axis_length": round(major_scaled, 4),
        "minor_axis_length": round(minor_scaled, 4),
        "orientation": round(orientation, 4),
        "perimeter": round(perimeter, 4),
        "aspect_ratio": round(aspect_ratio, 4),
        "circularity": round(circularity, 4),
    }


def _grain_xy_to_polygon(grain) -> Polygon | None:
    """Convert a Grain's xy array to a Shapely Polygon, handling 2xN vs Nx2."""
    xy = np.array(grain.xy)
    if xy.ndim == 2 and xy.shape[0] == 2:
        xy = xy.T
    poly = Polygon(xy)
    if not poly.is_valid:
        poly = poly.buffer(0)
    if poly.is_empty or poly.area == 0:
        return None
    return poly


def _props_from_grain_data(grain, poly: Polygon, px_per_unit: float) -> dict:
    """Extract properties from grain.data (set by Grain.measure()) if available,
    falling back to compute_grain_properties for geometric-only computation."""
    data = getattr(grain, "data", None)
    if data is not None and hasattr(data, "get") and len(data) > 0:
        area_px = float(data.get("area", poly.area))
        centroid_x = float(data.get("centroid-1", poly.centroid.x))
        centroid_y = float(data.get("centroid-0", poly.centroid.y))
        major = float(data.get("major_axis_length", 0))
        minor = float(data.get("minor_axis_length", 0))
        orientation = float(data.get("orientation", 0))
        perimeter_px = float(data.get("perimeter", poly.length))

        aspect_ratio = major / minor if minor > 0 else 0.0
        circularity = (4 * math.pi * area_px) / (perimeter_px ** 2) if perimeter_px > 0 else 0.0

        if px_per_unit != 1.0 and px_per_unit > 0:
            s = 1.0 / px_per_unit  # unit per pixel
            return {
                "area": round(area_px * s * s, 4),
                "centroid_x": round(centroid_x, 2),
                "centroid_y": round(centroid_y, 2),
                "major_axis_length": round(major * s, 4),
                "minor_axis_length": round(minor * s, 4),
                "orientation": round(orientation, 4),
                "perimeter": round(perimeter_px * s, 4),
                "aspect_ratio": round(aspect_ratio, 4),
                "circularity": round(circularity, 4),
            }
        else:
            return {
                "area": round(area_px, 4),
                "centroid_x": round(centroid_x, 2),
                "centroid_y": round(centroid_y, 2),
                "major_axis_length": round(major, 4),
                "minor_axis_length": round(minor, 4),
                "orientation": round(orientation, 4),
                "perimeter": round(perimeter_px, 4),
                "aspect_ratio": round(aspect_ratio, 4),
                "circularity": round(circularity, 4),
            }

    return compute_grain_properties(poly, px_per_unit)


def masks_to_grains(masks: np.ndarray, image: np.ndarray,
                    min_area: float = 100.0,
                    remove_edge_grains: bool = False) -> list:
    """Convert a Cellpose labeled mask array into a list of si.Grain objects.

    Args:
        masks: 2D integer array where each unique nonzero value is one grain.
        image: Original image (HxWxC or HxW) for Grain initialization.
        min_area: Minimum polygon area in pixels to keep.
        remove_edge_grains: If True, discard grains touching the image border.

    Returns:
        List of segmenteverygrain.interactions.Grain objects.
    """
    from skimage.measure import find_contours
    import segmenteverygrain.interactions as si

    h, w = masks.shape[:2]
    labels = np.unique(masks)
    labels = labels[labels != 0]  # skip background

    grains = []
    for label_id in labels:
        binary = (masks == label_id).astype(np.uint8)
        contours = find_contours(binary, level=0.5)
        if len(contours) == 0:
            continue

        # Take the longest contour (largest component)
        contour = max(contours, key=len)
        # contour is (N, 2) in (row, col) → convert to (x, y)
        coords_xy = contour[:, ::-1]  # swap row,col → x,y

        poly = Polygon(coords_xy)
        if not poly.is_valid:
            poly = poly.buffer(0)
        if poly.is_empty or poly.area < min_area:
            continue

        # Optionally skip grains touching image border
        if remove_edge_grains:
            minx, miny, maxx, maxy = poly.bounds
            if minx <= 1 or miny <= 1 or maxx >= w - 2 or maxy >= h - 2:
                continue

        # Create Grain object — xy as 2×N array (same format as segmenteverygrain)
        xy = np.array(poly.exterior.coords).T  # shape: (2, N)
        grain = si.Grain(xy, image)
        grains.append(grain)

    return grains


def grains_to_features(grains, px_per_unit: float = 1.0) -> list[dict]:
    features = []
    for i, grain in enumerate(grains):
        try:
            poly = _grain_xy_to_polygon(grain)
            if poly is None:
                continue
            props = _props_from_grain_data(grain, poly, px_per_unit)
            features.append({
                "id": i,
                "coordinates": shapely_to_coords(poly),
                "properties": props,
            })
        except Exception as e:
            logger.warning(f"Failed to convert grain {i}: {e}")
            continue
    return features
