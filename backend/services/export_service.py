import io
import logging
import numpy as np
import pandas as pd
from PIL import Image
from shapely.geometry import Polygon
from skimage.draw import polygon as draw_polygon

from backend.utils.polygon_utils import _props_from_grain_data

logger = logging.getLogger(__name__)


def _grain_to_polygon(grain) -> Polygon | None:
    """Convert a Grain object to a Shapely Polygon, handling 2xN vs Nx2 xy arrays."""
    try:
        xy = np.array(grain.xy)
        if xy.ndim == 2 and xy.shape[0] == 2:
            xy = xy.T
        poly = Polygon(xy)
        if not poly.is_valid:
            poly = poly.buffer(0)
        if poly.is_empty or poly.area == 0:
            return None
        return poly
    except Exception as e:
        logger.warning(f"Failed to convert grain to polygon: {e}")
        return None


def generate_csv(grains, px_per_unit: float = 1.0) -> str:
    rows = []
    for i, grain in enumerate(grains):
        poly = _grain_to_polygon(grain)
        if poly is None:
            continue
        props = _props_from_grain_data(grain, poly, px_per_unit)
        props["grain_id"] = i
        rows.append(props)

    df = pd.DataFrame(rows)
    cols = ["grain_id", "area", "perimeter", "major_axis_length", "minor_axis_length",
            "aspect_ratio", "circularity", "orientation", "centroid_x", "centroid_y"]
    existing_cols = [c for c in cols if c in df.columns]
    df = df[existing_cols]

    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return buf.getvalue()


def generate_mask(grains, image_shape: tuple) -> bytes:
    mask = np.zeros(image_shape[:2], dtype=np.uint8)
    for grain in grains:
        poly = _grain_to_polygon(grain)
        if poly is None:
            continue
        coords = np.array(poly.exterior.coords)
        rr, cc = draw_polygon(coords[:, 1], coords[:, 0], shape=image_shape[:2])
        mask[rr, cc] = 255

    img = Image.fromarray(mask)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def generate_overlay(image: np.ndarray, grains, px_per_unit: float = 1.0) -> bytes:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.patches import Polygon as MplPolygon
    from matplotlib.collections import PatchCollection

    fig, ax = plt.subplots(1, 1, figsize=(image.shape[1] / 100, image.shape[0] / 100), dpi=100)
    ax.imshow(image)

    patches = []
    colors = []
    cmap = plt.cm.get_cmap("tab20", 20)

    for i, grain in enumerate(grains):
        poly = _grain_to_polygon(grain)
        if poly is None:
            continue
        coords = np.array(poly.exterior.coords)
        patch = MplPolygon(coords, closed=True)
        patches.append(patch)
        colors.append(cmap(i % 20))

    if patches:
        pc = PatchCollection(patches, alpha=0.4, edgecolors="black", linewidths=0.5)
        pc.set_facecolors(colors)
        ax.add_collection(pc)

    ax.set_xlim(0, image.shape[1])
    ax.set_ylim(image.shape[0], 0)
    ax.axis("off")

    buf = io.BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight", pad_inches=0, dpi=150)
    plt.close(fig)
    buf.seek(0)
    return buf.getvalue()
