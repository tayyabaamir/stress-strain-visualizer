"""
Interpolation Router - Handle curve interpolation
"""
from typing import List
from fastapi import APIRouter, HTTPException, status

from ..models.schemas import (
    InterpolateRequest,
    InterpolateResponse,
    PredictRequest,
    PredictResponse,
    CompareRequest,
    CompareResponse,
    InterpolationMethod
)
from ..services.data_service import DataService
from ..services.interpolation import InterpolationService


router = APIRouter(prefix="/interpolate", tags=["Interpolation"])

# Store interpolators in memory for predictions (simple cache)
_interpolator_cache = {}


@router.post("", response_model=InterpolateResponse)
async def interpolate_data(request: InterpolateRequest):
    """
    Perform interpolation on the cleaned dataset
    
    Methods available:
    - linear: Linear interpolation
    - polynomial: Polynomial interpolation (with configurable degree)
    - cubic_spline: Cubic spline interpolation
    - pchip: PCHIP (monotonic-preserving) interpolation
    """
    try:
        # Load cleaned dataset
        df = DataService.load_dataset(request.dataset_id, cleaned=True)
        
        strain = df['strain'].values
        stress = df['stress'].values
        
        # Check minimum points for splines
        if request.method in [InterpolationMethod.CUBIC_SPLINE] and len(strain) < 4:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"At least 4 points required for {request.method.value} interpolation. "
                       f"Dataset has {len(strain)} points."
            )
        
        # Perform interpolation
        result = InterpolationService.interpolate(
            strain=strain,
            stress=stress,
            method=request.method,
            resolution=request.resolution,
            polynomial_degree=request.polynomial_degree or 3,
            spline_boundary=request.spline_boundary,
            clamped_slopes=request.clamped_slopes,
            allow_extrapolation=request.allow_extrapolation
        )
        
        # Cache interpolator for predictions
        _interpolator_cache[request.dataset_id] = {
            "interpolator": result["interpolator"],
            "domain": result["domain"],
            "method": request.method.value
        }
        
        return InterpolateResponse(
            dataset_id=request.dataset_id,
            method=request.method.value,
            method_params=result["method_params"],
            strain_values=result["strain_interp"].tolist(),
            stress_values=result["stress_interp"].tolist(),
            original_strain=strain.tolist(),
            original_stress=stress.tolist(),
            domain=result["domain"],
            warnings=result["warnings"]
        )
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cleaned dataset not found: {request.dataset_id}. Run /clean first."
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Interpolation error: {str(e)}"
        )


@router.post("/predict", response_model=PredictResponse)
async def predict_stress(request: PredictRequest):
    """
    Predict stress for a given strain value using the cached interpolator
    """
    # Check cache
    if request.dataset_id not in _interpolator_cache:
        # Need to create interpolator
        try:
            df = DataService.load_dataset(request.dataset_id, cleaned=True)
            result = InterpolationService.interpolate(
                strain=df['strain'].values,
                stress=df['stress'].values,
                method=request.method
            )
            _interpolator_cache[request.dataset_id] = {
                "interpolator": result["interpolator"],
                "domain": result["domain"],
                "method": request.method.value
            }
        except FileNotFoundError:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset not found: {request.dataset_id}"
            )
    
    cached = _interpolator_cache[request.dataset_id]
    
    try:
        predicted, is_extrapolated = InterpolationService.predict(
            interpolator=cached["interpolator"],
            strain_value=request.strain_value,
            domain=cached["domain"]
        )
        
        return PredictResponse(
            strain=request.strain_value,
            predicted_stress=predicted,
            is_extrapolated=is_extrapolated,
            method=cached["method"]
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Prediction error: {str(e)}"
        )


@router.post("/compare", response_model=CompareResponse)
async def compare_methods(request: CompareRequest):
    """
    Compare multiple interpolation methods on the same dataset
    """
    try:
        df = DataService.load_dataset(request.dataset_id, cleaned=True)
        
        strain = df['strain'].values
        stress = df['stress'].values
        
        comparison = InterpolationService.compare_methods(
            strain=strain,
            stress=stress,
            methods=request.methods,
            resolution=request.resolution
        )
        
        return CompareResponse(
            dataset_id=request.dataset_id,
            strain_values=comparison["strain_values"],
            results=comparison["results"],
            original_strain=strain.tolist(),
            original_stress=stress.tolist()
        )
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cleaned dataset not found: {request.dataset_id}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Comparison error: {str(e)}"
        )


@router.get("/methods")
async def list_methods():
    """
    List available interpolation methods with descriptions
    """
    return {
        "methods": [
            {
                "id": "linear",
                "name": "Linear Interpolation",
                "description": "Simple linear interpolation between data points. Fast and stable.",
                "min_points": 2
            },
            {
                "id": "polynomial",
                "name": "Polynomial Interpolation",
                "description": "Fits a polynomial of specified degree. Be aware of Runge phenomenon with high degrees.",
                "min_points": 2,
                "params": ["degree"]
            },
            {
                "id": "cubic_spline",
                "name": "Cubic Spline",
                "description": "Piecewise cubic spline with configurable boundary conditions. Smooth and accurate.",
                "min_points": 4,
                "params": ["boundary", "clamped_slopes"]
            },
            {
                "id": "pchip",
                "name": "PCHIP",
                "description": "Piecewise Cubic Hermite Interpolating Polynomial. Preserves monotonicity.",
                "min_points": 2
            }
        ]
    }
