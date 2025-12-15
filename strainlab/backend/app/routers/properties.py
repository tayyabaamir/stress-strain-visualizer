"""
Properties Router - Handle mechanical properties extraction
"""
from fastapi import APIRouter, HTTPException, status

from ..models.schemas import (
    PropertiesRequest,
    PropertiesResponse,
    LinearRegion
)
from ..services.data_service import DataService
from ..services.properties import PropertiesService


router = APIRouter(prefix="/properties", tags=["Properties"])


@router.post("", response_model=PropertiesResponse)
async def extract_properties(request: PropertiesRequest):
    """
    Extract mechanical properties from the stress-strain curve
    
    Properties calculated:
    - Young's Modulus (E) with R² value
    - 0.2% Offset Yield Strength
    - Ultimate Tensile Strength (UTS)
    - Fracture strain
    - Toughness (optional)
    """
    try:
        # Load cleaned dataset
        df = DataService.load_dataset(request.dataset_id, cleaned=True)
        
        strain = df['strain'].values
        stress = df['stress'].values
        
        # Check minimum points
        if len(strain) < 4:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"At least 4 data points required for properties extraction. "
                       f"Dataset has {len(strain)} points."
            )
        
        # Extract properties
        result = PropertiesService.extract_all_properties(
            strain=strain,
            stress=stress,
            linear_region=request.linear_region,
            calculate_toughness=request.calculate_toughness,
            interpolation_method=request.interpolation_method
        )
        
        return PropertiesResponse(
            dataset_id=request.dataset_id,
            properties=result["properties"],
            offset_line=result["offset_line"],
            linear_fit_line=result["linear_fit_line"],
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
            detail=f"Properties extraction error: {str(e)}"
        )


@router.post("/youngs-modulus")
async def calculate_youngs_modulus(
    dataset_id: str,
    strain_start: float = 0.0,
    strain_end: float = 0.01
):
    """
    Calculate Young's modulus for a specific strain range
    """
    try:
        df = DataService.load_dataset(dataset_id, cleaned=True)
        
        E, r2, actual_start, actual_end = PropertiesService.calculate_youngs_modulus(
            strain=df['strain'].values,
            stress=df['stress'].values,
            start_strain=strain_start,
            end_strain=strain_end
        )
        
        return {
            "youngs_modulus": E,
            "r_squared": r2,
            "strain_range": [actual_start, actual_end],
            "unit": "MPa"
        }
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {dataset_id}"
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/auto-detect-linear")
async def auto_detect_linear_region(dataset_id: str):
    """
    Automatically detect the linear elastic region
    """
    try:
        df = DataService.load_dataset(dataset_id, cleaned=True)
        
        start, end = PropertiesService.auto_detect_linear_region(
            strain=df['strain'].values,
            stress=df['stress'].values
        )
        
        # Also calculate E for the detected region
        E, r2, _, _ = PropertiesService.calculate_youngs_modulus(
            strain=df['strain'].values,
            stress=df['stress'].values,
            start_strain=start,
            end_strain=end
        )
        
        return {
            "strain_start": start,
            "strain_end": end,
            "youngs_modulus": E,
            "r_squared": r2
        }
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {dataset_id}"
        )
