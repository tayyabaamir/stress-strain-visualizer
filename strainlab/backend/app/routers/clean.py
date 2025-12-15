"""
Clean Router - Handle data cleaning and preprocessing
"""
from fastapi import APIRouter, HTTPException, status

from ..models.schemas import (
    CleanRequest, 
    CleanResponse,
    CleaningOptions,
    ColumnMapping
)
from ..services.data_service import DataService


router = APIRouter(prefix="/clean", tags=["Cleaning"])


@router.post("", response_model=CleanResponse)
async def clean_data(request: CleanRequest):
    """
    Clean and preprocess the uploaded dataset
    
    Applies:
    - Column mapping
    - Unit conversion
    - NaN removal
    - Duplicate handling
    - Smoothing
    - Range cropping
    """
    try:
        # Load original dataset
        df = DataService.load_dataset(request.dataset_id)
        
        # Apply cleaning
        cleaned_df, stats, warnings = DataService.clean_data(
            df,
            request.column_mapping,
            request.cleaning_options
        )
        
        # Check minimum points
        if len(cleaned_df) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient data points after cleaning. At least 2 points required."
            )
        
        # Save cleaned data
        DataService.save_cleaned_data(cleaned_df, request.dataset_id)
        
        # Get sample of cleaned data
        sample_data = cleaned_df.head(20).to_dict(orient='records')
        
        return CleanResponse(
            dataset_id=request.dataset_id,
            stats=stats,
            sample_data=sample_data,
            warnings=warnings
        )
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {request.dataset_id}"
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
            detail=f"Error cleaning data: {str(e)}"
        )


@router.get("/{dataset_id}/stats")
async def get_clean_stats(dataset_id: str):
    """
    Get statistics about the cleaned dataset
    """
    try:
        df = DataService.load_dataset(dataset_id, cleaned=True)
        
        return {
            "dataset_id": dataset_id,
            "rows": len(df),
            "columns": list(df.columns),
            "strain_min": float(df['strain'].min()),
            "strain_max": float(df['strain'].max()),
            "stress_min": float(df['stress'].min()),
            "stress_max": float(df['stress'].max()),
            "strain_mean": float(df['strain'].mean()),
            "stress_mean": float(df['stress'].mean()),
        }
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cleaned dataset not found: {dataset_id}. Run /clean first."
        )


@router.get("/{dataset_id}/data")
async def get_clean_data(dataset_id: str):
    """
    Get the full cleaned dataset
    """
    try:
        df = DataService.load_dataset(dataset_id, cleaned=True)
        
        return {
            "dataset_id": dataset_id,
            "strain": df['strain'].tolist(),
            "stress": df['stress'].tolist()
        }
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cleaned dataset not found: {dataset_id}. Run /clean first."
        )
