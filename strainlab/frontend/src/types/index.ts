// API Response Types

export interface ColumnInfo {
    name: string;
    dtype: string;
    sample_values: unknown[];
    is_numeric: boolean;
    null_count: number;
}

export interface UploadResponse {
    dataset_id: string;
    filename: string;
    total_rows: number;
    total_columns: number;
    columns: ColumnInfo[];
    detected_strain_column: string | null;
    detected_stress_column: string | null;
    sample_data: Record<string, unknown>[];
}

// Enums
export type StrainUnit = 'mm/mm' | '%';
export type StressUnit = 'MPa' | 'GPa' | 'Pa';
export type InterpolationMethod =
    | 'linear'
    | 'polynomial'
    | 'cubic_spline'
    | 'pchip'
    | 'newton_forward'
    | 'newton_backward'
    | 'central_difference'
    | 'gauss_forward'
    | 'gauss_backward'
    | 'everett';
export type SplineBoundary = 'natural' | 'clamped' | 'not-a-knot';
export type SmoothingMethod = 'none' | 'moving_average' | 'savitzky_golay';

// Column Mapping
export interface ColumnMapping {
    strain_column: string;
    stress_column: string;
    strain_unit: StrainUnit;
    stress_unit: StressUnit;
}

// Cleaning Options
export interface CleaningOptions {
    drop_nans: boolean;
    remove_duplicates: boolean;
    duplicate_strategy: 'drop' | 'mean';
    smoothing_method: SmoothingMethod;
    smoothing_window: number;
    savgol_order: number;
    crop_strain_min: number | null;
    crop_strain_max: number | null;
}

// Clean Response
export interface CleanStats {
    original_rows: number;
    cleaned_rows: number;
    rows_dropped: number;
    strain_min: number;
    strain_max: number;
    stress_min: number;
    stress_max: number;
    is_monotonic: boolean;
}

export interface CleanResponse {
    dataset_id: string;
    stats: CleanStats;
    sample_data: Record<string, number>[];
    warnings: string[];
}

// Interpolation
export interface InterpolateRequest {
    dataset_id: string;
    method: InterpolationMethod;
    resolution: number;
    polynomial_degree?: number;
    spline_boundary?: SplineBoundary;
    clamped_slopes?: [number, number];
    allow_extrapolation: boolean;
    extrapolation_range?: [number, number];
}

export interface InterpolateResponse {
    dataset_id: string;
    method: string;
    method_params: Record<string, unknown>;
    strain_values: number[];
    stress_values: number[];
    original_strain: number[];
    original_stress: number[];
    domain: [number, number];
    warnings: string[];
}

export interface CompareResponse {
    dataset_id: string;
    strain_values: number[];
    results: Record<string, number[] | null>;
    original_strain: number[];
    original_stress: number[];
}

// Properties
export interface LinearRegion {
    strain_start: number;
    strain_end: number;
    auto_detect: boolean;
}

export interface MechanicalProperties {
    youngs_modulus: number;
    youngs_modulus_r2: number;
    youngs_modulus_unit: string;
    linear_region_start: number;
    linear_region_end: number;
    yield_strength: number | null;
    yield_strain: number | null;
    ultimate_tensile_strength: number;
    uts_strain: number;
    fracture_strain: number;
    fracture_stress: number;
    toughness: number | null;
    toughness_unit: string;
}

export interface PropertiesResponse {
    dataset_id: string;
    properties: MechanicalProperties;
    offset_line: { strain: number[]; stress: number[] } | null;
    linear_fit_line: { strain: number[]; stress: number[] } | null;
    warnings: string[];
}

// Application State
export interface DatasetState {
    datasetId: string | null;
    filename: string | null;
    uploaded: boolean;
    cleaned: boolean;
    interpolated: boolean;
}

export interface AppState {
    dataset: DatasetState;
    columnMapping: ColumnMapping | null;
    cleaningOptions: CleaningOptions;
    cleanStats: CleanStats | null;
    interpolationMethod: InterpolationMethod;
    interpolationParams: {
        resolution: number;
        polynomialDegree: number;
        splineBoundary: SplineBoundary;
        allowExtrapolation: boolean;
    };
    interpolatedData: InterpolateResponse | null;
    compareData: CompareResponse | null;
    properties: PropertiesResponse | null;
    linearRegion: LinearRegion;
}

// Chart data types
export interface PlotData {
    strain: number[];
    stress: number[];
    label: string;
    type: 'scatter' | 'line';
    color?: string;
}

// Step navigation
export type Step = 'upload' | 'preprocess' | 'interpolate' | 'results';

export interface StepInfo {
    id: Step;
    title: string;
    description: string;
    completed: boolean;
    active: boolean;
}
