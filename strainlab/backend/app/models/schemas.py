"""
Pydantic models for API request/response validation
"""
from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field, field_validator
from enum import Enum


# ============== Enums ==============

class StrainUnit(str, Enum):
    MM_MM = "mm/mm"
    PERCENT = "%"


class StressUnit(str, Enum):
    MPA = "MPa"
    GPA = "GPa"
    PA = "Pa"


class InterpolationMethod(str, Enum):
    LINEAR = "linear"
    POLYNOMIAL = "polynomial"
    CUBIC_SPLINE = "cubic_spline"
    PCHIP = "pchip"


class SplineBoundary(str, Enum):
    NATURAL = "natural"
    CLAMPED = "clamped"
    NOT_A_KNOT = "not-a-knot"


class SmoothingMethod(str, Enum):
    NONE = "none"
    MOVING_AVERAGE = "moving_average"
    SAVITZKY_GOLAY = "savitzky_golay"


# ============== Upload Models ==============

class ColumnInfo(BaseModel):
    """Information about detected columns"""
    name: str
    dtype: str
    sample_values: List[Any]
    is_numeric: bool
    null_count: int


class UploadResponse(BaseModel):
    """Response from file upload"""
    dataset_id: str
    filename: str
    total_rows: int
    total_columns: int
    columns: List[ColumnInfo]
    detected_strain_column: Optional[str] = None
    detected_stress_column: Optional[str] = None
    sample_data: List[Dict[str, Any]]


# ============== Column Mapping Models ==============

class ColumnMapping(BaseModel):
    """Column mapping for strain and stress"""
    strain_column: str
    stress_column: str
    strain_unit: StrainUnit = StrainUnit.MM_MM
    stress_unit: StressUnit = StressUnit.MPA


# ============== Cleaning Models ==============

class CleaningOptions(BaseModel):
    """Options for data cleaning/preprocessing"""
    drop_nans: bool = True
    remove_duplicates: bool = True
    duplicate_strategy: Literal["drop", "mean"] = "mean"
    smoothing_method: SmoothingMethod = SmoothingMethod.NONE
    smoothing_window: int = Field(default=5, ge=3, le=51)
    savgol_order: int = Field(default=3, ge=1, le=5)
    crop_strain_min: Optional[float] = None
    crop_strain_max: Optional[float] = None


class CleanRequest(BaseModel):
    """Request for data cleaning"""
    dataset_id: str
    column_mapping: ColumnMapping
    cleaning_options: CleaningOptions


class CleanStats(BaseModel):
    """Statistics about the cleaned dataset"""
    original_rows: int
    cleaned_rows: int
    rows_dropped: int
    strain_min: float
    strain_max: float
    stress_min: float
    stress_max: float
    is_monotonic: bool


class CleanResponse(BaseModel):
    """Response from data cleaning"""
    dataset_id: str
    stats: CleanStats
    sample_data: List[Dict[str, float]]
    warnings: List[str] = []


# ============== Interpolation Models ==============

class InterpolateRequest(BaseModel):
    """Request for interpolation"""
    dataset_id: str
    method: InterpolationMethod = InterpolationMethod.CUBIC_SPLINE
    resolution: int = Field(default=500, ge=50, le=10000)
    polynomial_degree: Optional[int] = Field(default=3, ge=1, le=15)
    spline_boundary: SplineBoundary = SplineBoundary.NATURAL
    clamped_slopes: Optional[tuple] = None  # (left_slope, right_slope)
    allow_extrapolation: bool = False
    extrapolation_range: Optional[tuple] = None  # (min, max) if extrapolation


class InterpolateResponse(BaseModel):
    """Response from interpolation"""
    dataset_id: str
    method: str
    method_params: Dict[str, Any]
    strain_values: List[float]
    stress_values: List[float]
    original_strain: List[float]
    original_stress: List[float]
    domain: tuple  # (min_strain, max_strain)
    warnings: List[str] = []


class PredictRequest(BaseModel):
    """Request for single point prediction"""
    dataset_id: str
    strain_value: float
    method: InterpolationMethod = InterpolationMethod.CUBIC_SPLINE


class PredictResponse(BaseModel):
    """Response for single point prediction"""
    strain: float
    predicted_stress: float
    is_extrapolated: bool
    method: str


class CompareRequest(BaseModel):
    """Request for comparing multiple interpolation methods"""
    dataset_id: str
    methods: List[InterpolationMethod]
    resolution: int = Field(default=500, ge=50, le=5000)


class CompareResponse(BaseModel):
    """Response comparing multiple interpolation methods"""
    dataset_id: str
    strain_values: List[float]
    results: Dict[str, List[float]]  # method_name -> stress_values
    original_strain: List[float]
    original_stress: List[float]


# ============== Properties Models ==============

class LinearRegion(BaseModel):
    """Selection for linear region (Young's modulus calculation)"""
    strain_start: float = 0.0
    strain_end: float = 0.01
    auto_detect: bool = False


class PropertiesRequest(BaseModel):
    """Request for mechanical properties extraction"""
    dataset_id: str
    linear_region: LinearRegion = Field(default_factory=LinearRegion)
    calculate_toughness: bool = True
    interpolation_method: InterpolationMethod = InterpolationMethod.CUBIC_SPLINE


class MechanicalProperties(BaseModel):
    """Extracted mechanical properties"""
    youngs_modulus: float = Field(description="Young's Modulus (E)")
    youngs_modulus_r2: float = Field(description="R² for linear fit")
    youngs_modulus_unit: str = "MPa"
    linear_region_start: float
    linear_region_end: float
    
    yield_strength: Optional[float] = Field(default=None, description="0.2% offset yield strength")
    yield_strain: Optional[float] = Field(default=None, description="Strain at yield point")
    
    ultimate_tensile_strength: float = Field(description="Maximum stress (UTS)")
    uts_strain: float = Field(description="Strain at UTS")
    
    fracture_strain: float = Field(description="Maximum strain (fracture)")
    fracture_stress: float = Field(description="Stress at fracture")
    
    toughness: Optional[float] = Field(default=None, description="Area under curve")
    toughness_unit: str = "MJ/m³"


class PropertiesResponse(BaseModel):
    """Response from properties extraction"""
    dataset_id: str
    properties: MechanicalProperties
    offset_line: Optional[Dict[str, List[float]]] = None  # strain, stress for 0.2% offset line
    linear_fit_line: Optional[Dict[str, List[float]]] = None  # strain, stress for E fit line
    warnings: List[str] = []


# ============== Report Models ==============

class ReportRequest(BaseModel):
    """Request for PDF report generation"""
    dataset_id: str
    filename: str
    column_mapping: ColumnMapping
    cleaning_options: CleaningOptions
    interpolation_method: InterpolationMethod
    interpolation_params: Dict[str, Any] = {}
    properties: MechanicalProperties
    include_raw_data: bool = False


# ============== Export Models ==============

class ExportDataRequest(BaseModel):
    """Request for CSV export of interpolated data"""
    dataset_id: str
    include_original: bool = True
    include_interpolated: bool = True


# ============== Error Models ==============

class ErrorResponse(BaseModel):
    """Standard error response"""
    error: str
    detail: Optional[str] = None
    code: str
