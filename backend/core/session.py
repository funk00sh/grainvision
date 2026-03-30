import threading
from typing import Any, Dict, Optional

_sessions: Dict[str, Dict[str, Any]] = {}
_lock = threading.Lock()


def create_session(image_id: str, data: dict) -> None:
    with _lock:
        _sessions[image_id] = data


def get_session(image_id: str) -> Optional[dict]:
    with _lock:
        return _sessions.get(image_id)


def update_session(image_id: str, updates: dict) -> None:
    with _lock:
        if image_id in _sessions:
            _sessions[image_id].update(updates)


def delete_session(image_id: str) -> None:
    with _lock:
        _sessions.pop(image_id, None)
