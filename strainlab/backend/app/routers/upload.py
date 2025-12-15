"""
Upload Router - Handle file uploads and column detection
"""
import os
import shutil
from pathlib import Path
from typing import List

from fastapi import APIRouter, UploadFile, File, HTTPException, status
from fastapi.responses import JSONResponse

from ..config import TEMP_DATA_DIR, ALLOWED_EXTENSIONS, MAX_UPLOAD_SIZE
from ..models.schemas import UploadResponse, ColumnInfo
from ..services.data_service import DataService


router = APIRouter(prefix="/upload", tags=["Upload"])


@router.post("", response_model=UploadResponse)
async def upload_file(file: UploadFile = File(...)):
    """
    Upload a CSV or Excel file and detect columns
    
    Returns dataset_id and column information for mapping
    """
    # Validate file extension
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No filename provided"
        )
    
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type: {file_ext}. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Check file size
    file_size = 0
    content = await file.read()
    file_size = len(content)
    
    if file_size > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {MAX_UPLOAD_SIZE / (1024*1024):.0f} MB"
        )
    
    # Generate dataset ID and save file
    dataset_id = DataService.generate_dataset_id()
    temp_file_path = TEMP_DATA_DIR / f"{dataset_id}_original{file_ext}"
    
    try:
        # Save uploaded file temporarily
        with open(temp_file_path, 'wb') as f:
            f.write(content)
        
        # Parse file
        df = DataService.parse_file(temp_file_path)
        
        if df.empty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty or could not be parsed"
            )
        
        # Save as parquet for efficient storage
        DataService.save_dataset(df, dataset_id)
        
        # Cleanup original file
        temp_file_path.unlink(missing_ok=True)
        
        # Analyze columns
        columns = DataService.analyze_columns(df)
        
        # Detect strain/stress columns
        strain_col, stress_col = DataService.detect_columns(df)
        
        # Get sample data (first 10 rows)
        sample_data = df.head(10).to_dict(orient='records')
        
        return UploadResponse(
            dataset_id=dataset_id,
            filename=file.filename,
            total_rows=len(df),
            total_columns=len(df.columns),
            columns=columns,
            detected_strain_column=strain_col,
            detected_stress_column=stress_col,
            sample_data=sample_data
        )
        
    except HTTPException:
        raise
    except Exception as e:
        # Cleanup on error
        temp_file_path.unlink(missing_ok=True)
        DataService.delete_dataset(dataset_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing file: {str(e)}"
        )


@router.get("/{dataset_id}/preview")
async def get_dataset_preview(dataset_id: str, rows: int = 20):
    """
    Get a preview of the uploaded dataset
    """
    try:
        df = DataService.load_dataset(dataset_id)
        sample = df.head(rows).to_dict(orient='records')
        return {
            "dataset_id": dataset_id,
            "total_rows": len(df),
            "preview_rows": len(sample),
            "data": sample
        }
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {dataset_id}"
        )


@router.delete("/{dataset_id}")
async def delete_dataset(dataset_id: str):
    """
    Delete a dataset and all associated files
    """
    try:
        DataService.delete_dataset(dataset_id)
        return {"message": f"Dataset {dataset_id} deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting dataset: {str(e)}"
        )
