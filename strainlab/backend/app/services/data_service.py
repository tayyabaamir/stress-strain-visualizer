"""
Data Service - Handles file upload, parsing, column detection, and data cleaning
"""
import uuid
import re
from pathlib import Path
from typing import Tuple, List, Dict, Any, Optional
import pandas as pd
import numpy as np
from scipy.signal import savgol_filter

from ..config import TEMP_DATA_DIR, ALLOWED_EXTENSIONS
from ..models.schemas import (
    ColumnInfo, 
    ColumnMapping, 
    CleaningOptions, 
    CleanStats,
    SmoothingMethod,
    StrainUnit,
    StressUnit
)


class DataService:
    """Service for handling dataset operations"""
    
    # Common column name patterns for auto-detection
    STRAIN_PATTERNS = [
        r'strain', r'epsilon', r'eps', r'ε', r'deformation',
        r'extension', r'elongation', r'e\s*\(%\)', r'strain\s*\(%\)'
    ]
    
    STRESS_PATTERNS = [
        r'stress', r'sigma', r'σ', r'force', r'load',
        r'tension', r'pressure', r'mpa', r'gpa'
    ]
    
    @staticmethod
    def generate_dataset_id() -> str:
        """Generate a unique dataset ID"""
        return str(uuid.uuid4())
    
    @staticmethod
    def get_dataset_path(dataset_id: str) -> Path:
        """Get the path for a dataset"""
        return TEMP_DATA_DIR / f"{dataset_id}.parquet"
    
    @staticmethod
    def get_cleaned_path(dataset_id: str) -> Path:
        """Get the path for cleaned dataset"""
        return TEMP_DATA_DIR / f"{dataset_id}_cleaned.parquet"
    
    @staticmethod
    def get_interpolated_path(dataset_id: str) -> Path:
        """Get the path for interpolated dataset"""
        return TEMP_DATA_DIR / f"{dataset_id}_interpolated.parquet"
    
    @classmethod
    def parse_file(cls, file_path: Path) -> pd.DataFrame:
        """Parse CSV or Excel file to DataFrame"""
        suffix = file_path.suffix.lower()
        
        if suffix == '.csv':
            # Try different encodings and delimiters
            for encoding in ['utf-8', 'latin-1', 'cp1252']:
                for sep in [',', ';', '\t']:
                    try:
                        df = pd.read_csv(file_path, encoding=encoding, sep=sep)
                        if len(df.columns) > 1:
                            return df
                    except Exception:
                        continue
            # Fallback
            return pd.read_csv(file_path)
        
        elif suffix in ['.xlsx', '.xls']:
            return pd.read_excel(file_path, engine='openpyxl')
        
        else:
            raise ValueError(f"Unsupported file type: {suffix}")
    
    @classmethod
    def analyze_columns(cls, df: pd.DataFrame) -> List[ColumnInfo]:
        """Analyze DataFrame columns and return column info"""
        columns = []
        for col in df.columns:
            col_data = df[col]
            is_numeric = pd.api.types.is_numeric_dtype(col_data)
            
            # Get sample values (first 5 non-null)
            sample_values = col_data.dropna().head(5).tolist()
            
            columns.append(ColumnInfo(
                name=str(col),
                dtype=str(col_data.dtype),
                sample_values=sample_values,
                is_numeric=is_numeric,
                null_count=int(col_data.isnull().sum())
            ))
        
        return columns
    
    @classmethod
    def detect_columns(cls, df: pd.DataFrame) -> Tuple[Optional[str], Optional[str]]:
        """
        Auto-detect strain and stress columns based on naming patterns
        Returns (strain_column, stress_column)
        """
        strain_col = None
        stress_col = None
        
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        
        for col in numeric_cols:
            col_lower = str(col).lower()
            
            # Check for strain patterns
            if strain_col is None:
                for pattern in cls.STRAIN_PATTERNS:
                    if re.search(pattern, col_lower, re.IGNORECASE):
                        strain_col = col
                        break
            
            # Check for stress patterns
            if stress_col is None:
                for pattern in cls.STRESS_PATTERNS:
                    if re.search(pattern, col_lower, re.IGNORECASE):
                        stress_col = col
                        break
        
        # If not found by name, use first two numeric columns
        if strain_col is None and stress_col is None and len(numeric_cols) >= 2:
            strain_col = numeric_cols[0]
            stress_col = numeric_cols[1]
        
        return strain_col, stress_col
    
    @classmethod
    def save_dataset(cls, df: pd.DataFrame, dataset_id: str) -> Path:
        """Save dataset to parquet file"""
        path = cls.get_dataset_path(dataset_id)
        df.to_parquet(path, index=False)
        return path
    
    @classmethod
    def load_dataset(cls, dataset_id: str, cleaned: bool = False) -> pd.DataFrame:
        """Load dataset from parquet file"""
        if cleaned:
            path = cls.get_cleaned_path(dataset_id)
        else:
            path = cls.get_dataset_path(dataset_id)
        
        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {dataset_id}")
        
        return pd.read_parquet(path)
    
    @classmethod
    def convert_units(
        cls, 
        strain: np.ndarray, 
        stress: np.ndarray,
        strain_unit: StrainUnit,
        stress_unit: StressUnit
    ) -> Tuple[np.ndarray, np.ndarray]:
        """Convert units to standard (mm/mm for strain, MPa for stress)"""
        # Convert strain to mm/mm
        if strain_unit == StrainUnit.PERCENT:
            strain = strain / 100.0
        
        # Convert stress to MPa
        if stress_unit == StressUnit.GPA:
            stress = stress * 1000.0
        elif stress_unit == StressUnit.PA:
            stress = stress / 1e6
        
        return strain, stress
    
    @classmethod
    def clean_data(
        cls,
        df: pd.DataFrame,
        column_mapping: ColumnMapping,
        cleaning_options: CleaningOptions
    ) -> Tuple[pd.DataFrame, CleanStats, List[str]]:
        """
        Clean and preprocess the dataset
        Returns (cleaned_df, stats, warnings)
        """
        warnings = []
        original_rows = len(df)
        
        # Extract strain and stress columns
        strain_col = column_mapping.strain_column
        stress_col = column_mapping.stress_column
        
        if strain_col not in df.columns:
            raise ValueError(f"Strain column '{strain_col}' not found in dataset")
        if stress_col not in df.columns:
            raise ValueError(f"Stress column '{stress_col}' not found in dataset")
        
        # Create working copy with only relevant columns
        clean_df = df[[strain_col, stress_col]].copy()
        clean_df.columns = ['strain', 'stress']
        
        # Convert to numeric
        clean_df['strain'] = pd.to_numeric(clean_df['strain'], errors='coerce')
        clean_df['stress'] = pd.to_numeric(clean_df['stress'], errors='coerce')
        
        # Convert units
        strain_arr, stress_arr = cls.convert_units(
            clean_df['strain'].values,
            clean_df['stress'].values,
            column_mapping.strain_unit,
            column_mapping.stress_unit
        )
        clean_df['strain'] = strain_arr
        clean_df['stress'] = stress_arr
        
        # Drop NaNs if requested
        if cleaning_options.drop_nans:
            before = len(clean_df)
            clean_df = clean_df.dropna()
            dropped = before - len(clean_df)
            if dropped > 0:
                warnings.append(f"Dropped {dropped} rows with missing values")
        
        # Sort by strain (ascending)
        clean_df = clean_df.sort_values('strain').reset_index(drop=True)
        
        # Handle duplicates
        if cleaning_options.remove_duplicates:
            if cleaning_options.duplicate_strategy == 'mean':
                # Group by strain and average stress
                clean_df = clean_df.groupby('strain', as_index=False).agg({'stress': 'mean'})
            else:
                # Just drop duplicates
                clean_df = clean_df.drop_duplicates(subset='strain', keep='first')
        
        # Crop strain range
        if cleaning_options.crop_strain_min is not None:
            clean_df = clean_df[clean_df['strain'] >= cleaning_options.crop_strain_min]
        if cleaning_options.crop_strain_max is not None:
            clean_df = clean_df[clean_df['strain'] <= cleaning_options.crop_strain_max]
        
        # Apply smoothing
        if cleaning_options.smoothing_method != SmoothingMethod.NONE and len(clean_df) >= cleaning_options.smoothing_window:
            stress_values = clean_df['stress'].values
            
            if cleaning_options.smoothing_method == SmoothingMethod.MOVING_AVERAGE:
                # Moving average filter
                kernel = np.ones(cleaning_options.smoothing_window) / cleaning_options.smoothing_window
                smoothed = np.convolve(stress_values, kernel, mode='same')
                # Fix edges
                half_win = cleaning_options.smoothing_window // 2
                smoothed[:half_win] = stress_values[:half_win]
                smoothed[-half_win:] = stress_values[-half_win:]
                clean_df['stress'] = smoothed
                
            elif cleaning_options.smoothing_method == SmoothingMethod.SAVITZKY_GOLAY:
                # Ensure window is odd
                window = cleaning_options.smoothing_window
                if window % 2 == 0:
                    window += 1
                order = min(cleaning_options.savgol_order, window - 1)
                smoothed = savgol_filter(stress_values, window, order)
                clean_df['stress'] = smoothed
        
        # Check for monotonicity
        strain_diff = np.diff(clean_df['strain'].values)
        is_monotonic = np.all(strain_diff > 0)
        
        if not is_monotonic:
            # Make strictly increasing
            clean_df = clean_df[~clean_df['strain'].duplicated(keep='first')]
            warnings.append("Strain values were not strictly monotonic after cleaning. Duplicates removed.")
        
        # Calculate stats
        stats = CleanStats(
            original_rows=original_rows,
            cleaned_rows=len(clean_df),
            rows_dropped=original_rows - len(clean_df),
            strain_min=float(clean_df['strain'].min()),
            strain_max=float(clean_df['strain'].max()),
            stress_min=float(clean_df['stress'].min()),
            stress_max=float(clean_df['stress'].max()),
            is_monotonic=True  # After our processing
        )
        
        return clean_df, stats, warnings
    
    @classmethod
    def save_cleaned_data(cls, df: pd.DataFrame, dataset_id: str) -> Path:
        """Save cleaned dataset"""
        path = cls.get_cleaned_path(dataset_id)
        df.to_parquet(path, index=False)
        return path
    
    @classmethod
    def delete_dataset(cls, dataset_id: str):
        """Delete all files associated with a dataset"""
        paths = [
            cls.get_dataset_path(dataset_id),
            cls.get_cleaned_path(dataset_id),
            cls.get_interpolated_path(dataset_id)
        ]
        for path in paths:
            if path.exists():
                path.unlink()
