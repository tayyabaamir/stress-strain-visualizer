"""
StrainLab Backend - FastAPI Application Entry Point

Stress-Strain Curve Construction + Interpolation + Material Properties Extraction
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import CORS_ORIGINS, API_PREFIX, TEMP_DATA_DIR
from .routers import upload, clean, interpolate, properties, report


# Create FastAPI app
app = FastAPI(
    title="StrainLab API",
    description="Stress-Strain Curve Analysis Backend",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(upload.router, prefix=API_PREFIX)
app.include_router(clean.router, prefix=API_PREFIX)
app.include_router(interpolate.router, prefix=API_PREFIX)
app.include_router(properties.router, prefix=API_PREFIX)
app.include_router(report.router, prefix=API_PREFIX)


@app.get("/")
async def root():
    """API root endpoint"""
    return {
        "name": "StrainLab API",
        "version": "1.0.0",
        "description": "Stress-Strain Curve Analysis Backend",
        "docs": "/docs",
        "endpoints": {
            "upload": f"{API_PREFIX}/upload",
            "clean": f"{API_PREFIX}/clean",
            "interpolate": f"{API_PREFIX}/interpolate",
            "properties": f"{API_PREFIX}/properties",
            "report": f"{API_PREFIX}/report"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "temp_dir_exists": TEMP_DATA_DIR.exists()
    }


@app.on_event("startup")
async def startup_event():
    """Initialize on startup"""
    # Ensure temp directory exists
    TEMP_DATA_DIR.mkdir(exist_ok=True)
    print(f"StrainLab API started. Temp data dir: {TEMP_DATA_DIR}")


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    # Optional: clean up old temp files
    print("StrainLab API shutting down")
