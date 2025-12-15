"""
Helper utilities for StrainLab
"""
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional


def generate_unique_id() -> str:
    """Generate a unique identifier"""
    return str(uuid.uuid4())


def format_timestamp() -> str:
    """Get formatted current timestamp"""
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def safe_filename(filename: str) -> str:
    """Sanitize filename for safe storage"""
    # Remove path separators and null bytes
    filename = filename.replace("/", "_").replace("\\", "_").replace("\x00", "")
    # Remove leading dots
    while filename.startswith("."):
        filename = filename[1:]
    return filename or "unnamed"


def format_number(value: float, precision: int = 4) -> str:
    """Format number for display"""
    if abs(value) < 0.001 or abs(value) >= 10000:
        return f"{value:.{precision}e}"
    return f"{value:.{precision}f}".rstrip("0").rstrip(".")


def ensure_directory(path: Path) -> Path:
    """Ensure directory exists"""
    path.mkdir(parents=True, exist_ok=True)
    return path


def cleanup_old_files(directory: Path, max_age_hours: int = 24) -> int:
    """Remove files older than max_age_hours"""
    import time
    
    count = 0
    now = time.time()
    max_age_seconds = max_age_hours * 3600
    
    if not directory.exists():
        return 0
    
    for file_path in directory.iterdir():
        if file_path.is_file():
            file_age = now - file_path.stat().st_mtime
            if file_age > max_age_seconds:
                file_path.unlink()
                count += 1
    
    return count
