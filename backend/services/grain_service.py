import logging
import numpy as np
import segmenteverygrain as seg
import segmenteverygrain.interactions as si
from shapely.geometry import Polygon
from shapely.ops import unary_union

from backend.utils.polygon_utils import grains_to_features

logger = logging.getLogger(__name__)


def add_grain_with_points(session: dict, points: list[list[float]],
                          negative_points: list[list[float]] = None) -> dict | None:
    """Add a grain using one or more SAM point prompts.
    points: list of [x,y] positive points (on the grain)
    negative_points: list of [x,y] negative points (on the background)
    """
    predictor = session.get("predictor")
    image = session["image"]

    if predictor is None:
        return None

    try:
        input_points = np.array(points)
        input_labels = np.ones(len(points), dtype=int)  # all positive

        if negative_points:
            neg = np.array(negative_points)
            input_points = np.vstack([input_points, neg])
            input_labels = np.concatenate([input_labels, np.zeros(len(negative_points), dtype=int)])

        masks, scores, logits = predictor.predict(
            point_coords=input_points,
            point_labels=input_labels,
            multimask_output=True,
        )

        # Pick best mask that isn't too large
        best_idx = None
        best_score = -1
        for idx in range(len(masks)):
            mask_ratio = np.sum(masks[idx]) / (image.shape[0] * image.shape[1])
            if mask_ratio <= 0.5 and scores[idx] > best_score:
                best_score = scores[idx]
                best_idx = idx

        if best_idx is None:
            best_idx = np.argmax(scores)

        from skimage import measure
        contours = measure.find_contours(masks[best_idx], 0.5)
        if not contours:
            return None

        # Use the largest contour
        contour = max(contours, key=len)
        sx = contour[:, 1]
        sy = contour[:, 0]
    except Exception as e:
        logger.error(f"multi_point_prompt failed: {e}")
        return None

    if len(sx) < 3:
        return None

    coords = np.column_stack((sx, sy))
    poly = Polygon(coords)
    if not poly.is_valid:
        poly = poly.buffer(0)
    if poly.is_empty or poly.area < 10:
        return None

    new_grain = si.Grain(xy=np.array(poly.exterior.xy), image=image)
    try:
        new_grain.measure()
    except Exception:
        pass

    session["grains"].append(new_grain)

    features = grains_to_features([new_grain], session.get("px_per_unit", 1.0))
    if features:
        features[0]["id"] = len(session["grains"]) - 1
        return features[0]
    return None


def delete_grains_by_ids(session: dict, grain_ids: list[int]) -> list[dict]:
    grains = session["grains"]
    for idx in sorted(grain_ids, reverse=True):
        if 0 <= idx < len(grains):
            grains.pop(idx)
    return grains_to_features(grains, session.get("px_per_unit", 1.0))


def merge_grains_by_ids(session: dict, grain_ids: list[int]) -> list[dict]:
    grains = session["grains"]
    image = session["image"]

    polys = []
    for idx in grain_ids:
        if 0 <= idx < len(grains):
            xy = np.array(grains[idx].xy)
            if xy.ndim == 2 and xy.shape[0] == 2:
                xy = xy.T
            polys.append(Polygon(xy))

    if len(polys) < 2:
        return grains_to_features(grains, session.get("px_per_unit", 1.0))

    merged = unary_union(polys)
    if merged.geom_type == "MultiPolygon":
        merged = max(merged.geoms, key=lambda p: p.area)

    # Remove old grains
    for idx in sorted(grain_ids, reverse=True):
        if 0 <= idx < len(grains):
            grains.pop(idx)

    # Add merged grain (use 2xN format consistent with polygons_to_grains)
    new_grain = si.Grain(xy=np.array(merged.exterior.xy), image=image)
    try:
        new_grain.measure()
    except Exception:
        pass
    grains.append(new_grain)

    return grains_to_features(grains, session.get("px_per_unit", 1.0))
