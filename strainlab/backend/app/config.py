"""
Application Configuration
"""
import os
from pathlib import Path

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
TEMP_DATA_DIR = BASE_DIR / "temp_data"

# Create temp directory if it doesn't exist
TEMP_DATA_DIR.mkdir(exist_ok=True)

# File upload settings
MAX_UPLOAD_SIZE = 50 * 1024 * 1024  # 50 MB
ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}

# Data processing settings
MAX_POINTS = 100000  # Maximum number of data points
MIN_POINTS_SPLINE = 4  # Minimum points for spline interpolation
DEFAULT_RESOLUTION = 500  # Default interpolation resolution

# Interpolation settings
MAX_POLY_DEGREE = 15  # Maximum polynomial degree (Runge phenomenon warning)
RUNGE_WARNING_DEGREE = 7  # Degree at which to show Runge warning

# Properties extraction settings
DEFAULT_LINEAR_REGION_END = 0.01  # Default end of linear region (1% strain)
OFFSET_YIELD_STRAIN = 0.002  # 0.2% offset for yield strength

# CORS settings
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]

# API settings
API_PREFIX = "/api"
