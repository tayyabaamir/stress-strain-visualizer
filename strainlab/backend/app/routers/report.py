"""
Report Router - Handle PDF report generation and data export
"""
import io
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse, Response

from ..models.schemas import ReportRequest, ExportDataRequest
from ..services.data_service import DataService
from ..services.pdf_generator import PDFGenerator


router = APIRouter(prefix="/report", tags=["Report"])


@router.post("")
async def generate_report(request: ReportRequest):
    """
    Generate a PDF report with all analysis results
    """
    try:
        # Load datasets
        original_df = DataService.load_dataset(request.dataset_id)
        cleaned_df = DataService.load_dataset(request.dataset_id, cleaned=True)
        
        # Prepare data for report
        dataset_info = {
            "original_rows": len(original_df),
            "cleaned_rows": len(cleaned_df),
            "strain_column": request.column_mapping.strain_column,
            "stress_column": request.column_mapping.stress_column,
            "strain_unit": request.column_mapping.strain_unit.value,
            "stress_unit": request.column_mapping.stress_unit.value
        }
        
        cleaning_info = {
            "drop_nans": request.cleaning_options.drop_nans,
            "remove_duplicates": request.cleaning_options.remove_duplicates,
            "smoothing_method": request.cleaning_options.smoothing_method.value,
            "strain_min": float(cleaned_df['strain'].min()),
            "strain_max": float(cleaned_df['strain'].max())
        }
        
        interpolation_info = {
            "method": request.interpolation_method.value,
            "resolution": request.interpolation_params.get("resolution", 500),
            **request.interpolation_params
        }
        
        original_data = {
            "strain": cleaned_df['strain'].tolist(),
            "stress": cleaned_df['stress'].tolist()
        }
        
        # Generate PDF
        pdf_bytes = PDFGenerator.generate_report(
            filename=request.filename,
            dataset_info=dataset_info,
            cleaning_info=cleaning_info,
            interpolation_info=interpolation_info,
            properties=request.properties.model_dump(),
            original_data=original_data
        )
        
        # Return as downloadable PDF
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=strainlab_report_{request.dataset_id[:8]}.pdf"
            }
        )
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {request.dataset_id}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Report generation error: {str(e)}"
        )


@router.post("/export-csv")
async def export_csv(request: ExportDataRequest):
    """
    Export data as CSV
    """
    try:
        cleaned_df = DataService.load_dataset(request.dataset_id, cleaned=True)
        
        # Create CSV
        csv_buffer = io.StringIO()
        cleaned_df.to_csv(csv_buffer, index=False)
        csv_content = csv_buffer.getvalue()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=strainlab_data_{request.dataset_id[:8]}.csv"
            }
        )
        
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found: {request.dataset_id}"
        )


@router.post("/export-interpolated")
async def export_interpolated(
    dataset_id: str,
    strain_values: list,
    stress_values: list
):
    """
    Export interpolated data as CSV
    """
    import pandas as pd
    
    df = pd.DataFrame({
        "strain": strain_values,
        "stress": stress_values
    })
    
    csv_buffer = io.StringIO()
    df.to_csv(csv_buffer, index=False)
    csv_content = csv_buffer.getvalue()
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=strainlab_interpolated_{dataset_id[:8]}.csv"
        }
    )
