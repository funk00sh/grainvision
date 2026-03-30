import io
import base64
import numpy as np
from PIL import Image


def load_image_as_array(file_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(file_bytes))
    if img.mode == "RGBA":
        img = img.convert("RGB")
    elif img.mode != "RGB":
        img = img.convert("RGB")
    return np.array(img)


def array_to_png_bytes(arr: np.ndarray) -> bytes:
    img = Image.fromarray(arr)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def array_to_base64(arr: np.ndarray) -> str:
    png_bytes = array_to_png_bytes(arr)
    return base64.b64encode(png_bytes).decode("utf-8")
